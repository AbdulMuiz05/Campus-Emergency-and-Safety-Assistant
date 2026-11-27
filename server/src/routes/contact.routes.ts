import { Router } from 'express';
import { contactCreateSchema } from '@campus/shared';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createContact,
  deleteContact,
  listContacts,
  updateContact,
} from '../controllers/contact.controller';

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(listContacts));
router.post('/', validateBody(contactCreateSchema), asyncHandler(createContact));
router.patch('/:id', validateBody(contactCreateSchema.partial()), asyncHandler(updateContact));
router.delete('/:id', asyncHandler(deleteContact));

export default router;
