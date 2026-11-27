import type { Request, Response } from 'express';
import { TrustedContact } from '../models/contact.model';
import { ApiError } from '../utils/ApiError';
import { created, ok } from '../utils/responses';
import { contactPublic } from '../utils/serializers';
import { logAudit } from '../services/audit.service';

export async function listContacts(req: Request, res: Response) {
  const contacts = await TrustedContact.find({ owner: req.user!.id }).sort({ priority: 1 }).lean();
  return ok(res, contacts.map(contactPublic));
}

export async function createContact(req: Request, res: Response) {
  const count = await TrustedContact.countDocuments({ owner: req.user!.id });
  if (count >= 20) throw ApiError.badRequest('You can save up to 20 trusted contacts');

  const { name, relation, phone, email, priority, notifyOnSOS, notifyOnTimer } = req.body;
  const contact = await TrustedContact.create({
    owner: req.user!.id,
    name,
    relation,
    phone,
    email: email || undefined,
    priority,
    notifyOnSOS,
    notifyOnTimer,
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'CONTACT_CREATED',
    entityType: 'TrustedContact',
    entityId: String(contact._id),
    ip: req.ip,
  });
  return created(res, contactPublic(contact), 'Trusted contact added');
}

export async function updateContact(req: Request, res: Response) {
  const contact = await TrustedContact.findOne({ _id: req.params.id, owner: req.user!.id });
  if (!contact) throw ApiError.notFound('Contact not found');

  const fields = ['name', 'relation', 'phone', 'email', 'priority', 'notifyOnSOS', 'notifyOnTimer'] as const;
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      (contact as any)[field] = field === 'email' ? req.body[field] || undefined : req.body[field];
    }
  }
  await contact.save();
  await logAudit({
    actorId: req.user!.id,
    action: 'CONTACT_UPDATED',
    entityType: 'TrustedContact',
    entityId: String(contact._id),
    ip: req.ip,
  });
  return ok(res, contactPublic(contact), 'Trusted contact updated');
}

export async function deleteContact(req: Request, res: Response) {
  const contact = await TrustedContact.findOneAndDelete({
    _id: req.params.id,
    owner: req.user!.id,
  });
  if (!contact) throw ApiError.notFound('Contact not found');
  await logAudit({
    actorId: req.user!.id,
    action: 'CONTACT_DELETED',
    entityType: 'TrustedContact',
    entityId: req.params.id,
    ip: req.ip,
  });
  return ok(res, { id: req.params.id }, 'Trusted contact removed');
}
