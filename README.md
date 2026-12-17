# Lab 5 HW1 · Telemetry Reels

The feed reuses the Ex 1 scroll-snap player. The three original 60 fps motion samples demonstrate the HUD and filtering. The clips and numerical recoil/sync values are simulated. The public case reference is [PUBG's investigation notice dated 23 September 2026](https://www.pubg.com/ko/news/11155?category=notice). The original handcam footage and raw telemetry are unavailable in this project.

## Local demo

Use Node.js 24 and a MongoDB replica set. Copy `.env.example` to `.env` and set a dedicated database URI and a stable, random `VOTER_SECRET` of at least 32 bytes. Use `COOKIE_SECURE=true` when serving the app over HTTPS.

```powershell
npm ci
npm run seed
npm run build
npm run api
```

Open the address printed by the API. For development, start `npm run dev` while the API is running. The Chrome demo check runs with `npm run test:browser` after the build.

## Code Contract · Part 2, slide 30

| Requirement | Implementation |
| --- | --- |
| Vertical reels and telemetry HUD | Snap feed on desktop and mobile, IntersectionObserver at 75%, guarded playback, CSS marquee, 60 fps samples and labeled recoil/sync values. |
| Derived filters | Filter loaded records by player and stage during render. AbortController cancels obsolete listing requests. |
| One signature per reel and browser identity | Compound unique index on `reelId` and `voterHash`. The server signs a browser cookie and stores the HMAC-derived identity. Clearing cookies or using another browser creates another identity. |
| Atomic endorsement | `PATCH /api/v2/reels/:id/endorse` uses `$inc` and creates the signature in one transaction. Duplicate-key errors return HTTP 409 and roll back the increment. |
| Verification | `npm test` exercises concurrent duplicate and independent voters using real MongoDB. `npm run test:browser` checks playback, pause, filters and the browser vote after reload. |
