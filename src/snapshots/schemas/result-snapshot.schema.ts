import { Schema } from 'mongoose';

export const ResultSnapshotSchema = new Schema({
  userId: { type: String, required: true, index: true },
  chainId: { type: String, required: true },
  input: { type: Schema.Types.Mixed, required: true },
  result: { type: Schema.Types.Mixed, required: true },
}, { timestamps: true });
