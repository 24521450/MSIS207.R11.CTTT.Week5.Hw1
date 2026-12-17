import mongoose from 'mongoose';

const reelSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  videoUrl: { type: String, required: true },
  playerTags: [{ type: String, enum: ['Himass', 'TanVuu'] }],
  stage: { type: String, required: true },
  telemetry: {
    fps: { type: Number, required: true, min: 1 },
    verticalRecoilDeg: { type: Number, required: true, min: 0 },
    syncOffsetMs: { type: Number, required: true },
  },
  endorsements: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
}, { timestamps: true, versionKey: false });

export const Reel = mongoose.model('Reel', reelSchema);
