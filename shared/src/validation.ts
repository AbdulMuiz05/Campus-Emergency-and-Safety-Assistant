import { z } from 'zod';

const email = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Enter a valid email address')
  .toLowerCase();

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/[0-9]/, 'Password must include a number');

const phone = z
  .string()
  .trim()
  .regex(/^[+0-9()\-\s]{7,20}$/, 'Enter a valid phone number');

const dateLike = z
  .string()
  .min(1, 'Date and time is required')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date and time');

export const geoPointSchema = z.object({
  lat: z.number({ invalid_type_error: 'Location is required' }).min(-90).max(90),
  lng: z.number({ invalid_type_error: 'Location is required' }).min(-180).max(180),
  label: z.string().trim().max(200).optional(),
});

export const emergencyTypeSchema = z.enum([
  'medical',
  'security_threat',
  'harassment',
  'fire',
  'accident',
  'suspicious_activity',
  'other',
]);

export const severitySchema = z.enum(['low', 'medium', 'high', 'critical']);

export const requestStatusSchema = z.enum([
  'submitted',
  'received',
  'assigned',
  'en_route',
  'arrived',
  'resolved',
  'cancelled',
]);

// ---------------------------------------------------------------- auth -----

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional().default(false),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  email,
  password,
  studentId: z.string().trim().max(30).optional().or(z.literal('')),
  department: z.string().trim().max(80).optional().or(z.literal('')),
  phone: phone.optional().or(z.literal('')),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required'),
  password,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: password,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phone.optional().or(z.literal('')),
  department: z.string().trim().max(80).optional(),
  avatarUrl: z.string().trim().max(500).optional().or(z.literal('')),
  language: z.enum(['en', 'ur']).optional(),
  privacy: z
    .object({
      shareLocationByDefault: z.boolean(),
      allowAnonymousReports: z.boolean(),
    })
    .optional(),
  accessibility: z
    .object({
      textScale: z.number().min(0.85).max(1.5),
      highContrast: z.boolean(),
      reducedMotion: z.boolean(),
    })
    .optional(),
});

// ---------------------------------------------------------- emergencies ----

export const emergencyCreateSchema = z.object({
  type: emergencyTypeSchema,
  severity: severitySchema.default('high'),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  location: geoPointSchema,
});

export const medicalCreateSchema = z.object({
  kind: z.enum(['sos', 'ambulance', 'assistance']),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
  destination: z.string().trim().max(200).optional().or(z.literal('')),
  location: geoPointSchema,
});

export const statusUpdateSchema = z.object({
  status: requestStatusSchema,
  note: z.string().trim().max(500).optional().or(z.literal('')),
});

// -------------------------------------------------------------- incidents --

export const incidentCategorySchema = z.enum([
  'harassment',
  'theft',
  'suspicious_activity',
  'unsafe_area',
  'violence',
  'accident',
  'other',
]);

export const incidentStatusSchema = z.enum([
  'submitted',
  'under_review',
  'assigned',
  'investigating',
  'resolved',
  'closed',
]);

export const incidentCreateSchema = z.object({
  category: incidentCategorySchema,
  description: z.string().trim().min(10, 'Describe what happened (at least 10 characters)').max(2000),
  happenedAt: dateLike,
  location: z.string().trim().min(2, 'Location is required').max(200),
  anonymous: z.boolean().optional().default(false),
  imageUrls: z.array(z.string().trim().min(1)).max(5).optional().default([]),
});

export const incidentUpdateSchema = z.object({
  status: incidentStatusSchema.optional(),
  message: z.string().trim().min(1, 'Add a message').max(1000),
});

// ------------------------------------------------------------ alerts ------

export const alertCategorySchema = z.enum([
  'emergency',
  'security',
  'weather',
  'campus_closure',
  'general',
]);

export const alertCreateSchema = z.object({
  title: z.string().trim().min(3, 'Title is required').max(120),
  description: z.string().trim().min(5, 'Description is required').max(2000),
  category: alertCategorySchema,
  severity: z.enum(['info', 'warning', 'critical']),
  location: z.string().trim().max(200).optional().or(z.literal('')),
  active: z.boolean().optional().default(true),
});

// ------------------------------------------------------ lost & found ------

export const itemCreateSchema = z.object({
  type: z.enum(['lost', 'found']),
  name: z.string().trim().min(2, 'Item name is required').max(120),
  category: z.string().trim().min(1, 'Select a category').max(40),
  description: z.string().trim().min(5, 'Add a short description').max(2000),
  color: z.string().trim().max(40).optional().or(z.literal('')),
  brand: z.string().trim().max(60).optional().or(z.literal('')),
  location: z.string().trim().min(2, 'Location is required').max(200),
  currentLocation: z.string().trim().max(200).optional().or(z.literal('')),
  occurredAt: dateLike,
  contactPreference: z.string().trim().max(200).optional().or(z.literal('')),
  imageUrls: z.array(z.string().trim().min(1)).max(5).optional().default([]),
});

export const claimCreateSchema = z.object({
  message: z
    .string()
    .trim()
    .min(10, 'Describe why this item is yours (at least 10 characters)')
    .max(1000),
  answer: z.string().trim().max(300).optional().or(z.literal('')),
});

export const claimReviewSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(500).optional().or(z.literal('')),
});

// ----------------------------------------------------------- contacts -----

export const contactCreateSchema = z.object({
  name: z.string().trim().min(2, 'Contact name is required').max(80),
  relation: z.string().trim().min(2, 'Relationship is required').max(60),
  phone,
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  priority: z.number().int().min(1).max(9).optional().default(1),
  notifyOnSOS: z.boolean().optional().default(true),
  notifyOnTimer: z.boolean().optional().default(true),
});

// -------------------------------------------------------- safety timer ----

export const timerCreateSchema = z.object({
  durationMinutes: z
    .number({ invalid_type_error: 'Choose a duration' })
    .int()
    .min(1)
    .max(1440),
  trustedContactId: z.string().trim().optional().or(z.literal('')),
  shareLocation: z.boolean().optional().default(true),
  destination: z.string().trim().max(200).optional().or(z.literal('')),
});

export const timerCheckInSchema = z.object({
  status: z.enum(['completed', 'cancelled']),
});

// ---------------------------------------------------------- locations -----

export const locationCreateSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  category: z.enum([
    'security_office',
    'medical',
    'safe_zone',
    'emergency_exit',
    'building',
    'emergency_point',
  ]),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  lat: z.number({ invalid_type_error: 'Latitude is required' }).min(-90).max(90),
  lng: z.number({ invalid_type_error: 'Longitude is required' }).min(-180).max(180),
  phone: phone.optional().or(z.literal('')),
  active: z.boolean().optional().default(true),
});

// --------------------------------------------------------------- admin ----

export const roleSchema = z.enum(['student', 'security', 'medical', 'admin']);

export const staffCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  password,
  role: z.enum(['security', 'medical', 'admin']),
  phone: phone.optional().or(z.literal('')),
  department: z.string().trim().max(80).optional().or(z.literal('')),
});

export const adminUserUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: roleSchema.optional(),
  isActive: z.boolean().optional(),
  phone: phone.optional().or(z.literal('')),
  department: z.string().trim().max(80).optional().or(z.literal('')),
});

// ------------------------------------------------------------- queries ----

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  sort: z.string().trim().max(40).optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type EmergencyCreateInput = z.infer<typeof emergencyCreateSchema>;
export type MedicalCreateInput = z.infer<typeof medicalCreateSchema>;
export type StatusUpdateInput = z.infer<typeof statusUpdateSchema>;
export type IncidentCreateInput = z.infer<typeof incidentCreateSchema>;
export type IncidentUpdateInput = z.infer<typeof incidentUpdateSchema>;
export type AlertCreateInput = z.infer<typeof alertCreateSchema>;
export type ItemCreateInput = z.infer<typeof itemCreateSchema>;
export type ClaimCreateInput = z.infer<typeof claimCreateSchema>;
export type ClaimReviewInput = z.infer<typeof claimReviewSchema>;
export type ContactCreateInput = z.infer<typeof contactCreateSchema>;
export type TimerCreateInput = z.infer<typeof timerCreateSchema>;
export type LocationCreateInput = z.infer<typeof locationCreateSchema>;
export type StaffCreateInput = z.infer<typeof staffCreateSchema>;
export type AdminUserUpdateInput = z.infer<typeof adminUserUpdateSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
