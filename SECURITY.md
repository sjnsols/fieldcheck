# Security policy

FieldCheck runs entirely in the browser. It has no server, no account and no network calls, and its Content-Security-Policy blocks any connection to another site. Data lives in the browser's own storage on the device.

## Reporting a problem

Please report security issues privately through GitHub's **Report a vulnerability** button on the Security tab of this repository, or by email to info@sjnsols.com. Please don't open a public issue for a security problem. We aim to reply within 5 business days.

## What we check on every change

- ESLint, Prettier and html-validate (with accessibility rules)
- Browser tests on Linux, macOS and Windows, including a test that a crafted backup file cannot inject markup
- CodeQL security analysis
- `npm audit` on the development tools; Dependabot keeps them and the CI actions up to date
