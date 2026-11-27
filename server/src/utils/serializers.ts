import type {
  AppNotification,
  AuditLogEntry,
  CampusLocation,
  Claim,
  EmergencyRequest,
  IncidentReport,
  LostFoundItem,
  MedicalRequest,
  SafetyAlert,
  SafetyTimer,
  TrustedContact,
  User,
} from '@campus/shared';

export const idOf = (value: any): string | null => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id) return String(value._id);
  return String(value);
};

export const iso = (value: any): string | null => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const person = (value: any) =>
  value && typeof value === 'object' && value.name
    ? { id: idOf(value), name: value.name, email: value.email, phone: value.phone, role: value.role }
    : null;

const mapTimeline = (entries: any[] = []) =>
  entries.map((entry) => ({
    status: entry.status,
    note: entry.note,
    at: iso(entry.at) ?? new Date().toISOString(),
    by: person(entry.by) ? { id: person(entry.by)!.id!, name: person(entry.by)!.name } : null,
  }));

const mapMessages = (entries: any[] = []) =>
  entries.map((entry) => ({
    id: idOf(entry._id) ?? '',
    sender: {
      id: idOf(entry.sender) ?? '',
      name: entry.sender?.name ?? 'Staff',
      role: entry.sender?.role ?? 'security',
    },
    message: entry.message,
    at: iso(entry.at) ?? new Date().toISOString(),
  }));

export function userPublic(user: any): User {
  return {
    id: idOf(user) ?? '',
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.studentId || undefined,
    department: user.department || undefined,
    phone: user.phone || undefined,
    avatarUrl: user.avatarUrl || undefined,
    language: user.language ?? 'en',
    isActive: user.isActive !== false,
    createdAt: iso(user.createdAt) ?? '',
    lastLoginAt: iso(user.lastLoginAt) ?? undefined,
    privacy: user.privacy
      ? {
          shareLocationByDefault: user.privacy.shareLocationByDefault !== false,
          allowAnonymousReports: user.privacy.allowAnonymousReports !== false,
        }
      : undefined,
    accessibility: user.accessibility
      ? {
          textScale: user.accessibility.textScale ?? 1,
          highContrast: user.accessibility.highContrast === true,
          reducedMotion: user.accessibility.reducedMotion === true,
        }
      : undefined,
  };
}

export function staffPublic(user: any) {
  return {
    ...userPublic(user),
    phone: user.phone || undefined,
    lastLoginAt: iso(user.lastLoginAt) ?? undefined,
  };
}

export function emergencyPublic(doc: any): EmergencyRequest {
  return {
    id: idOf(doc) ?? '',
    referenceId: doc.referenceId,
    type: doc.type,
    severity: doc.severity,
    description: doc.description || undefined,
    location: {
      lat: doc.location?.lat ?? 0,
      lng: doc.location?.lng ?? 0,
      label: doc.location?.label || undefined,
    },
    status: doc.status,
    assignedTo: doc.assignedTo?.name
      ? {
          id: idOf(doc.assignedTo) ?? '',
          name: doc.assignedTo.name,
          phone: doc.assignedTo.phone || undefined,
          role: doc.assignedTo.role,
        }
      : null,
    timeline: mapTimeline(doc.timeline),
    messages: mapMessages(doc.messages),
    student: doc.student?.name
      ? {
          id: idOf(doc.student) ?? '',
          name: doc.student.name,
          studentId: doc.student.studentId || undefined,
          phone: doc.student.phone || undefined,
        }
      : undefined,
    createdAt: iso(doc.createdAt) ?? '',
    resolvedAt: iso(doc.resolvedAt),
  };
}

export function medicalPublic(doc: any): MedicalRequest {
  return {
    id: idOf(doc) ?? '',
    referenceId: doc.referenceId,
    kind: doc.kind,
    description: doc.description || undefined,
    notes: doc.notes || undefined,
    destination: doc.destination || undefined,
    location: {
      lat: doc.location?.lat ?? 0,
      lng: doc.location?.lng ?? 0,
      label: doc.location?.label || undefined,
    },
    status: doc.status,
    assignedTo: doc.assignedTo?.name
      ? {
          id: idOf(doc.assignedTo) ?? '',
          name: doc.assignedTo.name,
          phone: doc.assignedTo.phone || undefined,
          role: doc.assignedTo.role,
        }
      : null,
    timeline: mapTimeline(doc.timeline),
    messages: mapMessages(doc.messages),
    student: doc.student?.name
      ? {
          id: idOf(doc.student) ?? '',
          name: doc.student.name,
          studentId: doc.student.studentId || undefined,
          phone: doc.student.phone || undefined,
        }
      : undefined,
    createdAt: iso(doc.createdAt) ?? '',
    resolvedAt: iso(doc.resolvedAt),
  };
}

export function incidentPublic(doc: any, options: { viewerId?: string; isStaff?: boolean } = {}): IncidentReport {
  const reporterId = idOf(doc.reportedBy);
  const hideReporter =
    doc.anonymous === true && options.isStaff === true && reporterId !== options.viewerId;
  return {
    id: idOf(doc) ?? '',
    referenceId: doc.referenceId,
    category: doc.category,
    description: doc.description,
    happenedAt: iso(doc.happenedAt) ?? '',
    location: doc.location,
    images: doc.images ?? [],
    anonymous: Boolean(doc.anonymous),
    status: doc.status,
    assignedTo: doc.assignedTo?.name
      ? {
          id: idOf(doc.assignedTo) ?? '',
          name: doc.assignedTo.name,
          phone: doc.assignedTo.phone || undefined,
          role: doc.assignedTo.role,
        }
      : null,
    student:
      !hideReporter && doc.reportedBy?.name
        ? { id: reporterId ?? '', name: doc.reportedBy.name, studentId: doc.reportedBy.studentId || undefined }
        : null,
    updates: (doc.updates ?? []).map((u: any) => ({
      message: u.message,
      at: iso(u.at) ?? '',
      by: u.by?.name ? { id: idOf(u.by) ?? '', name: u.by.name } : null,
    })),
    createdAt: iso(doc.createdAt) ?? '',
  };
}

export function alertPublic(doc: any, userId?: string): SafetyAlert {
  const readBy: any[] = doc.readBy ?? [];
  return {
    id: idOf(doc) ?? '',
    title: doc.title,
    description: doc.description,
    category: doc.category,
    severity: doc.severity,
    location: doc.location || undefined,
    active: doc.active !== false,
    publishedAt: iso(doc.publishedAt) ?? '',
    read: userId ? readBy.some((id) => String(id) === userId) : false,
  };
}

export function itemPublic(
  doc: any,
  viewer?: { id: string; role: string },
): LostFoundItem {
  // Contact preference is private to the reporter and coordinating staff.
  const ownerId = idOf(doc.reportedBy);
  const canSeeContact =
    !viewer ||
    viewer.id === ownerId ||
    ['admin', 'security', 'medical'].includes(viewer.role);
  return {
    id: idOf(doc) ?? '',
    referenceId: doc.referenceId,
    name: doc.name,
    type: doc.type,
    category: doc.category,
    description: doc.description,
    color: doc.color || undefined,
    brand: doc.brand || undefined,
    location: doc.location,
    currentLocation: doc.currentLocation || undefined,
    occurredAt: iso(doc.occurredAt) ?? '',
    images: doc.images ?? [],
    status: doc.status,
    contactPreference: canSeeContact ? doc.contactPreference || undefined : undefined,
    reportedBy: doc.reportedBy?.name
      ? { id: idOf(doc.reportedBy) ?? '', name: doc.reportedBy.name }
      : null,
    createdAt: iso(doc.createdAt) ?? '',
  };
}

export function claimPublic(doc: any): Claim {
  const item = doc.item;
  return {
    id: idOf(doc) ?? '',
    item:
      item && typeof item === 'object' && item.name
        ? { id: idOf(item) ?? '', name: item.name }
        : idOf(item) ?? '',
    itemName: item && typeof item === 'object' ? item.name : undefined,
    claimant: doc.claimant?.name
      ? { id: idOf(doc.claimant) ?? '', name: doc.claimant.name, email: doc.claimant.email }
      : undefined,
    message: doc.message,
    status: doc.status,
    reviewNote: doc.reviewNote || undefined,
    reviewedBy: doc.reviewedBy?.name
      ? { id: idOf(doc.reviewedBy) ?? '', name: doc.reviewedBy.name }
      : null,
    createdAt: iso(doc.createdAt) ?? '',
  };
}

export function contactPublic(doc: any): TrustedContact {
  return {
    id: idOf(doc) ?? '',
    name: doc.name,
    relation: doc.relation,
    phone: doc.phone,
    email: doc.email || undefined,
    priority: doc.priority ?? 1,
    notifyOnSOS: doc.notifyOnSOS !== false,
    notifyOnTimer: doc.notifyOnTimer !== false,
  };
}

export function locationPublic(doc: any): CampusLocation {
  return {
    id: idOf(doc) ?? '',
    name: doc.name,
    category: doc.category,
    description: doc.description || undefined,
    lat: doc.lat,
    lng: doc.lng,
    phone: doc.phone || undefined,
    active: doc.active !== false,
  };
}

export function timerPublic(doc: any): SafetyTimer {
  return {
    id: idOf(doc) ?? '',
    durationMinutes: doc.durationMinutes,
    startedAt: iso(doc.startedAt) ?? '',
    expiresAt: iso(doc.expiresAt) ?? '',
    status: doc.status,
    shareLocation: doc.shareLocation !== false,
    destination: doc.destination || undefined,
    trustedContact: doc.trustedContact?.name
      ? {
          id: idOf(doc.trustedContact) ?? '',
          name: doc.trustedContact.name,
          phone: doc.trustedContact.phone,
        }
      : null,
    createdAt: iso(doc.createdAt) ?? '',
  };
}

export function notificationPublic(doc: any): AppNotification {
  return {
    id: idOf(doc) ?? '',
    type: doc.type,
    title: doc.title,
    message: doc.message,
    data: doc.data ?? {},
    read: doc.read === true,
    createdAt: iso(doc.createdAt) ?? '',
  };
}

export function auditPublic(doc: any): AuditLogEntry {
  return {
    id: idOf(doc) ?? '',
    actor: doc.actor?.name
      ? { id: idOf(doc.actor) ?? '', name: doc.actor.name, role: doc.actor.role }
      : null,
    action: doc.action,
    entityType: doc.entityType,
    entityId: doc.entityId || undefined,
    meta: doc.meta ?? {},
    createdAt: iso(doc.createdAt) ?? '',
  };
}
