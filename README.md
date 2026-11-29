# productivity

A personal PWA that game-ifies day-to-day productivity with EXP, daily targets and streaks.

- [SPEC.md](SPEC.md): app spec (rules, screens, look and feel, palette, animations)
- [IDEAS.md](IDEAS.md): ideas for later and their open questions
- [assets/icons](assets/icons): the icon set

## Run it

```bash
npm install
npm run dev        # local dev server
npm run build      # production build into dist/
npm test           # unit tests for the EXP rules
npm run e2e        # Playwright walkthrough at iPhone size (needs a build first)
```

## Put it on your iPhone

The app deploys to GitHub Pages automatically on every push to `main` (`.github/workflows/deploy.yml`, same setup as finance-app). It runs the tests, builds, and publishes `dist/`.

1. One-time: repo **Settings > Pages**, set **Source** to **GitHub Actions**.
2. Open https://kylliantiegs22-png.github.io/productivity/ in Safari.
3. Share > **Add to Home Screen**. It works offline after the first visit.

Data stays on the phone. Use Settings > Export now and then to save a backup file (to Files or iCloud Drive); Settings > Import restores it.

## Code map

- `src/logic.ts`: data model and rules (targets, streak, weekly total, backup validation)
- `src/store.ts`: saves to the phone's local storage
- `src/screens/`: Today, Plan, Week, Tasks, Settings, Day Complete
- `e2e/walkthrough.mjs`: full-flow test with palette, corner, contrast, tap-target and overflow checks
