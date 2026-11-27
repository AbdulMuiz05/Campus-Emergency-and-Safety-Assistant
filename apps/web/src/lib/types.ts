import type {
  AppNotification,
  Claim,
  DashboardStats,
  EmergencyRequest,
  EmergencyType,
  GeoPoint,
  IncidentReport,
  LostFoundItem,
  MedicalRequest,
  SafetyAlert,
  SafetyTimer,
  Severity,
} from '@campus/shared';
import type { LucideIcon } from 'lucide-react';

export interface RecentRequest {
  kind: 'emergency' | 'medical';
  id: string;
  referenceId: string;
  title: string;
  status: string;
  severity: string | null;
  createdAt: string;
}

export interface StudentDashboardData {
  recentRequests: RecentRequest[];
  activeEmergency: EmergencyRequest | null;
  activeMedical: MedicalRequest | null;
  activeTimer: SafetyTimer | null;
  unreadNotifications: number;
  alerts: SafetyAlert[];
  trustedContacts: number;
}

export interface StaffDashboardData {
  stats: DashboardStats;
  recentEmergencies: EmergencyRequest[];
  recentMedical: MedicalRequest[];
  recentIncidents: IncidentReport[];
  recentClaims: Claim[];
}

export interface NotificationsPayload {
  items: AppNotification[];
  unreadCount: number;
}

export interface ItemDetail extends LostFoundItem {
  myClaim: Claim | null;
  claimCount: number;
}

export interface SuccessAction {
  label: string;
  to: string;
}

export interface SuccessScreenState {
  title?: string;
  message: string;
  referenceId?: string;
  statusLabel?: string;
  icon?: 'success' | 'emergency' | 'medical' | 'item' | 'claim' | 'alert' | 'incident';
  submittedAt?: string;
  primaryAction?: SuccessAction;
  homeTo?: string;
}

export interface EmergencyDraft {
  type: EmergencyType;
  severity: Severity;
  description: string;
  location: GeoPoint;
}

export interface MedicalDraft {
  kind: 'sos' | 'ambulance' | 'assistance';
  description: string;
  notes: string;
  destination: string;
  location: GeoPoint;
}

export interface OptionItem {
  value: string;
  label: string;
  description?: string;
  icon?: LucideIcon;
}
