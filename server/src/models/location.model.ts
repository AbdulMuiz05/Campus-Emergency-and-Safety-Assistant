import { Schema, model } from 'mongoose';

const locationSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 120, trim: true },
    category: {
      type: String,
      enum: ['security_office', 'medical', 'safe_zone', 'emergency_exit', 'building', 'emergency_point'],
      required: true,
      index: true,
    },
    description: { type: String, maxlength: 500, trim: true },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    phone: { type: String, maxlength: 20, trim: true },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const CampusLocation = model('CampusLocation', locationSchema);
