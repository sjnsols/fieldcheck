# Contributing

Thanks for helping. FieldCheck is deliberately small: plain HTML, CSS and JavaScript, no framework, no build step and no runtime dependencies, so anyone can host it by copying the `public/` folder.

## Layout

- `public/`: the app itself (the only folder that gets published)
- `tests/`: Playwright browser tests
- config files for ESLint, Prettier, html-validate and Playwright at the root

## Set up

You need Node.js 26 or later and Python 3 (only to serve the files during tests). Works on Linux, macOS and Windows.

```sh
npm ci
npx playwright install chromium
npm run check   # lint + tests
```

To try the app, run `npm run serve` and open http://localhost:8080.

## Rules

- Keep it dependency-free at runtime and offline-first. The app makes no network calls and loads no outside code; the only outside script the CSP allows is Cloudflare Web Analytics on the demo site (page counts, no cookies).
- Every string the user sees exists in English and French.
- Build DOM with `textContent` and elements, never with HTML strings from data.
- Bump `CACHE` in `public/sw.js` on every release, and never break the backup format (`version: 1`) without a migration.
- `npm run check` must pass before a pull request.
