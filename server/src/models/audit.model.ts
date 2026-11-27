import { Schema, model } from 'mongoose';

const auditSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, required: true, maxlength: 80, index: true },
    entityType: { type: String, required: true, maxlength: 60, index: true },
    entityId: { type: String, default: null },
    meta: { type: Schema.Types.Mixed, default: {} },
    ip: { type: String, maxlength: 60 },
  },
  { timestamps: true },
);

auditSchema.index({ createdAt: -1 });

export const AuditLog = model('AuditLog', auditSchema);
