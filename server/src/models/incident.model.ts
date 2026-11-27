import { Schema, model } from 'mongoose';

const incidentSchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    anonymous: { type: Boolean, default: false },
    category: {
      type: String,
      enum: [
        'harassment',
        'theft',
        'suspicious_activity',
        'unsafe_area',
        'violence',
        'accident',
        'other',
      ],
      required: true,
      index: true,
    },
    description: { type: String, required: true, maxlength: 2000, trim: true },
    happenedAt: { type: Date, required: true },
    location: { type: String, required: true, maxlength: 200, trim: true },
    images: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'assigned', 'investigating', 'resolved', 'closed'],
      default: 'submitted',
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updates: {
      type: [
        new Schema(
          {
            message: { type: String, required: true, maxlength: 1000 },
            at: { type: Date, default: Date.now },
            by: { type: Schema.Types.ObjectId, ref: 'User', default: null },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true },
);

incidentSchema.index({ createdAt: -1 });

export const IncidentReport = model('IncidentReport', incidentSchema);
