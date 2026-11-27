import { Schema, model } from 'mongoose';
import { geoPointSchema, messageSchema, timelineSchema } from './common';

const medicalSchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['sos', 'ambulance', 'assistance'], required: true, index: true },
    description: { type: String, maxlength: 1000, trim: true },
    notes: { type: String, maxlength: 1000, trim: true },
    destination: { type: String, maxlength: 200, trim: true },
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

medicalSchema.index({ createdAt: -1 });

export const MedicalRequest = model('MedicalRequest', medicalSchema);
