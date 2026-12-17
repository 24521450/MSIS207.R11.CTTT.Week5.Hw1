import express from 'express';
import { fileURLToPath } from 'node:url';
import { createReelsRouter } from './routes/reels.js';

import { voterIdentity } from './voter.js';

export function createApp({ voterSecret, secureCookie = false }) {
  const app = express();
  app.use('/api/v2/reels', createReelsRouter(voterIdentity(voterSecret, secureCookie)));
  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'Không tìm thấy API.' });
  });
  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));

  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error);
    console.error(`${request.method} ${request.path} failed (${error.name}).`);
    response.status(500).json({ error: 'Không thể xử lý yêu cầu.' });
  });
  return app;
}
