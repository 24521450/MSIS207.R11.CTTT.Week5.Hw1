import mongoose from 'mongoose';
import { createApp } from './app.js';

import { AppealSignature } from './models/appealSignature.js';

const { MONGODB_URI, PORT = '3001' } = process.env;

try {
  if (!MONGODB_URI) throw new Error('Set MONGODB_URI in .env.');
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  const topology = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!topology.setName && topology.msg !== 'isdbgrid') throw new Error('MongoDB transactions require a replica set or sharded cluster.');
  await AppealSignature.init();
  const server = createApp({ voterSecret: process.env.VOTER_SECRET, secureCookie: process.env.COOKIE_SECURE === 'true' }).listen(Number(PORT), process.env.HOST || '127.0.0.1');
  server.on('listening', () => console.log(`Reels app: http://127.0.0.1:${server.address().port}`));
  server.on('error', async (error) => {
    console.error('Unable to listen:', error.code);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
} catch (error) {
  console.error(error.code ?? (error.name === 'Error' ? error.message : error.name));
  await mongoose.disconnect();
  process.exitCode = 1;
}
