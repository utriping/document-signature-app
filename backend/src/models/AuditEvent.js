import mongoose from 'mongoose';
const auditSchema = new mongoose.Schema({
  document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, actorEmail: { type: String, default: '' },
  action: { type: String, required: true }, ip: { type: String, default: '' }, userAgent: { type: String, default: '' }, details: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });
export default mongoose.model('AuditEvent', auditSchema);
