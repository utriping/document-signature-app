import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import Document from '../models/Document.js';
import Signature from '../models/Signature.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logAudit } from '../utils/audit.js';
const uploadDir = path.resolve('storage/uploads');
const signedDir = path.resolve('storage/signed');
const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
export const upload = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose a PDF to upload' });
  const doc = await Document.create({ owner: req.user._id, title: req.body.title?.trim() || req.file.originalname.replace(/\.pdf$/i, ''), originalName: req.file.originalname, storageName: req.file.filename, size: req.file.size });
  await logAudit({ documentId: doc._id, actorId: req.user._id, actorEmail: req.user.email, action: 'document_uploaded', req });
  res.status(201).json({ document: doc });
});
export const list = asyncHandler(async (req, res) => {
  const docs = await Document.find({ owner: req.user._id }).sort({ createdAt: -1 }).select('-shareTokenHash');
  res.json({ documents: docs });
});
export const detail = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, owner: req.user._id }).select('+shareTokenHash');
  if (!doc) return res.status(404).json({ message: 'Document not found' });
  res.json({ document: { ...doc.toObject(), shareTokenHash: undefined } });
});
export const file = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, owner: req.user._id });
  if (!doc) return res.status(404).json({ message: 'Document not found' });
  const signed = req.query.signed === 'true' && doc.signedStorageName;
  const filePath = path.join(signed ? signedDir : uploadDir, signed ? doc.signedStorageName : doc.storageName);
  res.type('application/pdf').set('Content-Disposition', `inline; filename="${encodeURIComponent(signed ? `signed-${doc.originalName}` : doc.originalName)}"`).sendFile(filePath);
});
export const createShare = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, owner: req.user._id });
  if (!doc) return res.status(404).json({ message: 'Document not found' });
  if (doc.status !== 'pending') return res.status(400).json({ message: 'Only pending documents can be shared' });
  const rawToken = crypto.randomBytes(32).toString('hex');
  const days = Math.min(Math.max(Number(process.env.SIGN_LINK_DAYS || 7), 1), 30);
  doc.shareTokenHash = hash(rawToken); doc.shareExpiresAt = new Date(Date.now() + days * 86400000);
  doc.signerEmail = (req.body.signerEmail || '').toLowerCase().trim(); await doc.save();
  await logAudit({ documentId: doc._id, actorId: req.user._id, actorEmail: req.user.email, action: 'signing_link_created', req, details: { expiresAt: doc.shareExpiresAt } });
  res.status(201).json({ url: `${process.env.CLIENT_URL}/sign/${rawToken}`, expiresAt: doc.shareExpiresAt });
});
export const publicInfo = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ shareTokenHash: hash(req.params.token), shareExpiresAt: { $gt: new Date() }, status: 'pending' });
  if (!doc) return res.status(404).json({ message: 'This signing link is invalid, expired, or already completed' });
  res.json({ document: { id: doc._id, title: doc.title, originalName: doc.originalName, signerEmail: doc.signerEmail, previewUrl: `${process.env.API_URL}/api/public/${req.params.token}/file` } });
});
export const publicFile = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ shareTokenHash: hash(req.params.token), shareExpiresAt: { $gt: new Date() }, status: 'pending' });
  if (!doc) return res.status(404).json({ message: 'Signing link unavailable' });
  res.type('application/pdf').set('Content-Disposition', 'inline').sendFile(path.join(uploadDir, doc.storageName));
});
export const sign = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ shareTokenHash: hash(req.params.token), shareExpiresAt: { $gt: new Date() }, status: 'pending' }).select('+shareTokenHash');
  if (!doc) return res.status(404).json({ message: 'Signing link invalid, expired, or already used' });
  const { signerName, signerEmail, text, page = 1, x = 0.7, y = 0.85 } = req.body;
  if (!signerName?.trim() || !signerEmail?.trim() || !text?.trim()) return res.status(400).json({ message: 'Signer name, email and signature are required' });
  if (doc.signerEmail && doc.signerEmail !== signerEmail.toLowerCase().trim()) return res.status(403).json({ message: 'This link is assigned to a different email address' });
  if (!Number.isInteger(Number(page)) || Number(page) < 1 || Number(x) < 0 || Number(x) > 1 || Number(y) < 0 || Number(y) > 1) return res.status(400).json({ message: 'Invalid signature position' });
  const source = await fs.readFile(path.join(uploadDir, doc.storageName));
  const pdf = await PDFDocument.load(source);
  const pages = pdf.getPages(); const target = pages[Number(page) - 1];
  if (!target) return res.status(400).json({ message: 'Selected page does not exist' });
  const font = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const { width, height } = target.getSize();
  const signatureText = text.trim().slice(0, 100);
  const px = Math.max(8, Math.min(width - 150, Number(x) * width));
  const py = Math.max(12, Math.min(height - 24, (1 - Number(y)) * height));
  target.drawText(signatureText, { x: px, y: py, size: 18, font, color: rgb(0.08, 0.16, 0.42) });
  target.drawText(`Signed electronically by ${signerName.trim()} on ${new Date().toISOString()}`, { x: 36, y: 18, size: 7, font: await pdf.embedFont(StandardFonts.Helvetica), color: rgb(0.35, 0.35, 0.35) });
  const out = await pdf.save(); const signedName = `${doc._id}-${Date.now()}.pdf`;
  await fs.writeFile(path.join(signedDir, signedName), out);
  await Signature.create({ document: doc._id, signerName: signerName.trim(), signerEmail: signerEmail.toLowerCase().trim(), text: signatureText, page: Number(page), x: Number(x), y: Number(y) });
  doc.status = 'signed'; doc.signedStorageName = signedName; doc.signedAt = new Date(); doc.shareTokenHash = null; doc.shareExpiresAt = null; await doc.save();
  await logAudit({ documentId: doc._id, actorEmail: signerEmail, action: 'document_signed', req, details: { signerName, page: Number(page) } });
  res.json({ message: 'Document signed successfully', signedAt: doc.signedAt });
});
export const reject = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ shareTokenHash: hash(req.params.token), shareExpiresAt: { $gt: new Date() }, status: 'pending' }).select('+shareTokenHash');
  if (!doc) return res.status(404).json({ message: 'Signing link invalid, expired, or already used' });
  const { signerName, signerEmail, reason = '' } = req.body;
  if (!signerName?.trim() || !signerEmail?.trim()) return res.status(400).json({ message: 'Signer name and email are required' });
  if (doc.signerEmail && doc.signerEmail !== signerEmail.toLowerCase().trim()) return res.status(403).json({ message: 'This link is assigned to a different email address' });
  doc.status = 'rejected'; doc.rejectionReason = reason.trim().slice(0, 1000); doc.shareTokenHash = null; doc.shareExpiresAt = null; await doc.save();
  await logAudit({ documentId: doc._id, actorEmail: signerEmail, action: 'document_rejected', req, details: { signerName, reason: doc.rejectionReason } });
  res.json({ message: 'Document rejected' });
});
