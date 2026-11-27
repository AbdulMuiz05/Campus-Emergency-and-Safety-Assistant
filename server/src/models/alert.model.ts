import { Schema, model } from 'mongoose';

const alertSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 120, trim: true },
    description: { type: String, required: true, maxlength: 2000, trim: true },
    category: {
      type: String,
      enum: ['emergency', 'security', 'weather', 'campus_closure', 'general'],
      required: true,
      index: true,
    },
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
    location: { type: String, maxlength: 200, trim: true },
    active: { type: Boolean, default: true, index: true },
    publishedAt: { type: Date, default: Date.now, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    readBy: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
  },
  { timestamps: true },
);

export const SafetyAlert = model('SafetyAlert', alertSchema);
