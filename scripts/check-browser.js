import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { chromium } from 'playwright';
import { createApp } from '../backend/app.js';
import { AppealSignature } from '../backend/models/appealSignature.js';

assert.ok(process.env.MONGODB_URI, 'Set MONGODB_URI to a replica set.');
const dbName = 'hw1_browser_' + randomUUID();
const uri = new URL(process.env.MONGODB_URI);
uri.pathname = '/' + dbName;

let browser, server;
try {
  await mongoose.connect(String(uri), { serverSelectionTimeoutMS: 3000 });
  await AppealSignature.init();
  execFileSync(process.execPath, ['backend/seed.js'], { env: { ...process.env, MONGODB_URI: String(uri) } });
  server = createApp({ voterSecret: randomUUID() }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1200, height: 840 }, reducedMotion: 'reduce' });
  await page.goto(url);
  await page.getByRole('article', { name: 'Mẫu HUD · Himass' }).waitFor();
  await page.waitForFunction(() => !document.querySelector('video').paused);
  const feed = page.getByRole('region', { name: 'Danh sách video' });
  await feed.focus();
  await feed.press('ArrowDown');
  await page.waitForFunction(() => [...document.querySelectorAll('video')].every((video, index) => video.paused === (index !== 1)));
  await page.getByRole('button', { name: 'TanVuu', exact: true }).click();
  await page.getByLabel('Giai đoạn').selectOption('Rà soát');
  assert.equal(await page.getByRole('article').count(), 1);
  await page.getByRole('article', { name: 'Mẫu đối chiếu' }).waitFor();
  await page.getByRole('button', { name: /Ủng hộ/ }).click();
  await page.getByRole('button', { name: /Đã ký/ }).waitFor();
  await page.reload();
  await page.getByRole('button', { name: 'TanVuu', exact: true }).click();
  await page.getByLabel('Giai đoạn').selectOption('Rà soát');
  assert.equal(await page.getByRole('button', { name: /Đã ký/ }).isDisabled(), true);
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0.15);
  if (process.env.HW_SCREENSHOT) await page.screenshot({ path: process.env.HW_SCREENSHOT });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  console.log('Chrome: autoplay, pause, combined filters, persisted browser vote, 390px layout.');
} finally {
  await browser?.close();
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  try { if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase(); }
  finally { await mongoose.disconnect(); }
}
