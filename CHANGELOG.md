# Changelog

## 1.9.1 (2026-12-23)

- Fixed: opening FieldCheck in the seconds when a new version was being published could show it with empty menus and buttons that did nothing. The page now waits and refreshes itself.
- Fixed: a phone could, in the same seconds, save a mix of two versions for offline use. It now saves a version only when it has all of it, and otherwise keeps the one it had.
- Stored data and the backup format are unchanged.

## 1.9.0 (2026-12-23)

- Manager: each checklist has a "Print or save as PDF" link. It opens the browser's print dialog with a one-checklist report: site, name, start and finish times, how much was done, every item with its problem or note, photos, and the signature or initials.
- The report is always dark text on white, in the language on screen, with page numbers where the browser supports them. The proposed file name gives the site, the checklist and the date.
- Printing the example from the empty page adds a line that says it is one.
- Stored data and the backup format are unchanged. The offline cache is renamed so installed copies update.

## 1.8.0 (2026-12-23)

- Crew: a box at the end of each checklist to sign with a finger, pen or mouse. Initials can be typed instead, so it also works from a keyboard.
- Signing is optional. Put `*` in front of a checklist's name in Setup (or in the spreadsheet) to require it. A checklist whose name already started with `*` now asks for a signature.
- Manager: the signature or initials show with each checklist. The CSV has two more columns at the end, `signed` and `initials`; backups keep the signature, still in format version 1.
- Checklists saved by earlier versions open as before. An older version that imports a new backup ignores the signatures, so update every phone.
- Fixed: importing a second spreadsheet while the first was still being read could show the first one's result.
- The offline cache is renamed so installed copies update.

## 1.7.0 (2026-12-23)

- Crew: every item has a Note and a Problem button. A problem needs a few words or a photo before the checklist can be submitted.
- Manager: problems from every checklist shown come first, newest at the top, with their note, photo, site and name. In each checklist, the items with a problem come first too.
- The CSV has two more columns at the end, `problem` and `item note`; the columns before them keep their place. Backups keep both, still in format version 1.
- Checklists saved by earlier versions open as before. An older version that imports a new backup ignores the problems and notes, so update every phone.
- The offline cache is renamed so installed copies update.

## 1.6.2 (2026-12-23)

- Fixed: in an Excel file, a number that QuickBooks Online saves as a formula could be read as empty or 0. It is now read as the number.
- Stored data and the backup format are unchanged. The offline cache is renamed so installed copies update.

## 1.6.1 (2026-12-23)

- Fixed: after a release, people who already use FieldCheck kept seeing the previous version until their next visit. The page now refreshes itself when nothing has been touched, and otherwise offers a Refresh button, so a checklist in progress is never lost.
- A link can open FieldCheck in a language (`?lang=fr`), so visitors coming from the French side of sjnsols.com land in French.

## 1.3.0 (2026-12-22)

- A first visit explains the app: what it does, a working example (tick an item on the phone, the manager's record follows) and the three steps. People who already use it don't see it; "How it works" in the footer brings it back.
- Set up a whole crew with one link: Setup copies a link that carries the sites and checklists after the "#", so they never reach a server. The phone that opens it asks before replacing anything. The link can also be pasted in Setup, for the iPhone home-screen app, which keeps its own data.
- Setup shows what the crew will see while you type, and the expected spreadsheet columns.
- Excel files (.xlsx) import directly, as well as CSV.
- Crew: a progress bar while filling a checklist, and a button to see the saved record.
- Manager: an example when there is nothing yet, labelled as an example and never stored, and a line on how to bring in another phone's checklists.
- New look, matching sjnsols.com, with larger rows to tap. Messages appear at the bottom of the screen.
- Fixed: an update could store old styles from the browser's own cache; very long names no longer overflow on phones.
- Stored data and the backup format are unchanged. The offline cache is renamed so installed copies update.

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
