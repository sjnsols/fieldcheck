# Changelog

## 1.1.1 (2026-12-10)

- The demo site's page counter (Cloudflare Web Analytics, no cookies) is allowed by the security policy; the app's own data still never leaves the device.

## 1.1.0 (2026-12-10)

- Security: backup files are validated field by field before import; only real image data is kept for photos, so a crafted file can't inject markup.
- Security: CSV export neutralizes cells a spreadsheet would treat as formulas.
- Security: a Content-Security-Policy blocks any network connection or outside script.
- Accessibility: photo and import buttons work with a keyboard; tabs follow the WAI-ARIA pattern (arrow keys, Home, End); messages are announced to screen readers instead of pop-up dialogs.
- Quality: ESLint, Prettier, html-validate, Playwright tests on Linux, macOS and Windows, CodeQL and Dependabot.
- Backup import keeps everything the app itself writes (generous limits, ISO dates only) and reports what it skipped.
- "Photo required" is written out (translated) instead of shown as an icon.
- The offline cache is renamed so installed copies update.

## 1.0.0 (2026-12-09)

- First release.
