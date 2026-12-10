# Working in this repo

FieldCheck is a public, MIT-licensed app by SJN Solutions. Its code is part of the company's image: keep it clean, secure and well tested. Pushing to `main` publishes https://fieldcheck.sjnsols.com (Cloudflare Pages, output directory `public`), so work on a branch and open a pull request.

- Read CONTRIBUTING.md and follow it.
- `npm run check` (ESLint, Prettier, html-validate with a11y rules, Playwright tests) must pass, and the CI checks on Linux, macOS and Windows plus CodeQL must be green before merging.
- Dev dependencies are pinned to exact versions; use the latest stable release when adding or updating one. Dependabot opens weekly updates.
- Every new behavior gets a test. Every fix of a bug gets a test that would have caught it.
- Bump `CACHE` in `public/sw.js` and add a CHANGELOG entry on every release.
