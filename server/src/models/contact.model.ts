import { Schema, model } from 'mongoose';

const contactSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, maxlength: 80, trim: true },
    relation: { type: String, required: true, maxlength: 60, trim: true },
    phone: { type: String, required: true, maxlength: 20, trim: true },
    email: { type: String, lowercase: true, trim: true },
    priority: { type: Number, default: 1, min: 1, max: 9 },
    notifyOnSOS: { type: Boolean, default: true },
    notifyOnTimer: { type: Boolean, default: true },
  },
  { timestamps: true },
);

contactSchema.index({ owner: 1, priority: 1 });

export const TrustedContact = model('TrustedContact', contactSchema);
