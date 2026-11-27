export type Role = 'student' | 'security' | 'medical' | 'admin';
export type StaffRole = Exclude<Role, 'student'>;

export interface GeoPoint {
  lat: number;
  lng: number;
  label?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  studentId?: string;
  department?: string;
  phone?: string;
  avatarUrl?: string;
  language: 'en' | 'ur';
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  privacy?: {
    shareLocationByDefault: boolean;
    allowAnonymousReports: boolean;
  };
  accessibility?: {
    textScale: number;
    highContrast: boolean;
    reducedMotion: boolean;
  };
}

export interface AuthResponse {
  user: User;
  token: string;
}

export type EmergencyType =
  | 'medical'
  | 'security_threat'
  | 'harassment'
  | 'fire'
  | 'accident'
  | 'suspicious_activity'
  | 'other';

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export type RequestStatus =
  | 'submitted'
  | 'received'
  | 'assigned'
  | 'en_route'
  | 'arrived'
  | 'resolved'
  | 'cancelled';

export interface TimelineEntry {
  status: string;
  note?: string;
  at: string;
  by?: { id: string; name: string } | null;
}

export interface AssignedStaff {
  id: string;
  name: string;
  phone?: string;
  role?: Role;
}

export interface RequestMessage {
  id: string;
  sender: { id: string; name: string; role: Role };
  message: string;
  at: string;
}

export interface EmergencyRequest {
  id: string;
  referenceId: string;
  type: EmergencyType;
  severity: Severity;
  description?: string;
  location: GeoPoint;
  status: RequestStatus;
  assignedTo?: AssignedStaff | null;
  timeline: TimelineEntry[];
  messages?: RequestMessage[];
  student?: { id: string; name: string; studentId?: string; phone?: string };
  createdAt: string;
  resolvedAt?: string | null;
}

export type MedicalKind = 'sos' | 'ambulance' | 'assistance';

export interface MedicalRequest {
  id: string;
  referenceId: string;
  kind: MedicalKind;
  description?: string;
  notes?: string;
  destination?: string;
  location: GeoPoint;
  status: RequestStatus;
  assignedTo?: AssignedStaff | null;
  timeline: TimelineEntry[];
  messages?: RequestMessage[];
  student?: { id: string; name: string; studentId?: string; phone?: string };
  createdAt: string;
  resolvedAt?: string | null;
}

export type IncidentCategory =
  | 'harassment'
  | 'theft'
  | 'suspicious_activity'
  | 'unsafe_area'
  | 'violence'
  | 'accident'
  | 'other';

export type IncidentStatus =
  | 'submitted'
  | 'under_review'
  | 'assigned'
  | 'investigating'
  | 'resolved'
  | 'closed';

export interface IncidentUpdate {
  message: string;
  at: string;
  by?: { id: string; name: string } | null;
}

export interface IncidentReport {
  id: string;
  referenceId: string;
  category: IncidentCategory;
  description: string;
  happenedAt: string;
  location: string;
  images: string[];
  anonymous: boolean;
  status: IncidentStatus;
  assignedTo?: AssignedStaff | null;
  student?: { id: string; name: string; studentId?: string } | null;
  updates: IncidentUpdate[];
  createdAt: string;
}

export type AlertCategory = 'emergency' | 'security' | 'weather' | 'campus_closure' | 'general';
export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface SafetyAlert {
  id: string;
  title: string;
  description: string;
  category: AlertCategory;
  severity: AlertSeverity;
  location?: string;
  active: boolean;
  publishedAt: string;
  read?: boolean;
}

export type LostFoundType = 'lost' | 'found';
export type ItemStatus =
  | 'available'
  | 'claim_requested'
  | 'under_verification'
  | 'returned'
  | 'closed';

export interface LostFoundItem {
  id: string;
  referenceId: string;
  name: string;
  type: LostFoundType;
  category: string;
  description: string;
  color?: string;
  brand?: string;
  location: string;
  currentLocation?: string;
  occurredAt: string;
  images: string[];
  status: ItemStatus;
  contactPreference?: string;
  reportedBy?: { id: string; name: string } | null;
  createdAt: string;
}

export type ClaimStatus = 'pending' | 'approved' | 'rejected';

export interface Claim {
  id: string;
  item: string | { id: string; name: string };
  itemName?: string;
  claimant?: { id: string; name: string; email?: string };
  message: string;
  status: ClaimStatus;
  reviewNote?: string;
  reviewedBy?: { id: string; name: string } | null;
  createdAt: string;
}

export interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  email?: string;
  priority: number;
  notifyOnSOS: boolean;
  notifyOnTimer: boolean;
}

export type CampusLocationCategory =
  | 'security_office'
  | 'medical'
  | 'safe_zone'
  | 'emergency_exit'
  | 'building'
  | 'emergency_point';

export interface CampusLocation {
  id: string;
  name: string;
  category: CampusLocationCategory;
  description?: string;
  lat: number;
  lng: number;
  phone?: string;
  active: boolean;
}

export type SafetyTimerStatus = 'active' | 'completed' | 'expired' | 'cancelled';

export interface SafetyTimer {
  id: string;
  durationMinutes: number;
  startedAt: string;
  expiresAt: string;
  status: SafetyTimerStatus;
  shareLocation: boolean;
  destination?: string;
  trustedContact?: { id: string; name: string; phone: string } | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor?: { id: string; name: string; role: Role } | null;
  action: string;
  entityType: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

export interface DashboardStats {
  openIncidents: number;
  emergencyRequests: number;
  activeEmergencies: number;
  resolvedEmergencies: number;
  medicalRequests: number;
  pendingClaims: number;
  activeAlerts: number;
  lostFoundReports: number;
  totalStudents?: number;
  totalStaff?: number;
  chart?: { date: string; emergencies: number; incidents: number }[];
  emergencyByType?: { type: EmergencyType; count: number }[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}
