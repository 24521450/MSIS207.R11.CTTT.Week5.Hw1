import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../backend/app.js';
import { Reel } from '../backend/models/reel.js';
import { AppealSignature } from '../backend/models/appealSignature.js';

test('signed browser votes are unique and counted atomically', { timeout: 45000 }, async (context) => {
  assert.ok(process.env.MONGODB_URI, 'Set MONGODB_URI to a MongoDB replica set.');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'hw1_test_' + randomUUID(), serverSelectionTimeoutMS: 3000 });
  let server;
  context.after(async () => {
    try {
      if (server?.listening) await new Promise((resolve) => server.close(resolve));
      await mongoose.connection.dropDatabase();
    } finally { await mongoose.disconnect(); }
  });

  await AppealSignature.init();
  const reel = await Reel.create({
    title: 'Test', videoUrl: '/clips/spectrum.mp4', playerTags: ['Himass'], stage: 'Vòng bảng',
    telemetry: { fps: 60, verticalRecoilDeg: 1.2, syncOffsetMs: 12 },
  });
  server = createApp({ voterSecret: randomUUID() }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/v2/reels';
  const cookie = async () => (await fetch(url)).headers.get('set-cookie').split(';')[0];
  const vote = (id, signed) => fetch(url + '/' + id + '/endorse', {
    method: 'PATCH', headers: signed ? { cookie: signed } : {},
  });
  const first = await cookie();
  assert.equal((await vote(reel.id)).status, 400);
  assert.equal((await vote('bad-id', first)).status, 400);
  assert.equal((await vote(new mongoose.Types.ObjectId(), first)).status, 404);
  const duplicates = await Promise.all(Array.from({ length: 8 }, () => vote(reel.id, first)));
  assert.deepEqual(duplicates.map(({ status }) => status).sort(), [200, 409, 409, 409, 409, 409, 409, 409]);
  const distinct = await Promise.all(Array.from({ length: 12 }, () => cookie()));
  const results = await Promise.all(distinct.map((signed) => vote(reel.id, signed)));
  assert(results.every(({ status }) => status === 200));
  assert.equal(await AppealSignature.countDocuments({ reelId: reel._id }), 13);
  const [updated] = await (await fetch(url, { headers: { cookie: first } })).json();
  assert.equal(updated.endorsements, 13);
  assert.equal(updated.endorsed, true);
});
