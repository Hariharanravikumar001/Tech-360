'use strict';

function recordAudit(repo, { actorUser, action, entityType, entityId, details }) {
  const logs = repo.getCollection('auditLogs');
  logs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: actorUser ? actorUser.id : null,
    actorName: actorUser ? actorUser.fullName : 'System',
    actorRole: actorUser ? actorUser.roleKey : 'system',
    action,
    entityType,
    entityId: String(entityId),
    details,
    createdAt: new Date().toISOString()
  });
  if (logs.length > 500) logs.length = 500;
  repo.persist();
}

function notifyUser(repo, { userId, channel = 'IN_APP', eventType, title, message, referenceId = null }) {
  const notifications = repo.getCollection('notifications');
  const entry = {
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    channel,
    eventType,
    title,
    message,
    referenceId,
    isRead: false,
    createdAt: new Date().toISOString()
  };
  notifications.unshift(entry);
  if (notifications.length > 500) notifications.length = 500;
  repo.persist();
  return entry;
}

module.exports = {
  recordAudit,
  notifyUser
};
