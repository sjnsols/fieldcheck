# Working in this repo

FieldCheck is a public, MIT-licensed app by SJN Solutions. Its code is part of the company's image: keep it clean, secure and well tested. Pushing to `main` publishes https://fieldcheck.sjnsols.com (Cloudflare Pages, output directory `public`), so work on a branch and open a pull request.

- Read CONTRIBUTING.md and follow it.
- `npm run check` (ESLint, Prettier, html-validate with a11y rules, Playwright tests) must pass, and the CI checks on Linux, macOS and Windows plus CodeQL must be green before merging.
- Dev dependencies are pinned to exact versions; use the latest stable release when adding or updating one. Dependabot opens weekly updates.
- Every new behavior gets a test. Every fix of a bug gets a test that would have caught it.
- **Clear before pretty** (Serge, 2026-12-22: be ambitious, bold, clear and easy to use). Someone who has never seen the app must be able to use it without help, and a crew member must be able to fill a checklist standing up, with one hand. Load `anthropic-skills:frontend-design` and `21st_MCP:21st` before changing a screen. Same colours, type and drawing style as sjnsols.com (`public/styles.css`). Look at 1280 and 390 px, English and French, light and dark, before the pull request.
- `public/xlsx.js` and `public/xml.js` are copies from sjnsols/open-tools (`site/revenue-leak-finder/`): fix a bug in both. Every file the app loads belongs in `FILES` in `public/sw.js`.
- On every release, change the version number everywhere CONTRIBUTING.md lists it and add a CHANGELOG entry.
