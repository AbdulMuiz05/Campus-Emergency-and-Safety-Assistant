import { Schema, model } from 'mongoose';

const claimSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: 'LostFoundItem', required: true, index: true },
    claimant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, required: true, maxlength: 1000, trim: true },
    answer: { type: String, maxlength: 300, trim: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewNote: { type: String, maxlength: 500, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

claimSchema.index({ createdAt: -1 });

export const ClaimRequest = model('ClaimRequest', claimSchema);
