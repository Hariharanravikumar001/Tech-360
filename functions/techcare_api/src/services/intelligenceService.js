'use strict';

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'for', 'to', 'of', 'in', 'with', 'not', 'are', 'from'
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function jaccardSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Recommends public KB articles and Known Errors as a user types a ticket subject/description.
 */
function suggestKnowledgeAndKedb(repo, queryText, category = '') {
  const qTokens = tokenize(`${queryText} ${category}`);
  const articles = repo.getCollection('knowledgeArticles').filter((a) => a.approvalStatus === 'Published');
  const kedbs = repo.getCollection('knownErrors');

  const scoredArticles = articles
    .map((article) => {
      const aTokens = tokenize(`${article.title} ${article.tags} ${article.category} ${article.summary}`);
      const score = jaccardSimilarity(qTokens, aTokens);
      return { article, score };
    })
    .filter((entry) => entry.score > 0.08 || (category && entry.article.category.toLowerCase() === category.toLowerCase()))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => ({
      id: entry.article.id,
      articleCode: entry.article.articleCode,
      title: entry.article.title,
      category: entry.article.category,
      summary: entry.article.summary,
      relevance: Math.min(99, Math.round(entry.score * 100) + 25)
    }));

  const matchedKnownErrors = kedbs
    .map((kedb) => {
      const kTokens = tokenize(`${kedb.title} ${kedb.symptoms}`);
      const score = jaccardSimilarity(qTokens, kTokens);
      return { kedb, score };
    })
    .filter((entry) => entry.score > 0.12)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((entry) => ({
      id: entry.kedb.id,
      errorCode: entry.kedb.errorCode,
      title: entry.kedb.title,
      workaround: entry.kedb.workaround,
      status: entry.kedb.status
    }));

  return {
    recommendedKbArticles: scoredArticles,
    matchedKnownErrors
  };
}

/**
 * Detects potential duplicate or similar open tickets (for deflection or incident clustering).
 */
function findSimilarTickets(repo, subject, description = '', excludeTicketId = null) {
  const qTokens = tokenize(`${subject} ${description}`);
  const tickets = repo.getCollection('tickets');

  return tickets
    .filter((t) => t.id !== excludeTicketId && t.status !== 'Closed')
    .map((ticket) => {
      const tTokens = tokenize(`${ticket.subject} ${ticket.description} ${ticket.category} ${ticket.subcategory}`);
      const similarity = jaccardSimilarity(qTokens, tTokens);
      return { ticket, similarity };
    })
    .filter((item) => item.similarity >= 0.2)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 4)
    .map((item) => ({
      id: item.ticket.id,
      ticketNumber: item.ticket.ticketNumber,
      deskTicketId: item.ticket.deskTicketId,
      subject: item.ticket.subject,
      status: item.ticket.status,
      priority: item.ticket.priority,
      similarityPercent: Math.round(item.similarity * 100)
    }));
}

/**
 * Identifies recurring ticket clusters across organizations that are not yet linked to a single incident.
 */
function detectRecurringClusters(repo) {
  const tickets = repo.getCollection('tickets').filter((t) => t.status !== 'Closed');
  const groups = new Map();

  for (const ticket of tickets) {
    const key = `${ticket.category}:${ticket.subcategory || 'General'}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(ticket);
  }

  const recommendations = [];
  for (const [key, list] of groups.entries()) {
    const distinctOrgs = new Set(list.map((t) => t.organizationId));
    if (list.length >= 2 && distinctOrgs.size >= 2) {
      recommendations.push({
        clusterKey: key,
        category: list[0].category,
        subcategory: list[0].subcategory,
        ticketCount: list.length,
        affectedOrganizations: distinctOrgs.size,
        ticketNumbers: list.map((t) => t.ticketNumber),
        suggestion: `${list.length} tickets across ${distinctOrgs.size} organizations share ${key} symptoms. Consider linking into a Problem or Major Incident.`
      });
    }
  }

  return recommendations;
}

/**
 * Generates human-in-the-loop advisory classification, sentiment & response draft.
 */
function buildAdvisoryAiInsights(repo, ticket) {
  const text = `${ticket.subject} ${ticket.description}`.toLowerCase();
  const urgentTerms = ['outage', 'down', 'blocking', 'loop', 'critical', 'urgent', 'cannot access', '504', '401'];
  const negativeTerms = ['blocking', 'loop', 'broken', 'again', 'unacceptable', 'timeout', 'failed'];

  const urgentHits = urgentTerms.filter((w) => text.includes(w)).length;
  const negativeHits = negativeTerms.filter((w) => text.includes(w)).length;

  let recommendedPriority = ticket.priority;
  if (urgentHits >= 2) recommendedPriority = 'Critical';
  else if (urgentHits === 1 && ticket.priority === 'Low') recommendedPriority = 'High';

  const sentiment = negativeHits >= 2 ? 'Frustrated / High Risk' : negativeHits === 1 ? 'Concerned' : 'Neutral';
  const knowledge = suggestKnowledgeAndKedb(repo, `${ticket.subject} ${ticket.description}`, ticket.category);
  const similar = findSimilarTickets(repo, ticket.subject, ticket.description, ticket.id);

  const workaroundHint = knowledge.matchedKnownErrors[0]
    ? `Known Error ${knowledge.matchedKnownErrors[0].errorCode} workaround: ${knowledge.matchedKnownErrors[0].workaround}`
    : 'We have routed your issue to a specialized engineer and are actively investigating.';

  return {
    advisoryOnly: true,
    notice: 'AI recommendations require authorized staff confirmation before modifying priority, closing incidents, or sending replies.',
    recommendedPriority,
    sentiment,
    similarTickets: similar,
    matchedKnownErrors: knowledge.matchedKnownErrors,
    suggestedResponseDraft: `Hello,\n\nThank you for reporting "${ticket.subject}" (${ticket.ticketNumber}). ${workaroundHint}\n\nBest regards,\nTechCare 360 Support`,
    summary: `${ticket.priority} ${ticket.category}/${ticket.subcategory || 'General'} ticket (${ticket.status}) with ${ticket.comments.length} thread messages.`
  };
}

module.exports = {
  suggestKnowledgeAndKedb,
  findSimilarTickets,
  detectRecurringClusters,
  buildAdvisoryAiInsights
};
