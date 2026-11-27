import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { asyncHandler } from '../utils/asyncHandler';
import { uploadFile } from '../controllers/upload.controller';

const router = Router();

router.post('/', authenticate, upload.single('file'), asyncHandler(uploadFile));

export default router;
