import { Schema, model } from 'mongoose';

const itemSchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['lost', 'found'], required: true, index: true },
    name: { type: String, required: true, maxlength: 120, trim: true },
    category: { type: String, required: true, maxlength: 40, index: true },
    description: { type: String, required: true, maxlength: 2000, trim: true },
    color: { type: String, maxlength: 40, trim: true },
    brand: { type: String, maxlength: 60, trim: true },
    location: { type: String, required: true, maxlength: 200, trim: true },
    currentLocation: { type: String, maxlength: 200, trim: true },
    occurredAt: { type: Date, required: true },
    images: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['available', 'claim_requested', 'under_verification', 'returned', 'closed'],
      default: 'available',
      index: true,
    },
    contactPreference: { type: String, maxlength: 200, trim: true },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);

itemSchema.index({ createdAt: -1 });
itemSchema.index({ name: 'text', description: 'text', brand: 'text' });

export const LostFoundItem = model('LostFoundItem', itemSchema);
