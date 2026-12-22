# FieldCheck

Offline checklists for field crews: cleaning, facility, property and maintenance teams. Crews tick items and take photos on their phone, even without signal. Managers see what was done, where and by whom, and export it to CSV.

[Français plus bas](#fieldcheck-fr)

- **Works offline.** Install it to the home screen. Everything is stored on the device.
- **Photos where they matter.** Mark an item with `*` and it can't be submitted as done without a photo. Photos are resized so months of checklists fit on a phone.
- **Problems come first.** One tap on **Problem** flags an item, with a few words or a photo. The manager sees every flagged item at the top, before the checklists.
- **Signed at the end.** The crew member signs with a finger or types initials. Put `*` in front of a checklist's name to require it. It is a record of who finished the checklist, not a certified electronic signature.
- **Import from a spreadsheet.** Load sites and checklists from an Excel (.xlsx) or CSV file, in English or French.
- **Set up a crew with one link.** Setup copies a link that carries your sites and checklists. Opening it on a phone offers them; nothing changes without a yes.
- **Manager view.** Filter by site and date, see completion rates, export CSV, and back up or move data with a JSON file.
- **A report to print or send.** Each finished checklist prints or saves as a PDF from the browser's own print dialog, photos included, with nothing to install.
- **Bilingual.** English and French.
- **No server, no account.** Your checklists and photos never leave the device. (The demo site counts page views with Cloudflare Web Analytics, without cookies.)

## Use it

Publish the `public/` folder on any static host (GitHub Pages, Cloudflare Pages, Netlify). The service worker needs `https://` or `localhost`. In **Setup**, list your sites and write your checklists: a name on the first line, one item per line, a blank line between checklists.

### Import from a spreadsheet

If your checklists already live in a spreadsheet, use **Import an Excel or CSV file** in Setup. **Download a sample CSV** gives the layout:

- One row per checklist item, with the columns `site`, `checklist`, `item` and `photo` (French headers work too: `site`, `liste`, `élément`, `photo`). Column order doesn't matter and extra columns are ignored.
- A row with only a site adds a site. A blank checklist cell continues the checklist above, as with merged cells.
- `photo` accepts yes, oui, x or 1. An item starting with `*` also requires a photo, and a checklist name starting with `*` requires a signature.
- Commas, semicolons (French-language Excel) and tabs all work, and accents survive Excel's CSV UTF-8 and Unicode text formats and plain CSV saved on Windows. On a Mac, save as CSV UTF-8.
- The import only fills the Setup boxes. Check them, then Save. Files are limited to 1 MB and 5,000 rows. In a workbook, the first sheet with these columns is used. Older .xls files and files with a password must be saved as .xlsx first.

### Set up the crew's phones

**Copy the setup link** in Setup puts your saved sites and checklists in the part of the address after `#`, which browsers never send to a server. Anyone who has the link can read them, so don't put anything private in a checklist name. The iPhone home-screen app keeps its own data, separate from Safari: add it first, then paste the link in its Setup. A setup too long for a link (over 6,000 characters) has to be imported from a file on each phone.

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

SJN Solutions builds and connects this kind of system for operations teams: shared data across crews, links to invoicing and scheduling, and reports for your clients. [Book a free 30-minute call](https://calendly.com/sjnsols/30-minute-intro-call?utm_source=github&utm_medium=readme&utm_campaign=fieldcheck) · [sjnsols.com](https://sjnsols.com/?utm_source=github&utm_medium=readme&utm_campaign=fieldcheck)

MIT license. Contributions welcome.

---

<a id="fieldcheck-fr"></a>

## FieldCheck (FR)

Des listes de contrôle hors ligne pour les équipes terrain : entretien, gestion d'immeubles, propriétés et maintenance. Les équipes cochent les éléments et prennent des photos sur leur téléphone, même sans réseau. Les gestionnaires voient ce qui a été fait, où et par qui, et l'exportent en CSV.

- **Fonctionne hors ligne.** Installez-la sur l'écran d'accueil. Tout reste sur l'appareil.
- **Des photos là où ça compte.** Un élément marqué d'un `*` ne peut pas être coché sans photo.
- **Les problèmes d'abord.** Un toucher sur **Problème** signale un élément, avec quelques mots ou une photo. La gestion voit tous les éléments signalés en haut, avant les listes.
- **Signée à la fin.** L'employé signe avec le doigt ou tape ses initiales. Mettez `*` devant le nom d'une liste pour l'exiger. La signature indique qui a terminé la liste; ce n'est pas une signature électronique certifiée.
- **Importation à partir d'un tableur.** Chargez vos sites et vos listes à partir d'un fichier Excel (.xlsx) ou CSV, en français ou en anglais : une ligne par élément, avec les colonnes `site`, `liste`, `élément` et `photo` (oui ou non). Le point-virgule d'Excel en français fonctionne, et les accents sont conservés. Un exemple de fichier CSV se télécharge dans Réglages.
- **Une équipe prête avec un seul lien.** Réglages copie un lien qui contient vos sites et vos listes. L'ouvrir sur un téléphone les propose; rien ne change sans un oui. Le contenu voyage après le `#` de l'adresse, que les navigateurs n'envoient jamais à un serveur; toute personne qui a le lien peut le lire. L'application sur l'écran d'accueil de l'iPhone garde ses propres données : ajoutez-la d'abord, puis collez le lien dans ses Réglages.
- **Vue gestion.** Filtres par site et par date, taux de complétion, export CSV, sauvegarde JSON.
- **Un rapport à imprimer ou à envoyer.** Chaque liste terminée s'imprime ou s'enregistre en PDF avec la fenêtre d'impression du navigateur, photos comprises, sans rien installer.
- **Bilingue.** Français et anglais.
- **Aucun serveur, aucun compte.** Vos listes et vos photos ne quittent jamais l'appareil. (Le site de démonstration compte les pages vues avec Cloudflare Web Analytics, sans témoins.)

Besoin d'une version adaptée à vos opérations (données partagées entre équipes, liens avec la facturation et les horaires, rapports pour vos clients)? [Réservez un appel gratuit de 30 minutes](https://calendly.com/sjnsols/30-minute-intro-call?utm_source=github&utm_medium=readme&utm_campaign=fieldcheck) avec Solutions SJN.
