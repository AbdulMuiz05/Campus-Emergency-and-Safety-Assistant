import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import type {
  AppNotification,
  ApiResponse,
  CampusLocation,
  Claim,
  DashboardStats,
  EmergencyRequest,
  IncidentReport,
  LostFoundItem,
  MedicalRequest,
  PaginationMeta,
  SafetyAlert,
  SafetyTimer,
  TrustedContact,
  User,
  AuditLogEntry,
} from '@campus/shared';
import type {
  ItemDetail,
  NotificationsPayload,
  StaffDashboardData,
  StudentDashboardData,
} from './types';
import { clearSession, getToken } from './storage';

export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:4000/api';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 25000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const url = error.config?.url ?? '';
      const isLoginAttempt = /\/auth\/(login|register|forgot-password|reset-password)/.test(url);
      if (!isLoginAttempt) {
        clearSession();
        window.dispatchEvent(new Event('csa:unauthorized'));
      }
    }
    return Promise.reject(error);
  },
);

type ErrorBody = { message?: string; details?: { path?: string; message?: string }[] };

export function apiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ErrorBody>;
    const body = axiosError.response?.data;
    if (body?.details?.length) {
      const detail = body.details[0];
      return detail.path ? `${detail.path}: ${detail.message}` : String(detail.message);
    }
    if (body?.message) return body.message;
    if (axiosError.code === 'ECONNABORTED') return 'The request timed out. Check your connection and try again.';
    if (!axiosError.response) {
      return 'Unable to reach the server. Check that the API is running and your connection is stable.';
    }
    return `Request failed (${axiosError.response.status}). Please try again.`;
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}

async function request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
  const { data } = await api.request<ApiResponse<T>>(config);
  return data;
}

const cleanParams = (params?: Record<string, unknown>) => {
  if (!params) return undefined;
  const cleaned: Record<string, unknown> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    cleaned[key] = value;
  });
  return cleaned;
};

async function listRequest<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<{ items: T[]; meta: PaginationMeta }> {
  const response = await request<T[]>({ method: 'GET', url, params: cleanParams(params) });
  return {
    items: response.data ?? [],
    meta: response.meta ?? { page: 1, limit: 20, total: response.data?.length ?? 0, totalPages: 1 },
  };
}

// ------------------------------------------------------------------ auth ----

export interface AuthPayload {
  user: User;
  token: string;
}

export const authApi = {
  login: (body: { email: string; password: string; remember?: boolean }) =>
    request<AuthPayload>({ method: 'POST', url: '/auth/login', data: body }),
  register: (body: Record<string, unknown>) =>
    request<AuthPayload>({ method: 'POST', url: '/auth/register', data: body }),
  me: () => request<User>({ method: 'GET', url: '/auth/me' }),
  logout: () => request<{ loggedOut: boolean }>({ method: 'POST', url: '/auth/logout' }),
  forgotPassword: (email: string) =>
    request<{ devResetToken?: string }>({ method: 'POST', url: '/auth/forgot-password', data: { email } }),
  resetPassword: (token: string, password: string) =>
    request<{ reset: boolean }>({ method: 'POST', url: '/auth/reset-password', data: { token, password } }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ changed: boolean }>({
      method: 'POST',
      url: '/auth/change-password',
      data: { currentPassword, newPassword },
    }),
};

// ------------------------------------------------------------------ user ----

export const userApi = {
  updateMe: (body: Record<string, unknown>) => request<User>({ method: 'PATCH', url: '/users/me', data: body }),
  savePushToken: (token: string | null) =>
    request<{ saved: boolean }>({ method: 'POST', url: '/users/me/push-token', data: { token } }),
  staffDirectory: () =>
    request<{ id: string; name: string; role: string; phone?: string }[]>({ method: 'GET', url: '/users/staff' }),
};

// ------------------------------------------------------------ emergencies ---

export const emergencyApi = {
  create: (body: Record<string, unknown>) =>
    request<EmergencyRequest>({ method: 'POST', url: '/emergencies', data: body }),
  mine: () => request<EmergencyRequest[]>({ method: 'GET', url: '/emergencies/mine' }),
  get: (id: string) => request<EmergencyRequest>({ method: 'GET', url: `/emergencies/${id}` }),
  cancel: (id: string) => request<EmergencyRequest>({ method: 'POST', url: `/emergencies/${id}/cancel` }),
  sendMessage: (id: string, message: string) =>
    request<unknown[]>({ method: 'POST', url: `/emergencies/${id}/messages`, data: { message } }),
  list: (params?: Record<string, unknown>) => listRequest<EmergencyRequest>('/emergencies', params),
  updateStatus: (id: string, status: string, note?: string) =>
    request<EmergencyRequest>({ method: 'PATCH', url: `/emergencies/${id}/status`, data: { status, note } }),
  assign: (id: string, staffId?: string) =>
    request<EmergencyRequest>({ method: 'POST', url: `/emergencies/${id}/assign`, data: { staffId } }),
};

// ---------------------------------------------------------------- medical ---

export const medicalApi = {
  create: (body: Record<string, unknown>) =>
    request<MedicalRequest>({ method: 'POST', url: '/medical', data: body }),
  mine: () => request<MedicalRequest[]>({ method: 'GET', url: '/medical/mine' }),
  get: (id: string) => request<MedicalRequest>({ method: 'GET', url: `/medical/${id}` }),
  cancel: (id: string) => request<MedicalRequest>({ method: 'POST', url: `/medical/${id}/cancel` }),
  sendMessage: (id: string, message: string) =>
    request<unknown[]>({ method: 'POST', url: `/medical/${id}/messages`, data: { message } }),
  list: (params?: Record<string, unknown>) => listRequest<MedicalRequest>('/medical', params),
  updateStatus: (id: string, status: string, note?: string) =>
    request<MedicalRequest>({ method: 'PATCH', url: `/medical/${id}/status`, data: { status, note } }),
  assign: (id: string, staffId?: string) =>
    request<MedicalRequest>({ method: 'POST', url: `/medical/${id}/assign`, data: { staffId } }),
};

// -------------------------------------------------------------- incidents ---

export const incidentApi = {
  create: (body: Record<string, unknown>) =>
    request<IncidentReport>({ method: 'POST', url: '/incidents', data: body }),
  mine: () => request<IncidentReport[]>({ method: 'GET', url: '/incidents/mine' }),
  get: (id: string) => request<IncidentReport>({ method: 'GET', url: `/incidents/${id}` }),
  list: (params?: Record<string, unknown>) => listRequest<IncidentReport>('/incidents', params),
  addUpdate: (id: string, status: string | undefined, message: string) =>
    request<IncidentReport>({
      method: 'POST',
      url: `/incidents/${id}/updates`,
      data: { status: status || undefined, message },
    }),
};

// ----------------------------------------------------------------- alerts ---

export const alertApi = {
  list: (params?: Record<string, unknown>) =>
    request<SafetyAlert[]>({ method: 'GET', url: '/alerts', params: cleanParams(params) }),
  get: (id: string) => request<SafetyAlert>({ method: 'GET', url: `/alerts/${id}` }),
  markRead: (id: string) => request<SafetyAlert>({ method: 'POST', url: `/alerts/${id}/read` }),
  create: (body: Record<string, unknown>) =>
    request<SafetyAlert>({ method: 'POST', url: '/alerts', data: body }),
  update: (id: string, body: Record<string, unknown>) =>
    request<SafetyAlert>({ method: 'PATCH', url: `/alerts/${id}`, data: body }),
  remove: (id: string) => request<{ id: string }>({ method: 'DELETE', url: `/alerts/${id}` }),
};

// ------------------------------------------------------------ lost & found ---

export const lostFoundApi = {
  list: (params?: Record<string, unknown>) => listRequest<LostFoundItem>('/lost-found', params),
  mine: () => request<LostFoundItem[]>({ method: 'GET', url: '/lost-found/mine' }),
  get: (id: string) => request<ItemDetail>({ method: 'GET', url: `/lost-found/${id}` }),
  create: (body: Record<string, unknown>) =>
    request<LostFoundItem>({ method: 'POST', url: '/lost-found', data: body }),
  update: (id: string, body: Record<string, unknown>) =>
    request<LostFoundItem>({ method: 'PATCH', url: `/lost-found/${id}`, data: body }),
  remove: (id: string) => request<{ id: string }>({ method: 'DELETE', url: `/lost-found/${id}` }),
  claim: (id: string, body: { message: string; answer?: string }) =>
    request<Claim>({ method: 'POST', url: `/lost-found/${id}/claims`, data: body }),
};

// ----------------------------------------------------------------- claims ---

export const claimApi = {
  mine: () => request<Claim[]>({ method: 'GET', url: '/claims/mine' }),
  list: (params?: Record<string, unknown>) => listRequest<Claim>('/claims', params),
  review: (id: string, status: 'approved' | 'rejected', note?: string) =>
    request<Claim>({ method: 'PATCH', url: `/claims/${id}/review`, data: { status, note } }),
};

// --------------------------------------------------------------- contacts ---

export const contactApi = {
  list: () => request<TrustedContact[]>({ method: 'GET', url: '/contacts' }),
  create: (body: Record<string, unknown>) =>
    request<TrustedContact>({ method: 'POST', url: '/contacts', data: body }),
  update: (id: string, body: Record<string, unknown>) =>
    request<TrustedContact>({ method: 'PATCH', url: `/contacts/${id}`, data: body }),
  remove: (id: string) => request<{ id: string }>({ method: 'DELETE', url: `/contacts/${id}` }),
};

// -------------------------------------------------------------- locations ---

export const locationApi = {
  list: (params?: Record<string, unknown>) =>
    request<CampusLocation[]>({ method: 'GET', url: '/locations', params: cleanParams(params) }),
  create: (body: Record<string, unknown>) =>
    request<CampusLocation>({ method: 'POST', url: '/locations', data: body }),
  update: (id: string, body: Record<string, unknown>) =>
    request<CampusLocation>({ method: 'PATCH', url: `/locations/${id}`, data: body }),
  remove: (id: string) => request<{ id: string }>({ method: 'DELETE', url: `/locations/${id}` }),
};

// ------------------------------------------------------------------ timer ---

export const timerApi = {
  active: () => request<SafetyTimer | null>({ method: 'GET', url: '/safety-timer/active' }),
  mine: () => request<SafetyTimer[]>({ method: 'GET', url: '/safety-timer/mine' }),
  create: (body: Record<string, unknown>) =>
    request<SafetyTimer>({ method: 'POST', url: '/safety-timer', data: body }),
  checkIn: (id: string, status: 'completed' | 'cancelled') =>
    request<SafetyTimer>({ method: 'POST', url: `/safety-timer/${id}/check-in`, data: { status } }),
  extend: (id: string, minutes: number) =>
    request<SafetyTimer>({ method: 'POST', url: `/safety-timer/${id}/extend`, data: { minutes } }),
};

// ----------------------------------------------------------- notifications ---

export const notificationApi = {
  list: () => request<NotificationsPayload>({ method: 'GET', url: '/notifications' }),
  markRead: (id: string) =>
    request<AppNotification>({ method: 'POST', url: `/notifications/${id}/read` }),
  markAllRead: () =>
    request<{ updated: number }>({ method: 'POST', url: '/notifications/read-all' }),
};

// -------------------------------------------------------------- dashboard ---

export const dashboardApi = {
  student: () => request<StudentDashboardData>({ method: 'GET', url: '/dashboard/student' }),
  staff: () => request<StaffDashboardData>({ method: 'GET', url: '/dashboard/staff' }),
};

// ------------------------------------------------------------------ admin ---

export const adminApi = {
  users: (params?: Record<string, unknown>) => listRequest<User>('/admin/users', params),
  createStaff: (body: Record<string, unknown>) =>
    request<User>({ method: 'POST', url: '/admin/staff', data: body }),
  updateUser: (id: string, body: Record<string, unknown>) =>
    request<User>({ method: 'PATCH', url: `/admin/users/${id}`, data: body }),
  deleteUser: (id: string, hard?: boolean) =>
    request<User | { id: string }>({
      method: 'DELETE',
      url: `/admin/users/${id}`,
      params: hard ? { hard: 'true' } : undefined,
    }),
  auditLogs: (params?: Record<string, unknown>) => listRequest<AuditLogEntry>('/admin/audit-logs', params),
};

// ----------------------------------------------------------------- upload ---

export const uploadApi = {
  upload: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await api.post<ApiResponse<{ url: string }>>('/uploads', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data.url;
  },
};

export type StaffDashboardStats = DashboardStats;
