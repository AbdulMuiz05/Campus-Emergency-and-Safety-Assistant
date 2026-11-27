import type { Request, Response } from 'express';
import { CampusLocation } from '../models/location.model';
import { ApiError } from '../utils/ApiError';
import { created, ok } from '../utils/responses';
import { locationPublic } from '../utils/serializers';
import { emitToAll } from '../services/realtime.service';
import { logAudit } from '../services/audit.service';

export async function listLocations(req: Request, res: Response) {
  const includeInactive = req.query.includeInactive === '1' && req.user!.role === 'admin';
  const filter: Record<string, any> = includeInactive ? {} : { active: true };
  const category = req.query.category as string | undefined;
  if (category && category !== 'all') filter.category = category;

  const locations = await CampusLocation.find(filter).sort({ category: 1, name: 1 }).lean();
  return ok(res, locations.map(locationPublic));
}

export async function createLocation(req: Request, res: Response) {
  const { name, category, description, lat, lng, phone, active } = req.body;
  const location = await CampusLocation.create({
    name,
    category,
    description: description || undefined,
    lat,
    lng,
    phone: phone || undefined,
    active: active !== false,
  });
  const data = locationPublic(location);
  emitToAll('locations:update', { action: 'created', location: data });
  await logAudit({
    actorId: req.user!.id,
    action: 'LOCATION_CREATED',
    entityType: 'CampusLocation',
    entityId: String(location._id),
    ip: req.ip,
  });
  return created(res, data, 'Campus location added');
}

export async function updateLocation(req: Request, res: Response) {
  const location = await CampusLocation.findById(req.params.id);
  if (!location) throw ApiError.notFound('Location not found');

  const fields = ['name', 'category', 'description', 'lat', 'lng', 'phone', 'active'] as const;
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      (location as any)[field] =
        field === 'description' || field === 'phone' ? req.body[field] || undefined : req.body[field];
    }
  }
  await location.save();
  const data = locationPublic(location);
  emitToAll('locations:update', { action: 'updated', location: data });
  await logAudit({
    actorId: req.user!.id,
    action: 'LOCATION_UPDATED',
    entityType: 'CampusLocation',
    entityId: String(location._id),
    ip: req.ip,
  });
  return ok(res, data, 'Campus location updated');
}

export async function deleteLocation(req: Request, res: Response) {
  const location = await CampusLocation.findByIdAndDelete(req.params.id);
  if (!location) throw ApiError.notFound('Location not found');
  emitToAll('locations:update', { action: 'removed', id: req.params.id });
  await logAudit({
    actorId: req.user!.id,
    action: 'LOCATION_DELETED',
    entityType: 'CampusLocation',
    entityId: req.params.id,
    ip: req.ip,
  });
  return ok(res, { id: req.params.id }, 'Campus location removed');
}
