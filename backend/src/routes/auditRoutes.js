import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { getAudit } from '../controllers/auditController.js';
const router = Router(); router.get('/:docId', protect, getAudit); export default router;
