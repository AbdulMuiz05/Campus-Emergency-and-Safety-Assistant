import { Schema, model } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['student', 'security', 'medical', 'admin'],
      default: 'student',
      index: true,
    },
    studentId: { type: String, trim: true },
    department: { type: String, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, maxlength: 20 },
    avatarUrl: { type: String, trim: true },
    language: { type: String, enum: ['en', 'ur'], default: 'en' },
    privacy: {
      shareLocationByDefault: { type: Boolean, default: true },
      allowAnonymousReports: { type: Boolean, default: true },
    },
    accessibility: {
      textScale: { type: Number, default: 1, min: 0.85, max: 1.5 },
      highContrast: { type: Boolean, default: false },
      reducedMotion: { type: Boolean, default: false },
    },
    isActive: { type: Boolean, default: true, index: true },
    pushToken: { type: String, default: null },
    lastLoginAt: { type: Date, default: null },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
  },
  { timestamps: true },
);

userSchema.index({ name: 'text', email: 'text' });

export const User = model('User', userSchema);
