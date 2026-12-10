# Security policy

FieldCheck runs entirely in the browser. It has no server and no account, and the app itself makes no network calls. Checklists and photos live in the browser's own storage on the device. Its Content-Security-Policy blocks every outside script and connection except Cloudflare Web Analytics, which counts page views on the demo site without cookies and never sees what you enter.

## Reporting a problem

Please report security issues privately through GitHub's **Report a vulnerability** button on the Security tab of this repository, or by email to info@sjnsols.com. Please don't open a public issue for a security problem. We aim to reply within 5 business days.

## What we check on every change

- ESLint, Prettier and html-validate (with accessibility rules)
- Browser tests on Linux, macOS and Windows, including a test that a crafted backup file cannot inject markup
- CodeQL security analysis
- `npm audit` on the development tools; Dependabot keeps them and the CI actions up to date
