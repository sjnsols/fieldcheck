# FieldCheck

Offline checklists for field crews: cleaning, facility, property and maintenance teams. Crews tick items and take photos on their phone, even without signal. Managers see what was done, where and by whom, and export it to CSV.

[Français plus bas](#fieldcheck-fr)

- **Works offline.** Install it to the home screen. Everything is stored on the device.
- **Photos where they matter.** Mark an item with `*` and it can't be submitted as done without a photo. Photos are resized so months of checklists fit on a phone.
- **Manager view.** Filter by site and date, see completion rates, export CSV, and back up or move data with a JSON file.
- **Bilingual.** English and French.
- **No server, no account.** Your checklists and photos never leave the device. (The demo site counts page views with Cloudflare Web Analytics, without cookies.)

## Use it

Publish the `public/` folder on any static host (GitHub Pages, Cloudflare Pages, Netlify). The service worker needs `https://` or `localhost`. In **Setup**, list your sites and write your checklists: a name on the first line, one item per line, a blank line between checklists.

## Develop

No build step and no runtime dependencies. On Linux, macOS or Windows with Node.js 26+ and Python 3:

```sh
npm ci && npx playwright install chromium
npm run check
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Limits, by design

Data lives on one device. To combine several crews' phones, each crew exports a backup and the manager imports them. Syncing to a shared database, plugging into scheduling or invoicing, or offering client-facing reports needs a server. That's custom work.

## Need it adapted to your operation?

SJN Solutions builds and connects this kind of system for operations teams: shared data across crews, links to invoicing and scheduling, and reports for your clients. [Book a free 30-minute call](https://calendly.com/sjnsols/30-minute-intro-call) · [sjnsols.com](https://sjnsols.com)

MIT license. Contributions welcome.

---

<a id="fieldcheck-fr"></a>

## FieldCheck (FR)

Des listes de contrôle hors ligne pour les équipes terrain : entretien, gestion d'immeubles, propriétés et maintenance. Les équipes cochent les éléments et prennent des photos sur leur téléphone, même sans réseau. Les gestionnaires voient ce qui a été fait, où et par qui, et l'exportent en CSV.

- **Fonctionne hors ligne.** Installez-la sur l'écran d'accueil. Tout reste sur l'appareil.
- **Des photos là où ça compte.** Un élément marqué d'un `*` ne peut pas être coché sans photo.
- **Vue gestion.** Filtres par site et par date, taux de complétion, export CSV, sauvegarde JSON.
- **Bilingue.** Français et anglais.
- **Aucun serveur, aucun compte.** Vos listes et vos photos ne quittent jamais l'appareil. (Le site de démonstration compte les pages vues avec Cloudflare Web Analytics, sans témoins.)

Besoin d'une version adaptée à vos opérations (données partagées entre équipes, liens avec la facturation et les horaires, rapports pour vos clients)? [Réservez un appel gratuit de 30 minutes](https://calendly.com/sjnsols/30-minute-intro-call) avec Solutions SJN.
