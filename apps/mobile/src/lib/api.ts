import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';
import type {
  ApiResponse,
  AppNotification,
  CampusLocation,
  Claim,
  EmergencyRequest,
  IncidentReport,
  LostFoundItem,
  MedicalRequest,
  PaginationMeta,
  SafetyAlert,
  SafetyTimer,
  TrustedContact,
  User,
} from '@campus/shared';
import { clearSession, getToken } from './storage';

const DEV_API_URL = 'http://localhost:4000/api';
const PRODUCTION_API_URL = 'https://campus-emergency-and-safety-assista.vercel.app/api';
const LOOPBACK_URL = /^https?:\/\/(?:localhost|127\.0\.0\.1|10\.0\.2\.2)(?::\d+)?(?:\/|$)/i;

function resolveApiUrl(): string {
  const configured = (
    process.env.EXPO_PUBLIC_API_URL ??
    (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
    ''
  )
    .trim()
    .replace(/\/$/, '');

  if (__DEV__) return configured || DEV_API_URL;
  // A release build must never call a loopback/emulator host.
  return configured && !LOOPBACK_URL.test(configured) ? configured : PRODUCTION_API_URL;
}

export const API_URL: string = resolveApiUrl();

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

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
      const isAuthAttempt = /\/auth\/(login|register|forgot-password|reset-password)/.test(url);
      if (!isAuthAttempt) {
        void clearSession();
        onUnauthorized?.();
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
      return `Unable to reach the server at ${API_URL}. Check that the API is running and your device can reach it.`;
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

export interface AuthPayload {
  user: User;
  token: string;
}

export const authApi = {
  login: (body: { email: string; password: string }) =>
    request<AuthPayload>({ method: 'POST', url: '/auth/login', data: body }),
  register: (body: Record<string, unknown>) =>
    request<AuthPayload>({ method: 'POST', url: '/auth/register', data: body }),
  me: () => request<User>({ method: 'GET', url: '/auth/me' }),
  logout: () => request<{ loggedOut: boolean }>({ method: 'POST', url: '/auth/logout' }),
};

export const userApi = {
  updateMe: (body: Record<string, unknown>) => request<User>({ method: 'PATCH', url: '/users/me', data: body }),
  savePushToken: (token: string | null) =>
    request<{ saved: boolean }>({ method: 'POST', url: '/users/me/push-token', data: { token } }),
};

export const emergencyApi = {
  create: (body: Record<string, unknown>) =>
    request<EmergencyRequest>({ method: 'POST', url: '/emergencies', data: body }),
  mine: () => request<EmergencyRequest[]>({ method: 'GET', url: '/emergencies/mine' }),
  get: (id: string) => request<EmergencyRequest>({ method: 'GET', url: `/emergencies/${id}` }),
  cancel: (id: string) => request<EmergencyRequest>({ method: 'POST', url: `/emergencies/${id}/cancel` }),
  sendMessage: (id: string, message: string) =>
    request<unknown[]>({ method: 'POST', url: `/emergencies/${id}/messages`, data: { message } }),
};

export const medicalApi = {
  create: (body: Record<string, unknown>) =>
    request<MedicalRequest>({ method: 'POST', url: '/medical', data: body }),
  mine: () => request<MedicalRequest[]>({ method: 'GET', url: '/medical/mine' }),
  get: (id: string) => request<MedicalRequest>({ method: 'GET', url: `/medical/${id}` }),
  cancel: (id: string) => request<MedicalRequest>({ method: 'POST', url: `/medical/${id}/cancel` }),
  sendMessage: (id: string, message: string) =>
    request<unknown[]>({ method: 'POST', url: `/medical/${id}/messages`, data: { message } }),
};

export const incidentApi = {
  create: (body: Record<string, unknown>) =>
    request<IncidentReport>({ method: 'POST', url: '/incidents', data: body }),
  mine: () => request<IncidentReport[]>({ method: 'GET', url: '/incidents/mine' }),
  get: (id: string) => request<IncidentReport>({ method: 'GET', url: `/incidents/${id}` }),
};

export interface ItemDetail extends LostFoundItem {
  myClaim: Claim | null;
  claimCount: number;
}

export const lostFoundApi = {
  list: (params?: Record<string, unknown>) => listRequest<LostFoundItem>('/lost-found', params),
  mine: () => request<LostFoundItem[]>({ method: 'GET', url: '/lost-found/mine' }),
  get: (id: string) => request<ItemDetail>({ method: 'GET', url: `/lost-found/${id}` }),
  create: (body: Record<string, unknown>) =>
    request<LostFoundItem>({ method: 'POST', url: '/lost-found', data: body }),
  claim: (id: string, body: { message: string; answer?: string }) =>
    request<Claim>({ method: 'POST', url: `/lost-found/${id}/claims`, data: body }),
};

export const alertApi = {
  list: () => request<SafetyAlert[]>({ method: 'GET', url: '/alerts' }),
  get: (id: string) => request<SafetyAlert>({ method: 'GET', url: `/alerts/${id}` }),
  markRead: (id: string) => request<SafetyAlert>({ method: 'POST', url: `/alerts/${id}/read` }),
};

export const locationApi = {
  list: () => request<CampusLocation[]>({ method: 'GET', url: '/locations' }),
};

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

export interface NotificationsPayload {
  items: AppNotification[];
  unreadCount: number;
}

export const notificationApi = {
  list: () => request<NotificationsPayload>({ method: 'GET', url: '/notifications' }),
  markRead: (id: string) => request<AppNotification>({ method: 'POST', url: `/notifications/${id}/read` }),
  markAllRead: () => request<{ updated: number }>({ method: 'POST', url: '/notifications/read-all' }),
};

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

export const dashboardApi = {
  student: () => request<StudentDashboardData>({ method: 'GET', url: '/dashboard/student' }),
};

export const contactApi = {
  list: () => request<TrustedContact[]>({ method: 'GET', url: '/contacts' }),
};
