import Document from '../models/Document.js';
import AuditEvent from '../models/AuditEvent.js';
import { asyncHandler } from '../utils/asyncHandler.js';
export const getAudit = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.docId, owner: req.user._id });
  if (!doc) return res.status(404).json({ message: 'Document not found' });
  const events = await AuditEvent.find({ document: doc._id }).sort({ createdAt: -1 }).lean();
  res.json({ events });
});
