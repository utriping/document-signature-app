import mongoose from 'mongoose';
const documentSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true }, originalName: { type: String, required: true },
  storageName: { type: String, required: true }, signedStorageName: { type: String, default: null },
  size: { type: Number, required: true }, mimeType: { type: String, default: 'application/pdf' },
  status: { type: String, enum: ['pending', 'signed', 'rejected'], default: 'pending', index: true },
  signerEmail: { type: String, lowercase: true, trim: true, default: '' },
  shareTokenHash: { type: String, default: null, select: false }, shareExpiresAt: { type: Date, default: null },
  signedAt: { type: Date, default: null }, rejectionReason: { type: String, default: '' }
}, { timestamps: true });
export default mongoose.model('Document', documentSchema);
