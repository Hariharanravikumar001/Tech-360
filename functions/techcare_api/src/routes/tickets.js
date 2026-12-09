'use strict';

const express = require('express');
const { ROLES } = require('../config/constants');
const { requireAuth, requireRoles, assertOrgAccess } = require('../middleware/auth');
const { requireActiveEntitlement, incrementUsageCounter } = require('../middleware/entitlements');
const { resolveSlaPolicy, computeSlaDeadlines, evaluateTicketSlaStatus } = require('../services/slaEngine');
const { rankTechniciansForTicket } = require('../services/assignmentEngine');
const { suggestKnowledgeAndKedb, findSimilarTickets, buildAdvisoryAiInsights } = require('../services/intelligenceService');
const { createDeskTicket, syncCrmOrganization } = require('../adapters/zohoAdapters');
const { recordAudit, notifyUser } = require('../services/auditService');

function sanitizeTicketForRole(repo, ticket, roleKey) {
  const org = repo.findOrganizationById(ticket.organizationId);
  const assignee = ticket.assignedUserId ? repo.findUserById(ticket.assignedUserId) : null;
  const requester = repo.findUserById(ticket.requesterUserId);
  const sla = evaluateTicketSlaStatus(ticket);

  const visibleComments =
    roleKey === ROLES.CUSTOMER
      ? (ticket.comments || []).filter((c) => !c.isInternal)
      : ticket.comments || [];

  return {
    ...ticket,
    comments: visibleComments,
    organizationName: org ? org.name : 'Unknown Org',
    organizationTier: org ? org.tier : 'Standard',
    assignedUserName: assignee ? assignee.fullName : 'Unassigned',
    requesterName: requester ? requester.fullName : 'Unknown',
    slaStatus: sla
  };
}

function createTicketsRouter(repo) {
  const router = express.Router();

  router.get('/', requireAuth, (req, res) => {
    const { status, priority, category, assignedTo, slaBreached, q, organizationId } = req.query;
    let tickets = repo.getCollection('tickets');

    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      tickets = tickets.filter((t) => t.organizationId === req.authUser.organizationId);
    } else if (organizationId) {
      tickets = tickets.filter((t) => t.organizationId === organizationId);
    }

    if (status) tickets = tickets.filter((t) => t.status === status);
    if (priority) tickets = tickets.filter((t) => t.priority === priority);
    if (category) tickets = tickets.filter((t) => t.category === category);
    if (assignedTo === 'me') tickets = tickets.filter((t) => t.assignedUserId === req.authUser.id);
    else if (assignedTo) tickets = tickets.filter((t) => t.assignedUserId === assignedTo);
    if (slaBreached === 'true') tickets = tickets.filter((t) => t.breached);
    if (q) {
      const needle = String(q).toLowerCase();
      tickets = tickets.filter(
        (t) =>
          t.ticketNumber.toLowerCase().includes(needle) ||
          t.subject.toLowerCase().includes(needle) ||
          t.description.toLowerCase().includes(needle)
      );
    }

    const enriched = tickets.map((t) => sanitizeTicketForRole(repo, t, req.authUser.roleKey));
    res.json({
      success: true,
      data: enriched,
      meta: { total: enriched.length, correlationId: req.correlationId }
    });
  });

  router.post('/', requireAuth, requireActiveEntitlement('tickets'), async (req, res, next) => {
    try {
      if (req.authUser.roleKey === ROLES.MANAGEMENT) {
        return res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN_ROLE', message: 'Management role has read-only access.' }
        });
      }

      const {
        organizationId,
        subject,
        description,
        category = 'Application',
        subcategory = 'General',
        priority = 'Medium',
        channel = 'Web Portal',
        autoAssign = true,
        simulateCrmFailure = false,
        attachments = []
      } = req.body || {};

      if (!subject || !description) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'subject and description are required.' }
        });
      }

      const targetOrgId =
        req.authUser.roleKey === ROLES.CUSTOMER
          ? req.authUser.organizationId
          : organizationId || req.authUser.organizationId;

      const org = repo.findOrganizationById(targetOrgId);
      if (!org) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Target organization not found.' }
        });
      }

      const ids = repo.nextTicketNumber();
      const nowIso = new Date().toISOString();

      // 1. Official ticket creation via Zoho Desk adapter
      const deskResult = await createDeskTicket(
        repo,
        {
          subject,
          description,
          priority,
          category,
          fallbackNumber: ids.ticketNumber,
          deskContactId: req.authUser.deskContactId
        },
        ids.deskTicketId
      );

      // 2. Non-blocking Zoho CRM sync (queues retry if transient failure)
      const crmSync = await syncCrmOrganization(repo, org, deskResult.deskTicketId, simulateCrmFailure);

      // 3. Calculate SLA policy & deadlines
      const policy = resolveSlaPolicy(repo.getCollection('slaPolicies'), targetOrgId, priority);
      const deadlines = computeSlaDeadlines(policy, nowIso);

      // 4. Auto-assignment scoring
      let assignedUserId = null;
      let assignmentSummary = null;
      const ranked = rankTechniciansForTicket(repo, { subject, category, subcategory, priority });
      if (autoAssign && ranked.length > 0 && ranked[0].score > 0) {
        const best = ranked[0];
        assignedUserId = best.userId;
        const techRecord = repo.getCollection('technicians').find((t) => t.id === best.technicianId);
        if (techRecord) techRecord.activeTicketCount += 1;

        repo.getCollection('assignments').unshift({
          id: `asgn-${Date.now()}`,
          deskTicketId: deskResult.deskTicketId,
          ticketNumber: deskResult.ticketNumber,
          technicianId: best.technicianId,
          technicianName: best.name,
          assignedByUserId: null,
          mode: 'AUTO',
          score: best.score,
          overrideReason: null,
          createdAt: nowIso
        });
        assignmentSummary = best;

        notifyUser(repo, {
          userId: assignedUserId,
          eventType: 'TICKET_ASSIGNED',
          title: `New ${priority} Ticket Assigned: ${deskResult.ticketNumber}`,
          message: `"${subject}" (${org.name}) assigned automatically (${best.reason}).`,
          referenceId: ids.id
        });
      }

      const newTicket = {
        id: ids.id,
        deskTicketId: deskResult.deskTicketId,
        ticketNumber: deskResult.ticketNumber,
        organizationId: targetOrgId,
        requesterUserId: req.authUser.id,
        departmentId: null,
        policyId: policy.id,
        subject,
        description,
        category,
        subcategory,
        priority,
        status: 'Open',
        channel,
        assignedUserId,
        createdAt: nowIso,
        updatedAt: nowIso,
        responseDueAt: deadlines.responseDueAt,
        resolutionDueAt: deadlines.resolutionDueAt,
        firstRespondedAt: null,
        resolvedAt: null,
        pausedAt: null,
        pausedTotalMins: 0,
        warning70Sent: false,
        warning85Sent: false,
        breached: false,
        breachReason: null,
        reopenCount: 0,
        attachments: Array.isArray(attachments) ? attachments : [],
        comments: [],
        timeline: [
          {
            id: `tl-${Date.now()}-1`,
            event: `Ticket created in Zoho Desk (${deskResult.deskTicketId})`,
            actor: req.authUser.fullName,
            timestamp: nowIso
          },
          ...(assignmentSummary
            ? [
                {
                  id: `tl-${Date.now()}-2`,
                  event: `Auto-assigned to ${assignmentSummary.name} (${assignmentSummary.reason})`,
                  actor: 'Assignment Engine',
                  timestamp: nowIso
                }
              ]
            : [])
        ]
      };

      repo.getCollection('tickets').unshift(newTicket);
      incrementUsageCounter(repo, targetOrgId, 'ticketsCreated', 1);
      await repo.persist({
        table: 'sla_tracking',
        uniqueKey: newTicket.ticketNumber,
        row: {
          deskTicketId: newTicket.deskTicketId,
          ticketNumber: newTicket.ticketNumber,
          organizationId: newTicket.organizationId,
          subject: newTicket.subject,
          category: newTicket.category,
          priority: newTicket.priority,
          status: newTicket.status,
          responseDueAt: newTicket.responseDueAt,
          resolutionDueAt: newTicket.resolutionDueAt,
          breached: Boolean(newTicket.breached)
        }
      });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'TICKET_CREATED',
        entityType: 'TICKET',
        entityId: deskResult.ticketNumber,
        details: `Created ${priority} ticket "${subject}" for ${org.name}`
      });

      const knowledge = suggestKnowledgeAndKedb(repo, `${subject} ${description}`, category);
      const similarTickets = findSimilarTickets(repo, subject, description, newTicket.id);

      return res.status(201).json({
        success: true,
        data: {
          ticket: sanitizeTicketForRole(repo, newTicket, req.authUser.roleKey),
          slaPolicy: policy.policyName,
          assignment: assignmentSummary,
          crmSync,
          recommendedKbArticles: knowledge.recommendedKbArticles,
          similarTickets
        },
        meta: { correlationId: req.correlationId }
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:ticketId', requireAuth, (req, res) => {
    const ticket = repo.findTicketByIdOrNumber(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
      });
    }
    assertOrgAccess(req, ticket.organizationId);

    const data = sanitizeTicketForRole(repo, ticket, req.authUser.roleKey);
    const aiInsights =
      req.authUser.roleKey !== ROLES.CUSTOMER ? buildAdvisoryAiInsights(repo, ticket) : null;

    return res.json({
      success: true,
      data: { ticket: data, aiInsights },
      meta: { correlationId: req.correlationId }
    });
  });

  router.patch(
    '/:ticketId',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.SUPPORT_AGENT, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const ticket = repo.findTicketByIdOrNumber(req.params.ticketId);
      if (!ticket) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
        });
      }

      const { status, priority, category, breachReason } = req.body || {};
      const nowIso = new Date().toISOString();
      const changes = [];

      if (status && status !== ticket.status) {
        // Pause/resume SLA tracking on Waiting on Customer
        if (status === 'Waiting on Customer' && !ticket.pausedAt) {
          ticket.pausedAt = nowIso;
          changes.push('SLA timer paused');
        } else if (ticket.pausedAt && status !== 'Waiting on Customer') {
          const pausedMins = Math.max(
            1,
            Math.round((Date.now() - new Date(ticket.pausedAt).getTime()) / 60000)
          );
          ticket.pausedTotalMins = (ticket.pausedTotalMins || 0) + pausedMins;
          ticket.pausedAt = null;
          changes.push(`SLA timer resumed (+${pausedMins}m paused)`);
        }

        if ((status === 'Resolved' || status === 'Closed') && !ticket.resolvedAt) {
          ticket.resolvedAt = nowIso;
          if (ticket.assignedUserId) {
            const tech = repo.getCollection('technicians').find((t) => t.userId === ticket.assignedUserId);
            if (tech && tech.activeTicketCount > 0) tech.activeTicketCount -= 1;
          }
          notifyUser(repo, {
            userId: ticket.requesterUserId,
            eventType: 'TICKET_RESOLVED',
            title: `Ticket ${ticket.ticketNumber} ${status}`,
            message: `Your ticket "${ticket.subject}" is now ${status}. Please confirm or submit CSAT feedback.`,
            referenceId: ticket.id
          });
        }

        changes.push(`Status: ${ticket.status} -> ${status}`);
        ticket.status = status;
      }

      if (priority && priority !== ticket.priority) {
        changes.push(`Priority: ${ticket.priority} -> ${priority}`);
        ticket.priority = priority;
      }
      if (category) ticket.category = category;
      if (breachReason) ticket.breachReason = breachReason;
      ticket.updatedAt = nowIso;

      if (changes.length > 0) {
        ticket.timeline.push({
          id: `tl-${Date.now()}`,
          event: changes.join('; '),
          actor: req.authUser.fullName,
          timestamp: nowIso
        });
        recordAudit(repo, {
          actorUser: req.authUser,
          action: 'TICKET_UPDATED',
          entityType: 'TICKET',
          entityId: ticket.ticketNumber,
          details: changes.join('; ')
        });
      }

      repo.persist({
        table: 'sla_tracking',
        uniqueKey: ticket.ticketNumber,
        row: {
          deskTicketId: ticket.deskTicketId,
          ticketNumber: ticket.ticketNumber,
          organizationId: ticket.organizationId,
          subject: ticket.subject,
          category: ticket.category,
          priority: ticket.priority,
          status: ticket.status,
          responseDueAt: ticket.responseDueAt,
          resolutionDueAt: ticket.resolutionDueAt,
          breached: Boolean(ticket.breached)
        }
      });

      return res.json({
        success: true,
        data: sanitizeTicketForRole(repo, ticket, req.authUser.roleKey),
        meta: { correlationId: req.correlationId }
      });
    }
  );

  router.post('/:ticketId/comments', requireAuth, (req, res) => {
    if (req.authUser.roleKey === ROLES.MANAGEMENT) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN_ROLE', message: 'Management role cannot post ticket comments.' }
      });
    }
    const ticket = repo.findTicketByIdOrNumber(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
      });
    }
    assertOrgAccess(req, ticket.organizationId);

    const { body, isInternal = false } = req.body || {};
    if (!body || !String(body).trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Comment body is required.' }
      });
    }

    const internalFlag = req.authUser.roleKey === ROLES.CUSTOMER ? false : Boolean(isInternal);
    const nowIso = new Date().toISOString();

    const comment = {
      id: `cmt-${Date.now()}`,
      authorUserId: req.authUser.id,
      authorName: req.authUser.fullName,
      authorRole: req.authUser.roleKey,
      body: String(body).trim(),
      isInternal: internalFlag,
      createdAt: nowIso
    };
    ticket.comments.push(comment);
    ticket.updatedAt = nowIso;

    if (!internalFlag && req.authUser.roleKey !== ROLES.CUSTOMER && !ticket.firstRespondedAt) {
      ticket.firstRespondedAt = nowIso;
    }

    ticket.timeline.push({
      id: `tl-${Date.now()}`,
      event: internalFlag ? 'Added internal technician note' : 'Posted public reply',
      actor: req.authUser.fullName,
      timestamp: nowIso
    });
    repo.persist();

    return res.status(201).json({
      success: true,
      data: comment,
      meta: { correlationId: req.correlationId }
    });
  });

  router.post(
    '/:ticketId/assign',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER),
    (req, res) => {
      const ticket = repo.findTicketByIdOrNumber(req.params.ticketId);
      if (!ticket) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
        });
      }

      const { technicianUserId, overrideReason = '' } = req.body || {};
      const tech = repo.getCollection('technicians').find((t) => t.userId === technicianUserId || t.id === technicianUserId);
      if (!tech) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Technician not found.' }
        });
      }

      if (ticket.assignedUserId && ticket.assignedUserId !== tech.userId) {
        const prevTech = repo.getCollection('technicians').find((t) => t.userId === ticket.assignedUserId);
        if (prevTech && prevTech.activeTicketCount > 0) prevTech.activeTicketCount -= 1;
      }

      if (ticket.assignedUserId !== tech.userId) {
        tech.activeTicketCount += 1;
      }

      const assigneeUser = repo.findUserById(tech.userId);
      const nowIso = new Date().toISOString();
      ticket.assignedUserId = tech.userId;
      ticket.updatedAt = nowIso;

      repo.getCollection('assignments').unshift({
        id: `asgn-${Date.now()}`,
        deskTicketId: ticket.deskTicketId,
        ticketNumber: ticket.ticketNumber,
        technicianId: tech.id,
        technicianName: assigneeUser ? assigneeUser.fullName : tech.userId,
        assignedByUserId: req.authUser.id,
        mode: overrideReason ? 'OVERRIDE' : 'MANUAL',
        score: null,
        overrideReason: overrideReason || null,
        createdAt: nowIso
      });

      ticket.timeline.push({
        id: `tl-${Date.now()}`,
        event: `Assigned to ${assigneeUser ? assigneeUser.fullName : tech.userId}${overrideReason ? ` (${overrideReason})` : ''}`,
        actor: req.authUser.fullName,
        timestamp: nowIso
      });

      notifyUser(repo, {
        userId: tech.userId,
        eventType: 'TICKET_ASSIGNED',
        title: `Assigned Ticket ${ticket.ticketNumber}`,
        message: `${req.authUser.fullName} assigned "${ticket.subject}" to you.`,
        referenceId: ticket.id
      });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'TICKET_ASSIGNED',
        entityType: 'TICKET',
        entityId: ticket.ticketNumber,
        details: `Assigned to ${assigneeUser ? assigneeUser.fullName : tech.userId}`
      });

      return res.json({
        success: true,
        data: sanitizeTicketForRole(repo, ticket, req.authUser.roleKey),
        meta: { correlationId: req.correlationId }
      });
    }
  );

  router.post('/:ticketId/escalate', requireAuth, (req, res) => {
    if (req.authUser.roleKey === ROLES.MANAGEMENT) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN_ROLE', message: 'Management cannot initiate ticket escalations.' }
      });
    }
    const ticket = repo.findTicketByIdOrNumber(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
      });
    }
    assertOrgAccess(req, ticket.organizationId);

    const { reason, level = 2 } = req.body || {};
    if (!reason) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Escalation reason is required.' }
      });
    }

    const nowIso = new Date().toISOString();
    const esc = {
      id: `esc-${Date.now()}`,
      deskTicketId: ticket.deskTicketId,
      ticketNumber: ticket.ticketNumber,
      organizationId: ticket.organizationId,
      level: Number(level),
      triggerSource: req.authUser.roleKey === ROLES.CUSTOMER ? 'CUSTOMER_REQUEST' : 'AGENT_REQUEST',
      reason,
      status: req.authUser.roleKey === ROLES.SUPPORT_MANAGER || req.authUser.roleKey === ROLES.SUPER_ADMIN ? 'Approved' : 'Pending',
      requestedByUserId: req.authUser.id,
      approvedByUserId: req.authUser.roleKey === ROLES.SUPPORT_MANAGER ? req.authUser.id : null,
      createdAt: nowIso
    };
    repo.getCollection('escalations').unshift(esc);

    ticket.status = 'Escalated';
    ticket.updatedAt = nowIso;
    ticket.timeline.push({
      id: `tl-${Date.now()}`,
      event: `Escalation Level ${esc.level} requested (${esc.status}): ${reason}`,
      actor: req.authUser.fullName,
      timestamp: nowIso
    });

    const managers = repo.getCollection('users').filter((u) => u.roleKey === ROLES.SUPPORT_MANAGER);
    for (const mgr of managers) {
      notifyUser(repo, {
        userId: mgr.id,
        eventType: 'ESCALATION_REQUESTED',
        title: `Escalation on ${ticket.ticketNumber}`,
        message: `${req.authUser.fullName} requested Level ${esc.level} escalation: ${reason}`,
        referenceId: esc.id
      });
    }

    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'TICKET_ESCALATED',
      entityType: 'TICKET',
      entityId: ticket.ticketNumber,
      details: reason
    });

    return res.status(201).json({ success: true, data: esc, meta: { correlationId: req.correlationId } });
  });

  router.post('/:ticketId/reopen', requireAuth, (req, res) => {
    if (req.authUser.roleKey === ROLES.MANAGEMENT) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN_ROLE', message: 'Management role has read-only access.' }
      });
    }
    const ticket = repo.findTicketByIdOrNumber(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
      });
    }
    assertOrgAccess(req, ticket.organizationId);

    const { reason = 'Customer requested reopen' } = req.body || {};
    const nowIso = new Date().toISOString();
    ticket.status = 'Open';
    ticket.resolvedAt = null;
    ticket.reopenCount = (ticket.reopenCount || 0) + 1;
    ticket.updatedAt = nowIso;
    ticket.timeline.push({
      id: `tl-${Date.now()}`,
      event: `Ticket reopened (#${ticket.reopenCount}): ${reason}`,
      actor: req.authUser.fullName,
      timestamp: nowIso
    });
    repo.persist({
      table: 'sla_tracking',
      uniqueKey: ticket.ticketNumber,
      row: {
        deskTicketId: ticket.deskTicketId,
        ticketNumber: ticket.ticketNumber,
        organizationId: ticket.organizationId,
        subject: ticket.subject,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        responseDueAt: ticket.responseDueAt,
        resolutionDueAt: ticket.resolutionDueAt,
        breached: Boolean(ticket.breached)
      }
    });

    return res.json({
      success: true,
      data: sanitizeTicketForRole(repo, ticket, req.authUser.roleKey),
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/:ticketId/csat', requireAuth, (req, res) => {
    if (req.authUser.roleKey === ROLES.MANAGEMENT) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN_ROLE', message: 'Management role has read-only access.' }
      });
    }
    const ticket = repo.findTicketByIdOrNumber(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
      });
    }
    assertOrgAccess(req, ticket.organizationId);

    const { rating, comments = '' } = req.body || {};
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Rating must be an integer between 1 and 5.' }
      });
    }

    const lowScoreFollowup = numericRating <= 2;
    const entry = {
      id: `fb-${Date.now()}`,
      deskTicketId: ticket.deskTicketId,
      ticketNumber: ticket.ticketNumber,
      organizationId: ticket.organizationId,
      technicianUserId: ticket.assignedUserId,
      rating: numericRating,
      comments,
      followupCreated: lowScoreFollowup,
      createdAt: new Date().toISOString()
    };
    repo.getCollection('feedback').unshift(entry);

    if (lowScoreFollowup) {
      const managers = repo.getCollection('users').filter((u) => u.roleKey === ROLES.SUPPORT_MANAGER);
      for (const mgr of managers) {
        notifyUser(repo, {
          userId: mgr.id,
          eventType: 'LOW_CSAT_ALERT',
          title: `Low CSAT (${numericRating}/5) on ${ticket.ticketNumber}`,
          message: `Follow-up investigation created automatically. Customer note: "${comments || 'No comment'}"`,
          referenceId: ticket.id
        });
      }
    }

    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'CSAT_SUBMITTED',
      entityType: 'TICKET',
      entityId: ticket.ticketNumber,
      details: `Submitted ${numericRating}/5 CSAT${lowScoreFollowup ? ' (manager follow-up triggered)' : ''}`
    });

    return res.status(201).json({ success: true, data: entry, meta: { correlationId: req.correlationId } });
  });

  return router;
}

module.exports = { createTicketsRouter };
