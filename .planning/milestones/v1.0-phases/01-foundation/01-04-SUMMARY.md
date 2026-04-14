---
plan: 01-04
status: complete
tasks_completed: 3/3
commits:
  - baf90f7 feat(01-04): Serwist PWA shell, manifest, placeholder icons, install prompt, app layout
---

# Plan 01-04 Summary: PWA Shell

## Serwist Path Used
**@serwist/turbopack** (not the webpack fallback). `withSerwist` imported from `@serwist/turbopack` in `next.config.ts`. `createSerwistRoute` serves compiled SW via `app/serwist/[path]/route.ts`.

Actual versions installed: `serwist@9.0.9`, `@serwist/next@9.0.9`, `@serwist/turbopack@9.5.7`

API differences from plan (9.0.9 vs 9.5.7 docs):
- `installSerwist()` does not exist — used `new Serwist({}).addEventListeners()` instead
- `serwist/next/browser` subpath does not exist — used `@serwist/next/worker`
- `createSerwistRoute` takes `{ swSrc }` not `{ swSrc, swDest }`
- `__SW_MANIFEST` manually typed on `self` (not in lib types)

## Icon Generation
Used `canvas` npm package to generate placeholder 192×512×512-maskable PNGs with Glowify brand colors (warm cream bg, terracotta circle, white "G"). **Replace before launch.**

## SW Testing Note
Service worker does NOT activate in `next dev --turbopack`. Use `npm run build && npm start` to validate SW registration via DevTools Application panel.

## Self-Check: PASSED
- [x] `serwist` in package.json dependencies
- [x] `next.config.ts` uses `withSerwist` from `@serwist/turbopack`
- [x] `app/sw.ts` contains `self.__SW_MANIFEST`, `skipWaiting: true`, `clientsClaim: true`
- [x] `public/manifest.json` — `standalone`, `#C16B47`, `#FAF8F5`, 3 icons
- [x] All 3 icon files exist at `public/icons/`
- [x] `app/(app)/layout.tsx` renders `<AppShellClient>` with `<InstallPrompt>`
- [x] `navigator.storage.persist()` called in `AppShellClient`
- [x] No reference to `next-pwa` anywhere
- [x] `npx tsc --noEmit` exits 0
