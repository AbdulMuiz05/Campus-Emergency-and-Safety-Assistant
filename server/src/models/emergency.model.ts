import { Schema, model } from 'mongoose';
import { geoPointSchema, messageSchema, timelineSchema } from './common';

const emergencySchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'medical',
        'security_threat',
        'harassment',
        'fire',
        'accident',
        'suspicious_activity',
        'other',
      ],
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'high',
    },
    description: { type: String, maxlength: 1000, trim: true },
    location: { type: geoPointSchema, required: true },
    status: {
      type: String,
      enum: ['submitted', 'received', 'assigned', 'en_route', 'arrived', 'resolved', 'cancelled'],
      default: 'submitted',
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    timeline: { type: [timelineSchema], default: [] },
    messages: { type: [messageSchema], default: [] },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

emergencySchema.index({ createdAt: -1 });

export const EmergencyRequest = model('EmergencyRequest', emergencySchema);
