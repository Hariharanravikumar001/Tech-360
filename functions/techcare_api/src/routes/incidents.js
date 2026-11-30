'use strict';

const express = require('express');
const { ROLES, INTERNAL_ROLES } = require('../config/constants');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { detectRecurringClusters } = require('../services/intelligenceService');
const { recordAudit } = require('../services/auditService');

function createIncidentsRouter(repo) {
  const router = express.Router();

  router.get('/incidents', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const incidents = repo.getCollection('incidents');
    const clusters = detectRecurringClusters(repo);
    res.json({
      success: true,
      data: incidents,
      meta: { total: incidents.length, recurringRecommendations: clusters, correlationId: req.correlationId }
    });
  });

  router.post(
    '/incidents',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const {
        title,
        description,
        severity = 'SEV2',
        isMajor = false,
        affectedService = 'Core Platform',
        linkedTicketIds = []
      } = req.body || {};

      if (!title || !description) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'title and description are required.' }
        });
      }

      const ids = repo.nextIncidentCode();
      const incident = {
        id: ids.id,
        incidentCode: ids.incidentCode,
        title,
        description,
        severity,
        isMajor: Boolean(isMajor),
        status: 'Investigating',
        affectedService,
        organizationId: null,
        ownerUserId: req.authUser.id,
        problemId: null,
        linkedTicketIds: Array.isArray(linkedTicketIds) ? linkedTicketIds : [],
        warRoomUpdates: [
          {
            id: `wr-${Date.now()}`,
            author: req.authUser.fullName,
            message: `${Boolean(isMajor) ? 'Major Incident War Room opened' : 'Incident created'} (${severity}).`,
            timestamp: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString()
      };
      repo.getCollection('incidents').unshift(incident);
      repo.persist({ table: 'incidents', uniqueKey: incident.incidentCode, row: incident });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'INCIDENT_CREATED',
        entityType: 'INCIDENT',
        entityId: incident.incidentCode,
        details: `${severity} incident: ${title}`
      });

      return res.status(201).json({ success: true, data: incident, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/incidents/:incidentId',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const incident = repo
        .getCollection('incidents')
        .find((i) => i.id === req.params.incidentId || i.incidentCode === req.params.incidentId);
      if (!incident) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Incident not found.' }
        });
      }

      const { status, severity, isMajor, warRoomNote } = req.body || {};
      if (status) incident.status = status;
      if (severity) incident.severity = severity;
      if (typeof isMajor === 'boolean') incident.isMajor = isMajor;
      if (warRoomNote) {
        incident.warRoomUpdates.unshift({
          id: `wr-${Date.now()}`,
          author: req.authUser.fullName,
          message: warRoomNote,
          timestamp: new Date().toISOString()
        });
      }
      repo.persist({ table: 'incidents', uniqueKey: incident.incidentCode, row: incident });

      return res.json({ success: true, data: incident, meta: { correlationId: req.correlationId } });
    }
  );

  router.post(
    '/incidents/:incidentId/link-tickets',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.SUPPORT_AGENT, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const incident = repo
        .getCollection('incidents')
        .find((i) => i.id === req.params.incidentId || i.incidentCode === req.params.incidentId);
      if (!incident) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Incident not found.' }
        });
      }
      const { deskTicketIds = [] } = req.body || {};
      const merged = new Set([...(incident.linkedTicketIds || []), ...deskTicketIds]);
      incident.linkedTicketIds = [...merged];
      repo.persist({ table: 'incidents', uniqueKey: incident.incidentCode, row: incident });

      return res.json({ success: true, data: incident, meta: { correlationId: req.correlationId } });
    }
  );

  router.get('/problems', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({
      success: true,
      data: repo.getCollection('problems'),
      meta: { total: repo.getCollection('problems').length, correlationId: req.correlationId }
    });
  });

  router.post(
    '/problems',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const { title, category = 'Application', rootCause = '', workaround = '', permanentSolution = '', createProjectsTask = false } =
        req.body || {};
      if (!title) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Problem title is required.' }
        });
      }

      const ids = repo.nextProblemCode();
      const problem = {
        id: ids.id,
        problemCode: ids.problemCode,
        title,
        category,
        status: rootCause ? 'RCA In Progress' : 'Open',
        rootCause,
        workaround,
        permanentSolution,
        ownerUserId: req.authUser.id,
        projectsTaskId: createProjectsTask ? `ZPROJ-TSK-${Math.floor(420 + Math.random() * 500)}` : null,
        rca: null,
        createdAt: new Date().toISOString()
      };
      repo.getCollection('problems').unshift(problem);
      repo.persist({ table: 'problems', uniqueKey: problem.problemCode, row: problem });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'PROBLEM_CREATED',
        entityType: 'PROBLEM',
        entityId: problem.problemCode,
        details: title
      });

      return res.status(201).json({ success: true, data: problem, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/problems/:problemId',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const problem = repo
        .getCollection('problems')
        .find((p) => p.id === req.params.problemId || p.problemCode === req.params.problemId);
      if (!problem) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Problem record not found.' }
        });
      }
      const { status, rootCause, workaround, permanentSolution, createProjectsTask } = req.body || {};
      if (status) problem.status = status;
      if (rootCause !== undefined) problem.rootCause = rootCause;
      if (workaround !== undefined) problem.workaround = workaround;
      if (permanentSolution !== undefined) problem.permanentSolution = permanentSolution;
      if (createProjectsTask && !problem.projectsTaskId) {
        problem.projectsTaskId = `ZPROJ-TSK-${Math.floor(420 + Math.random() * 500)}`;
      }
      repo.persist({ table: 'problems', uniqueKey: problem.problemCode, row: problem });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'PROBLEM_UPDATED',
        entityType: 'PROBLEM',
        entityId: problem.problemCode,
        details: `Updated status=${problem.status}`
      });
      return res.json({ success: true, data: problem, meta: { correlationId: req.correlationId } });
    }
  );

  router.post(
    '/rca',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const { problemId, findings, fiveWhys = [], correctiveAction, preventiveAction = '' } = req.body || {};
      const problem = repo.getCollection('problems').find((p) => p.id === problemId || p.problemCode === problemId);
      if (!problem) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Problem record not found.' }
        });
      }
      if (!findings || !correctiveAction) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'findings and correctiveAction are required.' }
        });
      }

      problem.rca = { findings, fiveWhys, correctiveAction, preventiveAction };
      problem.rootCause = findings;
      problem.status = 'Known Error';
      repo.persist({ table: 'problems', uniqueKey: problem.problemCode, row: problem });

      return res.status(201).json({ success: true, data: problem, meta: { correlationId: req.correlationId } });
    }
  );

  router.get('/known-errors', requireAuth, (req, res) => {
    const q = String(req.query.q || '').toLowerCase();
    let kedbs = repo.getCollection('knownErrors');
    if (q) {
      kedbs = kedbs.filter(
        (k) =>
          k.title.toLowerCase().includes(q) ||
          k.symptoms.toLowerCase().includes(q) ||
          k.workaround.toLowerCase().includes(q)
      );
    }
    res.json({ success: true, data: kedbs, meta: { total: kedbs.length, correlationId: req.correlationId } });
  });

  router.post(
    '/known-errors',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const { title, symptoms, workaround, permanentFix = '', problemId = null } = req.body || {};
      if (!title || !symptoms || !workaround) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'title, symptoms, and workaround are required.' }
        });
      }
      const ids = repo.nextKedbCode();
      const kedb = {
        id: ids.id,
        errorCode: ids.errorCode,
        problemId,
        title,
        symptoms,
        workaround,
        permanentFix,
        status: 'Active'
      };
      repo.getCollection('knownErrors').unshift(kedb);
      repo.persist({ table: 'known_errors', uniqueKey: kedb.errorCode, row: kedb });

      return res.status(201).json({ success: true, data: kedb, meta: { correlationId: req.correlationId } });
    }
  );

  router.get('/defects', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('defects'), meta: { correlationId: req.correlationId } });
  });

  router.post(
    '/defects',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const { title, deskTicketId, reproSteps, environmentSnapshot = '', problemId = null } = req.body || {};
      if (!title || !deskTicketId || !reproSteps) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'title, deskTicketId, and reproSteps are required.' }
        });
      }
      const defect = {
        id: `def-${Date.now()}`,
        problemId,
        deskTicketId,
        title,
        reproSteps,
        environmentSnapshot,
        projectsTaskId: `ZPROJ-TSK-${Math.floor(500 + Math.random() * 400)}`,
        verificationStatus: 'Reported',
        createdAt: new Date().toISOString()
      };
      repo.getCollection('defects').unshift(defect);
      repo.persist({ table: 'defects', uniqueKey: defect.id, row: defect });
      return res.status(201).json({ success: true, data: defect, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/defects/:defectId',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const defect = repo.getCollection('defects').find((d) => d.id === req.params.defectId);
      if (!defect) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Defect record not found.' }
        });
      }
      const { verificationStatus, environmentSnapshot } = req.body || {};
      if (verificationStatus) defect.verificationStatus = verificationStatus;
      if (environmentSnapshot !== undefined) defect.environmentSnapshot = environmentSnapshot;
      repo.persist({ table: 'defects', uniqueKey: defect.id, row: defect });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'DEFECT_VERIFICATION_UPDATED',
        entityType: 'DEFECT',
        entityId: defect.id,
        details: `Defect "${defect.title}" -> ${defect.verificationStatus}`
      });
      return res.json({ success: true, data: defect, meta: { correlationId: req.correlationId } });
    }
  );

  return router;
}

module.exports = { createIncidentsRouter };
