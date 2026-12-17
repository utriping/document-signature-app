import AuditEvent from '../models/AuditEvent.js';
export function logAudit({ documentId, actorId = null, actorEmail = '', action, req, details = {} }) {
  return AuditEvent.create({ document: documentId, actor: actorId, actorEmail, action, ip: req.ip, userAgent: req.get('user-agent') || '', details });
}
