import { Schema } from 'mongoose';

export const ChainSnapshotSchema = new Schema({
  userId: { type: String, required: true, index: true },
  symbol: { type: String, required: true },
  expiry: { type: String, required: true },
  expiries: { type: [String], required: true },
  spot: { type: Number, required: true, min: 0 },
  lotSize: { type: Number, required: true, min: 1 },
  snapshotTime: { type: Date, required: true },
  rows: { type: [Schema.Types.Mixed], required: true },
}, { timestamps: true });
