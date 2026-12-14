# Changelog

## 1.2.1 (2026-12-14)

- The demo site has a robots.txt and a sitemap so search engines can find it, and a footer link to SJN Solutions (EN/FR).
- The offline cache is renamed so installed copies update.

## 1.2.0 (2026-12-12)

- Setup can import sites and checklists from a CSV file: one row per item, English or French column names, commas, semicolons or tabs, and UTF-8, Windows-1252 or UTF-16 files (accents intact; on a Mac, save as CSV UTF-8). The import fills the Setup boxes for review; nothing is saved until Save.
- Setup offers a sample CSV in the language on screen (semicolons in French, as French-language Excel expects).
- Stored data and the backup format are unchanged.
- The offline cache is renamed so installed copies update.
- README booking links carry UTM tags.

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
