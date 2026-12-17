import mongoose from 'mongoose';
const signatureSchema = new mongoose.Schema({
  document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true, index: true },
  signerName: { type: String, required: true, trim: true }, signerEmail: { type: String, required: true, lowercase: true, trim: true },
  text: { type: String, required: true, trim: true, maxlength: 100 }, page: { type: Number, required: true, min: 1 },
  x: { type: Number, required: true, min: 0, max: 1 }, y: { type: Number, required: true, min: 0, max: 1 },
  signedAt: { type: Date, default: Date.now }
}, { timestamps: true });
export default mongoose.model('Signature', signatureSchema);
