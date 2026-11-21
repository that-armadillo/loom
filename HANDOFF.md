# Handoff

## Shipped (branch `feat/first-wallpaper`, not committed yet)
- Vite + React 19 + TS app, Vitest, oxlint.
- Core: seeded PRNG + facet streams (`src/core/random.ts`), simplex noise, Oklab colour, readable seeds, 12 curated palettes, URL state (`?v=1&r=soft&s=<seed>&d=phone`).
- Recipe: Soft gradients (`src/recipes/soft.ts`), with shared grain in `src/core/render.ts`.
- UI: full-size preview, Shuffle (button + Space), Download PNG (1179×2556), Copy link (with fallback), browser Back = previous wallpaper.

## Commands
- `npm run dev`: dev server (preview config uses port 5179)
- `npm test`: Vitest (12 tests)
- `npx tsc -b --noEmit`: typecheck
- `npm run build`: production build

## Open items
- Not checked: the same link on a second real device/browser.
- Not checked: Download on iOS Safari (blob download). Consider the Share-sheet route.
- Not deployed to Vercel yet.

## Next steps
Phase 3: palette picker + locks. See PLAN.md.
