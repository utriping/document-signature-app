import { Router } from 'express';
import { publicInfo, publicFile, sign, reject } from '../controllers/documentController.js';
const router = Router();
router.get('/:token', publicInfo); router.get('/:token/file', publicFile); router.post('/:token/sign', sign); router.post('/:token/reject', reject);
export default router;
