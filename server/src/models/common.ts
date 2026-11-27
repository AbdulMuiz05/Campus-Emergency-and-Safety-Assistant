import { Schema } from 'mongoose';

export const timelineSchema = new Schema(
  {
    status: { type: String, required: true },
    note: { type: String, maxlength: 500 },
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false },
);

export const messageSchema = new Schema(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, maxlength: 1000, trim: true },
    at: { type: Date, default: Date.now },
  },
  { _id: true },
);

export const geoPointSchema = new Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    label: { type: String, maxlength: 200, trim: true },
  },
  { _id: false },
);
