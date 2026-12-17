import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  reelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reel', required: true },
  voterHash: { type: String, required: true },
}, { timestamps: true, versionKey: false });

schema.index({ reelId: 1, voterHash: 1 }, { unique: true });
export const AppealSignature = mongoose.model('AppealSignature', schema);
