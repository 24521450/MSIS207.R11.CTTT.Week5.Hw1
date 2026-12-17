import mongoose from 'mongoose';
import { Reel } from './models/reel.js';

const records = [
  { _id: '650000000000000000000001', title: 'Mẫu HUD · Himass', videoUrl: '/clips/spectrum.mp4',
    playerTags: ['Himass'], stage: 'Vòng bảng', telemetry: { fps: 60, verticalRecoilDeg: 1.25, syncOffsetMs: 12 } },
  { _id: '650000000000000000000002', title: 'Mẫu HUD · TanVuu', videoUrl: '/clips/pulse.mp4',
    playerTags: ['TanVuu'], stage: 'Vòng bảng', telemetry: { fps: 60, verticalRecoilDeg: 1.58, syncOffsetMs: -8 } },
  { _id: '650000000000000000000003', title: 'Mẫu đối chiếu', videoUrl: '/clips/waves.mp4',
    playerTags: ['Himass', 'TanVuu'], stage: 'Rà soát', telemetry: { fps: 60, verticalRecoilDeg: 1.03, syncOffsetMs: 16 } },
];

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  await Reel.bulkWrite(records.map(({ _id, ...fields }) => ({
    updateOne: { filter: { _id }, update: { $set: fields, $setOnInsert: { endorsements: 0 } }, upsert: true },
  })));
  console.log('Loaded three simulated reels.');
} finally {
  await mongoose.disconnect();
}
