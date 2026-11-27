import { Schema, model } from 'mongoose';

const timerSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    durationMinutes: { type: Number, required: true, min: 1, max: 1440 },
    startedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['active', 'completed', 'expired', 'cancelled'],
      default: 'active',
      index: true,
    },
    shareLocation: { type: Boolean, default: true },
    destination: { type: String, maxlength: 200, trim: true },
    trustedContact: { type: Schema.Types.ObjectId, ref: 'TrustedContact', default: null },
    location: {
      lat: { type: Number },
      lng: { type: Number },
      label: { type: String, maxlength: 200 },
    },
    expiredHandled: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const SafetyTimer = model('SafetyTimer', timerSchema);
