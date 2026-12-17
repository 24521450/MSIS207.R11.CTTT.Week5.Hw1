import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

const cookieName = 'reel_voter';
const cookieAge = 180 * 24 * 60 * 60 * 1000;

export function voterIdentity(secret, secure) {
  if (typeof secret !== 'string' || Buffer.byteLength(secret) < 32) {
    throw new Error('Set VOTER_SECRET to at least 32 bytes.');
  }
  const digest = (purpose, id) => createHmac('sha256', secret).update(purpose + ':' + id).digest('hex');

  function read(request) {
    const cookie = request.get('cookie')?.split(';')
      .map((value) => value.trim())
      .find((value) => value.startsWith(cookieName + '='));
    const match = cookie?.slice(cookieName.length + 1).match(/^([a-f0-9-]{36})\.([a-f0-9]{64})$/);
    if (!match) return null;
    const [, id, signature] = match;
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(digest('cookie', id)))) return null;
    return digest('vote', id);
  }

  function issue(request, response) {
    const existing = read(request);
    if (existing) return existing;
    const id = randomUUID();
    response.cookie(cookieName, id + '.' + digest('cookie', id), {
      httpOnly: true, secure, sameSite: 'strict', maxAge: cookieAge, path: '/api/v2/reels',
    });
    return digest('vote', id);
  }

  return { read, issue };
}
