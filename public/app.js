/*
 * FieldCheck: offline checklists for field crews. MIT license.
 *
 * Everything stays on the device: settings in localStorage, completed
 * checklists (with resized photos) in IndexedDB. The app sends
 * nothing: it only loads its own files. The Content-Security-Policy in
 * index.html blocks outside code, except the demo site's cookieless page
 * counter (Cloudflare Web Analytics).
 */
(function () {
  'use strict';

  // The same in index.html, styles.css and sw.js. See CONTRIBUTING.md.
  const RELEASE = 'fieldcheck-1.9.1';

  /*
   * While a release is being published, the page and this script can come from two versions, and the app
   * would stop halfway. Fetch both again and refresh, a few times at most, instead of starting.
   */
  if (document.documentElement.dataset.release !== RELEASE) {
    waitForRelease();
    return;
  }
  try {
    sessionStorage.removeItem('fieldcheck-refreshes');
  } catch {
    // No storage: nothing was counted.
  }

  function waitForRelease() {
    const script = document.currentScript.src; // Read now: the page is about to be emptied.
    const note = document.createElement('main');
    note.setAttribute('role', 'status');
    note.className = 'updating';
    [
      ['en', 'FieldCheck is being updated. If this page stays here, refresh it in a minute.'],
      [
        'fr',
        'FieldCheck est en cours de mise à jour. Si cette page reste affichée, actualisez-la dans une minute.',
      ],
    ].forEach(([language, text]) => {
      const line = document.createElement('p');
      line.lang = language;
      line.textContent = text;
      note.append(line);
    });
    document.body.replaceChildren(note);

    let refreshes;
    try {
      refreshes = Number(sessionStorage.getItem('fieldcheck-refreshes')) + 1;
      sessionStorage.setItem('fieldcheck-refreshes', String(refreshes));
    } catch {
      return; // Refreshes can't be counted, so they could go on forever.
    }
    if (refreshes > 5) return;
    setTimeout(
      () => {
        // "reload" replaces the older copies the browser may have kept.
        const again = [location.href, script].map((file) => fetch(file, { cache: 'reload' }));
        Promise.allSettled(again).then(() => location.reload());
      },
      (refreshes - 1) * 2000,
    );
  }

  const I18N = {
    en: {
      introTitle: "Your paper checklists, on your crew's phones",
      introLead:
        'Your crew ticks items and takes photos on site, even with no signal. You see what was done, where and by whom. Free, no account.',
      goSetup: 'Set up my checklists',
      goStart: 'Try a sample checklist',
      demoTitle: "Tick an item. The manager's side follows.",
      demoCrew: "On the crew's phone",
      demoManager: 'What the manager sees',
      demoWho: 'by Alex, just now',
      countDone: '{n} of {t} done',
      isDone: 'Done',
      isNotDone: 'Not done',
      step1: 'Write your lists once',
      step1p: 'Type your sites and checklists, or import them from Excel.',
      step2: 'Send one link to the crew',
      step2p: 'Opening it sets up their phone. They can add FieldCheck to the home screen like an app.',
      step3: "Collect what's done",
      step3p:
        "Each phone keeps its own checklists. The crew exports a file, you import it and see everyone's work together.",
      hideIntro: 'Got it, hide this',
      showIntro: 'How it works',
      seeRecord: 'See it in Manager',
      photoAgain: 'Retake',
      mgrHelp:
        "Everything finished on this device. To add another phone's checklists, export a backup there and import it here.",
      exportHelp: 'CSV opens in Excel. A backup keeps the photos and moves checklists to another device.',
      emptyAll: 'No checklist finished on this device yet. They appear here as soon as one is submitted.',
      showExample: 'Show me an example',
      exampleNote: 'These are made-up checklists, to show what this page looks like.',
      hideExample: 'Hide the example',
      setupLead:
        'Type them below, or import them from Excel. The sample ones are there to show how: replace them with yours.',
      sitesHelp: 'One site per line.',
      previewTitle: 'What your crew will see',
      previewEmpty: 'Add a name, then at least one item under it.',
      importTitle: 'Import from Excel or CSV',
      shareTitle: "Set up the crew's phones",
      shareHelp:
        'Send this link by text or email. Opening it on a phone offers your saved sites and checklists. They travel inside the link itself: FieldCheck has no server. If nothing appears, close the page and open the link again.',
      share: 'Copy the setup link',
      shared: 'Link copied. Send it to your crew.',
      shareUnsaved: 'Save your changes first, then copy the link.',
      shareTooLong:
        'Your setup is too long for a link. Import the same Excel or CSV file on each phone instead.',
      shareManual: 'Copy this link: ',
      installHelp:
        'To open FieldCheck like an app: on iPhone, Share, then Add to Home Screen. On Android, the browser menu, then Add to home screen. The iPhone app keeps its own data, so add it first, then paste the link in its Setup.',
      pasteLink: 'Received a setup link? Paste it here',
      pasteUse: 'Open it',
      offer:
        'This link brings a setup: {what}. Using it replaces the sites and checklists on this device. Finished checklists are kept.',
      offerYes: 'Use this setup',
      offerNo: 'No, keep mine',
      offerDone: 'Setup saved. Pick a site and begin.',
      offerNext: 'Setup saved. It will be there for your next checklist.',
      pasteUnsaved: 'Save your changes first, then open the link.',
      offerBad: 'This setup link is incomplete. Ask for it again.',
      tabCrew: 'Crew',
      tabManager: 'Manager',
      tabSetup: 'Setup',
      offline: 'Offline: everything is saved on this device.',
      updateText: 'A new version of FieldCheck is ready. Finish what you are doing, then refresh.',
      updateNow: 'Refresh',
      crewTitle: 'Start a checklist',
      site: 'Site',
      checklist: 'Checklist',
      crewName: 'Your name',
      begin: 'Begin',
      notes: 'Notes',
      cancel: 'Cancel',
      confirmCancel: 'Tap again to discard',
      submit: 'Submit',
      photo: 'Photo',
      photoRequired: 'photo required',
      note: 'Note',
      problem: 'Problem',
      problemAsk: 'What is wrong?',
      problemEmpty: 'Say what is wrong, or take a photo: ',
      problemsTitle: 'Problems to look at',
      problemsAll: 'Show all {n}',
      oneProblem: '1 problem',
      manyProblems: '{n} problems',
      listTitle: 'All checklists',
      stProblems: 'Problems',
      colon: ': ',
      exampleProblem: 'No bandages left',
      signature: 'Signature',
      signRequired: 'signature required',
      signMust: '(required)',
      signOptional: '(optional)',
      padLabel: 'Box to sign in. Without a finger, pen or mouse, type your initials below.',
      padHint: 'Sign here',
      padClear: 'Clear',
      initials: 'Or type your initials',
      needSign: 'Sign this checklist, or type your initials.',
      saved: 'Saved. You can close the app; it works offline.',
      mgrTitle: 'Completed checklists',
      all: 'All',
      from: 'From',
      to: 'To',
      exportCsv: 'Export CSV',
      exportJson: 'Export backup',
      importJson: 'Import backup',
      setupTitle: 'Sites and checklists',
      setupHelp:
        "First line: the checklist's name. Then one item per line. Leave a blank line before the next checklist. Start an item with * to require a photo, or a checklist's name to require a signature.",
      sites: 'Sites',
      checklists: 'Checklists',
      save: 'Save',
      savedSetup: 'Saved.',
      about: 'Free and open source (MIT). Your checklists and photos never leave this device.',
      madeBy: 'Made by SJN Solutions',
      stRuns: 'Checklists',
      stComplete: 'Fully complete',
      stItems: 'Items done',
      stSites: 'Sites visited',
      by: 'by',
      none: 'Nothing yet for these filters.',
      print: 'Print or save as PDF',
      reportSite: 'Site',
      reportWho: 'Filled in by',
      reportStarted: 'Started',
      reportFinished: 'Finished',
      reportItems: 'Items',
      reportPhotos: 'Photos',
      reportExample: 'Example with made-up data',
      needPhoto: 'This item needs a photo: ',
      imported: 'Imported: ',
      skipped: ' (skipped, not valid: ',
      badFile: 'That file is not a FieldCheck backup.',
      noSetup: 'Add at least one site and one checklist in Setup first.',
      storageError: 'This browser blocked local storage, so checklists cannot be saved here.',
      photoError: 'That photo could not be read. Try another one.',
      importCsv: 'Import an Excel or CSV file',
      sampleCsv: 'Download a sample CSV',
      csvHelp:
        'One row per checklist item, with these columns. The import fills the boxes above; check them, then Save.',
      csvLoaded: 'Loaded from the file: {what}. Check them, then Save.',
      csvAnd: ' and ',
      oneSite: '1 site',
      manySites: '{n} sites',
      oneList: '1 checklist',
      manyLists: '{n} checklists',
      csvNoColumns:
        'That file needs a header row with the columns site, checklist and item. The sample CSV shows the layout.',
      csvEmpty: 'No sites or checklist items were found in that file.',
      csvTooBig: 'That file is too large (1 MB or 5,000 rows at most).',
      csvUnreadable: 'That file could not be read. Save it as .xlsx or CSV and try again.',
    },
    fr: {
      introTitle: 'Vos listes papier, sur le téléphone de vos équipes',
      introLead:
        'Votre équipe coche les éléments et prend des photos sur place, même sans réseau. Vous voyez ce qui a été fait, où et par qui. Gratuit, sans compte.',
      goSetup: 'Préparer mes listes',
      goStart: 'Essayer une liste',
      demoTitle: 'Cochez un élément. Le côté gestion suit.',
      demoCrew: "Sur le téléphone de l'équipe",
      demoManager: 'Ce que voit la gestion',
      demoWho: "par Alex, à l'instant",
      countDone: '{n} sur {t} faits',
      isDone: 'Fait',
      isNotDone: 'Pas fait',
      step1: 'Écrivez vos listes une fois',
      step1p: 'Tapez vos sites et vos listes, ou importez-les depuis Excel.',
      step2: "Envoyez un seul lien à l'équipe",
      step2p:
        "L'ouvrir prépare leur téléphone. Ils peuvent ajouter FieldCheck à l'écran d'accueil, comme une application.",
      step3: 'Récoltez ce qui est fait',
      step3p:
        "Chaque téléphone garde ses propres listes. L'équipe exporte un fichier, vous l'importez et voyez le travail de tous au même endroit.",
      hideIntro: 'Compris, masquer',
      showIntro: 'Comment ça marche',
      seeRecord: 'Voir dans Gestion',
      photoAgain: 'Reprendre',
      mgrHelp:
        "Tout ce qui a été terminé sur cet appareil. Pour ajouter les listes d'un autre téléphone, exportez-y une sauvegarde et importez-la ici.",
      exportHelp:
        "Le CSV s'ouvre dans Excel. Une sauvegarde garde les photos et transfère les listes vers un autre appareil.",
      emptyAll: "Aucune liste terminée sur cet appareil pour l'instant. Elles apparaissent ici dès l'envoi.",
      showExample: 'Voir un exemple',
      exampleNote: 'Ces listes sont fictives. Elles montrent à quoi ressemble cette page.',
      hideExample: "Masquer l'exemple",
      setupLead:
        'Tapez-les ci-dessous ou importez-les depuis Excel. Les exemples montrent comment faire : remplacez-les par les vôtres.',
      sitesHelp: 'Un site par ligne.',
      previewTitle: 'Ce que verra votre équipe',
      previewEmpty: 'Ajoutez un nom, puis au moins un élément en dessous.',
      importTitle: "Importer d'Excel ou d'un CSV",
      shareTitle: "Préparer les téléphones de l'équipe",
      shareHelp:
        "Envoyez ce lien par texto ou par courriel. L'ouvrir sur un téléphone propose vos sites et vos listes enregistrés. Ils voyagent dans le lien lui-même : FieldCheck n'a pas de serveur. Si rien n'apparaît, fermez la page et ouvrez le lien de nouveau.",
      share: 'Copier le lien de configuration',
      shared: 'Lien copié. Envoyez-le à votre équipe.',
      shareUnsaved: "Enregistrez d'abord vos changements, puis copiez le lien.",
      shareTooLong:
        'Votre configuration est trop longue pour un lien. Importez plutôt le même fichier Excel ou CSV sur chaque téléphone.',
      shareManual: 'Copiez ce lien : ',
      installHelp:
        "Pour ouvrir FieldCheck comme une application : sur iPhone, Partager, puis Sur l'écran d'accueil. Sur Android, le menu du navigateur, puis Ajouter à l'écran d'accueil. L'application sur iPhone garde ses propres données : ajoutez-la d'abord, puis collez le lien dans ses Réglages.",
      pasteLink: 'Vous avez reçu un lien de configuration? Collez-le ici',
      pasteUse: 'Ouvrir',
      offer:
        "Ce lien apporte une configuration : {what}. L'utiliser remplace les sites et les listes de cet appareil. Les listes terminées sont conservées.",
      offerYes: 'Utiliser cette configuration',
      offerNo: 'Non, garder la mienne',
      offerDone: 'Configuration enregistrée. Choisissez un site et commencez.',
      offerNext: 'Configuration enregistrée. Elle servira pour votre prochaine liste.',
      pasteUnsaved: "Enregistrez d'abord vos changements, puis ouvrez le lien.",
      offerBad: 'Ce lien de configuration est incomplet. Demandez-le de nouveau.',
      tabCrew: 'Équipe',
      tabManager: 'Gestion',
      tabSetup: 'Réglages',
      offline: 'Hors ligne : tout est enregistré sur cet appareil.',
      updateText:
        'Une nouvelle version de FieldCheck est prête. Terminez ce que vous faites, puis actualisez.',
      updateNow: 'Actualiser',
      crewTitle: 'Commencer une liste',
      site: 'Site',
      checklist: 'Liste',
      crewName: 'Votre nom',
      begin: 'Commencer',
      notes: 'Notes',
      cancel: 'Annuler',
      confirmCancel: 'Touchez encore pour abandonner',
      submit: 'Envoyer',
      photo: 'Photo',
      photoRequired: 'photo obligatoire',
      note: 'Note',
      problem: 'Problème',
      problemAsk: "Qu'est-ce qui ne va pas?",
      problemEmpty: 'Dites ce qui ne va pas ou prenez une photo\u00a0: ',
      problemsTitle: 'Problèmes à regarder',
      problemsAll: 'Afficher les {n}',
      oneProblem: '1 problème',
      manyProblems: '{n} problèmes',
      listTitle: 'Toutes les listes',
      stProblems: 'Problèmes',
      colon: '\u00a0: ',
      exampleProblem: 'Il ne reste plus de pansements',
      signature: 'Signature',
      signRequired: 'signature obligatoire',
      signMust: '(obligatoire)',
      signOptional: '(facultative)',
      padLabel: 'Zone de signature. Sans doigt, stylet ni souris, tapez vos initiales ci-dessous.',
      padHint: 'Signez ici',
      padClear: 'Effacer',
      initials: 'Ou tapez vos initiales',
      needSign: 'Signez cette liste ou tapez vos initiales.',
      saved: "Enregistré. Vous pouvez fermer l'appli : elle fonctionne hors ligne.",
      mgrTitle: 'Listes remplies',
      all: 'Tous',
      from: 'Du',
      to: 'Au',
      exportCsv: 'Exporter en CSV',
      exportJson: 'Exporter une sauvegarde',
      importJson: 'Importer une sauvegarde',
      setupTitle: 'Sites et listes',
      setupHelp:
        "Première ligne : le nom de la liste. Ensuite, un élément par ligne. Laissez une ligne vide avant la liste suivante. Mettez * devant un élément pour exiger une photo, ou devant le nom d'une liste pour exiger une signature.",
      sites: 'Sites',
      checklists: 'Listes',
      save: 'Enregistrer',
      savedSetup: 'Enregistré.',
      about: 'Gratuit et libre (MIT). Vos listes et vos photos ne quittent jamais cet appareil.',
      madeBy: 'Une application de Solutions SJN',
      stRuns: 'Listes',
      stComplete: 'Complètes',
      stItems: 'Éléments faits',
      stSites: 'Sites visités',
      by: 'par',
      none: 'Rien pour ces filtres.',
      print: 'Imprimer ou enregistrer en PDF',
      reportSite: 'Site',
      reportWho: 'Rempli par',
      reportStarted: 'Début',
      reportFinished: 'Fin',
      reportItems: 'Éléments',
      reportPhotos: 'Photos',
      reportExample: 'Exemple avec des données fictives',
      needPhoto: 'Cet élément exige une photo : ',
      imported: 'Importé : ',
      skipped: ' (ignorés, non valides : ',
      badFile: "Ce fichier n'est pas une sauvegarde FieldCheck.",
      noSetup: "Ajoutez d'abord au moins un site et une liste dans Réglages.",
      storageError:
        'Ce navigateur bloque le stockage local : les listes ne peuvent pas être enregistrées ici.',
      photoError: 'Cette photo ne peut pas être lue. Essayez-en une autre.',
      importCsv: 'Importer un fichier Excel ou CSV',
      sampleCsv: 'Télécharger un exemple de fichier CSV',
      csvHelp:
        "Une ligne par élément de liste, avec ces colonnes. L'importation remplit les champs ci-dessus; vérifiez-les, puis enregistrez.",
      csvLoaded: 'Contenu du fichier : {what}. Vérifiez, puis enregistrez.',
      csvAnd: ' et ',
      oneSite: '1 site',
      manySites: '{n} sites',
      oneList: '1 liste',
      manyLists: '{n} listes',
      csvNoColumns:
        "Ce fichier doit avoir une ligne d'en-tête avec les colonnes site, liste et élément. L'exemple de fichier CSV montre le format attendu.",
      csvEmpty: "Aucun site ni élément de liste n'a été trouvé dans ce fichier.",
      csvTooBig: 'Ce fichier est trop volumineux (1 Mo ou 5\u00a0000 lignes au maximum).',
      csvUnreadable: 'Ce fichier ne peut pas être lu. Enregistrez-le en .xlsx ou en CSV et réessayez.',
    },
  };

  const DEFAULTS = {
    en: {
      sites: 'Head office\nWarehouse A\nClient site 12',
      tpl: 'Opening inspection\nLights and alarms checked\nFloors clear and dry\n*Entrance photographed\nSupplies restocked\n\nWeekly safety check\nFire extinguishers in place\nExits unblocked\n*Any damage photographed\nFirst-aid kit complete',
    },
    fr: {
      sites: 'Siège social\nEntrepôt A\nSite client 12',
      tpl: "Inspection d'ouverture\nÉclairage et alarmes vérifiés\nPlanchers dégagés et secs\n*Entrée photographiée\nFournitures réapprovisionnées\n\nVérification de sécurité hebdomadaire\nExtincteurs en place\nSorties dégagées\n*Dommages photographiés\nTrousse de premiers soins complète",
    },
  };

  // Photos are stored as JPEG data URLs made by shrink(). Anything else in a
  // backup file is dropped, so an imported file can never inject markup.
  const PHOTO_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const MAX_PHOTO_PX = 1280;

  const $ = (id) => document.getElementById(id);

  /* ---------- storage ---------- */

  const store = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem('fieldcheck-' + key);
        return value === null ? fallback : value;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem('fieldcheck-' + key, value);
      } catch {
        // Private mode or storage disabled: settings live for this visit only.
      }
    },
  };

  // Links from sjnsols.com carry the visitor's language: each site keeps its own setting.
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked === 'en' || asked === 'fr') store.set('lang', asked);
  let lang =
    asked === 'en' || asked === 'fr'
      ? asked
      : store.get('lang', (navigator.language || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en');
  // The sample sites and checklists follow the language of the first visit.
  const defaults = DEFAULTS[lang] || DEFAULTS.en;
  const t = (key) => I18N[lang][key] || I18N.en[key] || key;

  const dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('fieldcheck', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('runs', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  function withStore(mode, action) {
    return dbPromise.then(
      (db) =>
        new Promise((resolve, reject) => {
          const request = action(db.transaction('runs', mode).objectStore('runs'));
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        }),
    );
  }
  const putRun = (run) => withStore('readwrite', (s) => s.put(run));
  const allRuns = () => withStore('readonly', (s) => s.getAll());

  /* ---------- settings ---------- */

  function sites() {
    return store
      .get('sites', defaults.sites)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function templates() {
    return parseTemplates(store.get('tpl', defaults.tpl));
  }

  // The Setup text format: a name line, then one item per line; a blank line between checklists.
  function parseTemplates(text) {
    return text
      .split(/\n\s*\n/)
      .map((block) => {
        const lines = block
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        return {
          name: (lines[0] || '').replace(/^\*\s*/, ''),
          sign: (lines[0] || '').startsWith('*'),
          items: lines.slice(1).map((l) => ({ text: l.replace(/^\*\s*/, ''), photo: l.startsWith('*') })),
        };
      })
      .filter((x) => x.name && x.items.length);
  }

  /* ---------- status messages (replace alert/confirm) ---------- */

  // The live region stays in the page at all times (only its text changes), so
  // screen readers announce every message, the same one twice included.
  let statusTimer = 0;
  function say(message, isError) {
    const box = $('status');
    clearTimeout(statusTimer);
    box.textContent = '';
    box.classList.toggle('error', Boolean(isError));
    requestAnimationFrame(() => {
      box.textContent = message;
    });
    statusTimer = setTimeout(() => {
      box.textContent = '';
    }, 6000);
  }

  /* ---------- language and tabs ---------- */

  function applyLang() {
    document.documentElement.lang = lang;
    $('lang').textContent = lang === 'en' ? 'FR' : 'EN';
    $('lang').setAttribute('aria-label', lang === 'en' ? 'Français' : 'English');
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-item]').forEach(nameControl);
    document.querySelectorAll('[data-i18n-label]').forEach((node) => {
      node.setAttribute('aria-label', t(node.dataset.i18nLabel));
    });
    disarmCancel();
    renderDemo();
    renderLayout();
    renderPreview();
    if (current) showProgress();
    if (offered) showOffer();
    renderManager();
  }

  // Every row has the same buttons, so each one says its item to screen readers: "Problem: Lights off".
  function nameControl(node) {
    node.setAttribute('aria-label', t(node.dataset.label) + t('colon') + node.dataset.item);
  }

  $('lang').addEventListener('click', () => {
    lang = lang === 'en' ? 'fr' : 'en';
    store.set('lang', lang);
    applyLang();
  });

  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));

  function selectTab(tab, focus) {
    tabs.forEach((x) => {
      const selected = x === tab;
      x.setAttribute('aria-selected', String(selected));
      x.tabIndex = selected ? 0 : -1;
      $(x.getAttribute('aria-controls')).hidden = !selected;
    });
    if (focus) tab.focus();
    window.scrollTo(0, 0);
    if (tab.dataset.view === 'manager') renderManager();
    if (tab.dataset.view === 'setup') {
      $('sitesTxt').value = sites().join('\n');
      $('tplTxt').value = store.get('tpl', defaults.tpl);
      renderPreview();
    }
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    // WAI-ARIA tabs pattern: arrow keys move between tabs, Home/End jump.
    tab.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      selectTab(tabs[(keys[e.key] + tabs.length) % tabs.length], true);
    });
  });

  function showConnection() {
    $('offline').hidden = navigator.onLine;
  }
  window.addEventListener('online', showConnection);
  window.addEventListener('offline', showConnection);

  function fillSelect(select, values, keepFirst) {
    const first = keepFirst ? select.options[0] : null;
    select.replaceChildren();
    if (first) select.appendChild(first);
    values.forEach((v, i) => {
      const option = document.createElement('option');
      option.value = typeof v === 'string' ? v : String(i);
      option.textContent = typeof v === 'string' ? v : v.name;
      select.appendChild(option);
    });
  }

  function refreshPickers() {
    fillSelect($('site'), sites());
    fillSelect($('tpl'), templates());
    $('who').value = store.get('who', '');
  }

  /* ---------- first visit: what the app does, shown with a working example ---------- */

  // Small DOM helper: builds elements from text only, never from HTML strings.
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    children.filter((c) => c != null).forEach((c) => node.append(c));
    return node;
  }

  const countText = (n, total) => t('countDone').replace('{n}', n).replace('{t}', total);

  // Which items of the example are ticked; one is, so both sides show something at once.
  const demoDone = [true, false, false, false];

  function renderDemo() {
    const example = parseTemplates(DEFAULTS[lang].tpl)[0];
    $('demoItems').replaceChildren(
      ...example.items.map((item, i) => {
        const box = el('input', { type: 'checkbox', checked: demoDone[i] });
        box.addEventListener('change', () => {
          demoDone[i] = box.checked;
          renderDemoRecord(example);
        });
        return el('li', {}, el('label', { className: 'check' }, box, el('span', {}, item.text)));
      }),
    );
    renderDemoRecord(example);
  }

  function renderDemoRecord(example) {
    $('demoCount').textContent = countText(demoDone.filter(Boolean).length, demoDone.length);
    $('demoMeta').textContent =
      DEFAULTS[lang].sites.split('\n')[0] + ' · ' + example.name + ' · ' + t('demoWho');
    $('demoRecord').replaceChildren(...example.items.map((item, i) => resultRow(item.text, demoDone[i])));
  }

  // "Done" and "Not done" are words for screen readers; the box next to them is drawn by the stylesheet.
  function resultRow(text, done, ...more) {
    const state = el('span', { className: 'vh' }, t(done ? 'isDone' : 'isNotDone') + ': ');
    return el('li', { className: done ? 'yes' : 'no' }, state, text, ...more);
  }

  function showIntro(show) {
    $('intro').hidden = !show;
    $('showIntro').hidden = show;
  }

  // People who already use the app don't need the introduction.
  const isNew = () => ['who', 'sites', 'intro'].every((key) => store.get(key, null) === null);

  $('hideIntro').addEventListener('click', () => {
    store.set('intro', 'hidden');
    showIntro(false);
    $('site').focus();
  });
  $('showIntro').addEventListener('click', () => {
    if (current) return;
    selectTab(tabs[0], false);
    showIntro(true);
    window.scrollTo(0, 0);
  });
  $('goSetup').addEventListener('click', () => {
    selectTab(tabs[2], true);
    window.scrollTo(0, 0);
  });
  $('goStart').addEventListener('click', () => {
    $('start').scrollIntoView({ block: 'center' });
    $('who').focus({ preventScroll: true });
  });

  /* ---------- crew flow ---------- */

  let current = null;
  let signNeeded = false;

  function showProgress() {
    const done = current.items.filter((item) => item.done).length;
    $('bar').max = current.items.length;
    $('bar').value = done;
    $('count').textContent = countText(done, current.items.length);
  }

  function showStart() {
    current = null;
    $('run').hidden = true;
    $('start').hidden = false;
    $('showIntro').hidden = false;
  }

  $('start').addEventListener('submit', (e) => {
    e.preventDefault();
    const tpl = templates()[Number($('tpl').value)];
    if (!tpl || !$('site').value) {
      say(t('noSetup'), true);
      return;
    }
    const who = $('who').value.trim();
    store.set('who', who);
    current = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      site: $('site').value,
      checklist: tpl.name,
      who,
      started: new Date().toISOString(),
      items: tpl.items.map((x) => ({
        text: x.text,
        needPhoto: x.photo,
        done: false,
        photo: null,
        problem: false,
        note: '',
      })),
    };
    $('runTitle').textContent = tpl.name;
    $('runMeta').textContent = current.site + ' · ' + current.who;
    $('items').replaceChildren(...current.items.map(itemRow));
    $('notes').value = '';
    $('initials').value = '';
    $('signNeeded').dataset.i18n = tpl.sign ? 'signMust' : 'signOptional';
    $('signNeeded').textContent = t($('signNeeded').dataset.i18n);
    pad.clear();
    signNeeded = tpl.sign;
    $('start').hidden = true;
    $('run').hidden = false;
    $('done').hidden = true;
    showIntro(false);
    $('showIntro').hidden = true;
    showProgress();
    window.scrollTo(0, 0);
    $('runTitle').focus();
  });

  function itemRow(item, index) {
    const li = $('itemTpl').content.firstElementChild.cloneNode(true);
    const checkbox = li.querySelector('input[type="checkbox"]');
    const fileInput = li.querySelector('input[type="file"]');
    checkbox.id = 'item-' + index;
    li.classList.toggle('need', item.needPhoto);
    li.querySelector('.txt').textContent = item.text;
    // The "photo required" hint is real text (translated), not an icon, so screen readers say it.
    li.querySelector('.need-tag').hidden = !item.needPhoto;
    li.querySelector('[data-i18n="photo"]').textContent = t('photo');
    li.querySelector('[data-i18n="photoRequired"]').textContent = t('photoRequired');
    [
      [fileInput, 'photo'],
      [li.querySelector('.act.note'), 'note'],
      [li.querySelector('.act.problem'), 'problem'],
    ].forEach(([node, label]) => {
      node.dataset.item = item.text;
      node.dataset.label = label;
      nameControl(node);
    });
    li.querySelector('.act.note').textContent = t('note');
    li.querySelector('[data-i18n="problem"]').textContent = t('problem');
    bindRemark(li, item);
    checkbox.addEventListener('change', () => {
      item.done = checkbox.checked;
      showProgress();
    });
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (!file) return;
      shrink(file)
        .then((url) => {
          item.photo = url;
          let img = li.querySelector('img');
          if (!img) {
            img = document.createElement('img');
            img.className = 'thumb';
            li.appendChild(img);
          }
          img.src = url;
          img.alt = item.text;
          const label = li.querySelector('.photo span');
          label.dataset.i18n = 'photoAgain';
          label.textContent = t('photoAgain');
        })
        .catch(() => say(t('photoError'), true));
    });
    return li;
  }

  // One text field per item: a plain note, or what is wrong once Problem is on.
  function bindRemark(li, item) {
    const noteButton = li.querySelector('.act.note');
    const problemButton = li.querySelector('.act.problem');
    const remark = li.querySelector('.remark');
    const field = remark.querySelector('textarea');
    const ask = remark.querySelector('.ask');
    remark.querySelector('.item-name').textContent = ': ' + item.text;

    function update(open) {
      remark.hidden = !open;
      noteButton.setAttribute('aria-expanded', String(open));
      problemButton.setAttribute('aria-pressed', String(item.problem));
      li.classList.toggle('has-problem', item.problem);
      ask.dataset.i18n = item.problem ? 'problemAsk' : 'note';
      ask.textContent = t(ask.dataset.i18n);
      if (open) field.focus();
    }
    update(false);
    // What is typed is never hidden, so a note can't be sent by accident.
    noteButton.addEventListener('click', () => update(remark.hidden || item.problem || item.note !== ''));
    problemButton.addEventListener('click', () => {
      item.problem = !item.problem;
      update(item.problem || item.note !== '');
    });
    field.addEventListener('input', () => {
      item.note = field.value.trim();
    });
  }

  // Two taps instead of a blocking confirm() dialog.
  const cancelButton = $('cancel');
  let cancelArmed = false;
  let cancelTimer = 0;
  function disarmCancel() {
    clearTimeout(cancelTimer);
    cancelArmed = false;
    cancelButton.textContent = t('cancel');
  }
  cancelButton.addEventListener('click', () => {
    if (!cancelArmed) {
      cancelArmed = true;
      cancelButton.textContent = t('confirmCancel');
      cancelTimer = setTimeout(disarmCancel, 3000);
      return;
    }
    disarmCancel();
    showStart();
  });

  $('run').addEventListener('submit', (e) => {
    e.preventDefault();
    const missing = current.items.find((it) => it.done && it.needPhoto && !it.photo);
    if (missing) {
      say(t('needPhoto') + missing.text, true);
      return;
    }
    const unexplained = current.items.findIndex((it) => it.problem && !it.note && !it.photo);
    if (unexplained >= 0) {
      say(t('problemEmpty') + current.items[unexplained].text, true);
      $('items').children[unexplained].querySelector('textarea').focus();
      return;
    }
    const signature = pad.picture();
    const initials = $('initials').value.trim();
    if (signNeeded && !signature && !initials) {
      say(t('needSign'), true);
      $('initials').focus();
      return;
    }
    current.signature = signature;
    current.initials = initials;
    current.notes = $('notes').value.trim();
    current.finished = new Date().toISOString();
    putRun(current)
      .then(() => {
        showStart();
        store.set('intro', 'hidden');
        $('done').hidden = false;
        window.scrollTo(0, 0);
      })
      .catch(() => say(t('storageError'), true));
  });

  /* ---------- signature box ---------- */

  // Dark ink on white in both themes, so the saved picture reads anywhere, print included.
  // The canvas keeps its own size and the stylesheet scales it: turning the phone changes nothing.
  const pad = (() => {
    const INK = '#1f2a26';
    const PAPER = '#ffffff';
    const PEN = 9;
    // Shorter than this (in canvas pixels, about 3 mm on a phone), it's a stray touch, not a signature.
    const SHORTEST = 60;
    const canvas = $('pad');
    const context = canvas.getContext('2d');
    let pointer = null;
    let last = null;
    let middle = null;
    let length = 0;

    function show() {
      $('padHint').hidden = length > 0;
      $('padClear').hidden = length === 0;
    }

    function clear() {
      context.fillStyle = PAPER;
      context.fillRect(0, 0, canvas.width, canvas.height);
      pointer = null;
      length = 0;
      show();
    }

    function place(event) {
      const box = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - box.left) * canvas.width) / box.width,
        y: ((event.clientY - box.top) * canvas.height) / box.height,
      };
    }

    canvas.addEventListener('pointerdown', (event) => {
      // One finger at a time: a palm resting on the screen draws nothing.
      if (pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      canvas.setPointerCapture(pointer);
      last = place(event);
      middle = last;
    });

    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointer) return;
      // The browser groups fast moves; drawing each one keeps curves round.
      const grouped = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
      (grouped.length ? grouped : [event]).forEach((move) => {
        const next = place(move);
        // Curves through the points between two positions, so a quick signature has no corners.
        const ahead = { x: (last.x + next.x) / 2, y: (last.y + next.y) / 2 };
        context.strokeStyle = INK;
        context.lineWidth = PEN;
        context.lineCap = 'round';
        context.beginPath();
        context.moveTo(middle.x, middle.y);
        context.quadraticCurveTo(last.x, last.y, ahead.x, ahead.y);
        context.stroke();
        middle = ahead;
        length += Math.hypot(next.x - last.x, next.y - last.y);
        last = next;
      });
      show();
    });

    const lift = (event) => {
      if (event.pointerId === pointer) pointer = null;
    };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
    $('padClear').addEventListener('click', clear);

    return { clear, picture: () => (length < SHORTEST ? null : canvas.toDataURL('image/png')) };
  })();

  // Resize photos to at most MAX_PHOTO_PX so months of checklists fit on a phone.
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, MAX_PHOTO_PX / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('unreadable image'));
      };
      img.src = url;
    });
  }

  /* ---------- manager ---------- */

  function filtered(runs) {
    const site = $('fSite').value;
    const from = $('fFrom').value;
    const to = $('fTo').value;
    return runs
      .filter((r) => {
        const day = r.finished.slice(0, 10);
        return (!site || r.site === site) && (!from || day >= from) && (!to || day <= to);
      })
      .sort((a, b) => b.finished.localeCompare(a.finished));
  }

  const formatDate = (iso) =>
    new Date(iso).toLocaleString(lang === 'fr' ? 'fr-CA' : 'en-CA', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

  function stat(label, value) {
    return el(
      'div',
      { className: 'stat' },
      el('span', { className: 'muted' }, label),
      el('b', {}, String(value)),
    );
  }

  const problemCount = (n) => (n === 1 ? t('oneProblem') : t('manyProblems').replace('{n}', n));

  // Checklists saved before 1.4.0 have neither problem nor note.
  const problemsOf = (run) => run.items.filter((item) => item.problem);

  function itemDetails(item) {
    return [
      item.note ? el('span', { className: 'item-note' }, item.note) : null,
      item.photo ? el('img', { src: item.photo, alt: item.text }) : null,
    ];
  }

  // How many problems the list opens with: enough to act on, without burying the checklists below.
  const PROBLEMS_SHOWN = 5;
  let everyProblem = false;

  function renderProblems(runs) {
    const found = runs.flatMap((run) => problemsOf(run).map((item) => ({ run, item })));
    $('problemsCard').hidden = !found.length;
    $('allProblems').hidden = everyProblem || found.length <= PROBLEMS_SHOWN;
    $('allProblems').textContent = t('problemsAll').replace('{n}', found.length);
    $('problems').replaceChildren(
      ...(everyProblem ? found : found.slice(0, PROBLEMS_SHOWN)).map(({ run, item }) =>
        el(
          'li',
          {},
          el('b', {}, item.text),
          ...itemDetails(item),
          el(
            'span',
            { className: 'muted small' },
            run.site + ' · ' + formatDate(run.finished) + ' · ' + t('by') + ' ' + run.who,
          ),
        ),
      ),
    );
    return found.length;
  }
  $('allProblems').addEventListener('click', () => {
    everyProblem = true;
    renderManager();
  });

  // Checklists saved before 1.5.0 have neither signature nor initials.
  function signedBy(run) {
    if (!run.signature && !run.initials) return null;
    return el(
      'div',
      { className: 'signed' },
      el('span', { className: 'muted small' }, t('signature')),
      run.signature ? el('img', { src: run.signature, alt: t('signature') + ': ' + run.who }) : null,
      run.initials ? el('b', {}, run.initials) : null,
    );
  }

  function runEntry(run) {
    const done = run.items.filter((i) => i.done).length;
    const complete = done === run.items.length;
    const problems = problemsOf(run);
    const items = [...problems, ...run.items.filter((item) => !item.problem)].map((item) =>
      resultRow(
        item.text,
        item.done,
        item.problem ? el('span', { className: 'badge alert' }, t('problem')) : null,
        ...itemDetails(item),
      ),
    );
    return el(
      'li',
      {},
      el(
        'div',
        { className: 'top' },
        el('span', {}, run.site + ' · ' + run.checklist),
        el(
          'span',
          { className: 'badges' },
          problems.length ? el('span', { className: 'badge alert' }, problemCount(problems.length)) : null,
          el('span', { className: complete ? 'badge full' : 'badge' }, done + '/' + run.items.length),
        ),
      ),
      el('div', { className: 'muted small' }, formatDate(run.finished) + ' · ' + t('by') + ' ' + run.who),
      el(
        'details',
        {},
        el('summary', { className: 'small' }, t('checklist')),
        el('ul', { className: 'results' }, ...items),
        run.notes ? el('p', {}, run.notes) : null,
        signedBy(run),
      ),
      printButton(run),
    );
  }

  /* ---------- one checklist on paper, or as a PDF: the browser's own print dialog does both ---------- */

  function printButton(run) {
    const button = el('button', { type: 'button', className: 'link small' }, t('print'));
    button.addEventListener('click', () => printReport(run));
    return button;
  }

  function reportFact(label, value) {
    return el('div', {}, el('dt', {}, label), el('dd', {}, value));
  }

  function renderReport(run) {
    const done = run.items.filter((item) => item.done).length;
    const photos = run.items.filter((item) => item.photo);
    const problems = problemsOf(run);
    const photoName = (item) => t('photo') + ' ' + (photos.indexOf(item) + 1);
    const bar = el('progress', { max: run.items.length, value: done });
    bar.setAttribute('aria-hidden', 'true');
    $('report').replaceChildren(
      exampleOn ? el('p', { className: 'example' }, t('reportExample')) : '',
      el('h1', {}, run.checklist),
      el(
        'dl',
        {},
        reportFact(t('reportSite'), run.site),
        reportFact(t('reportWho'), run.who),
        reportFact(t('reportStarted'), formatDate(run.started)),
        reportFact(t('reportFinished'), formatDate(run.finished)),
      ),
      el(
        'p',
        { className: 'score' },
        [countText(done, run.items.length), problems.length ? problemCount(problems.length) : '']
          .filter(Boolean)
          .join(', '),
      ),
      bar,
      el('h2', {}, t('reportItems')),
      el(
        'ol',
        { className: 'lines' },
        ...run.items.map((item) =>
          el(
            'li',
            { className: item.done ? 'yes' : 'no' },
            el(
              'span',
              { className: 'what' },
              item.text,
              ' ',
              item.note ? el('span', { className: 'item-note' }, item.note) : '',
            ),
            ' ',
            item.problem ? el('strong', {}, t('problem')) : '',
            ' ',
            item.photo ? el('span', { className: 'which' }, photoName(item)) : '',
            ' ',
            el('b', {}, t(item.done ? 'isDone' : 'isNotDone')),
          ),
        ),
      ),
      ...(run.notes ? [el('h2', {}, t('notes')), el('p', { className: 'notes' }, run.notes)] : []),
      signedBy(run) || '',
      ...(photos.length
        ? [
            el('h2', {}, t('reportPhotos')),
            el(
              'div',
              { className: 'photos' },
              ...photos.map((item) =>
                el(
                  'figure',
                  {},
                  el('img', { src: item.photo, alt: '' }),
                  el('figcaption', {}, photoName(item) + ': ' + item.text),
                ),
              ),
            ),
          ]
        : []),
    );
  }

  // Browsers propose the page title as the PDF's name, so it says which checklist this is.
  function reportName(run) {
    const day = new Date(run.finished).toLocaleDateString('en-CA');
    return [run.site, run.checklist, day]
      .map((part) =>
        part
          .replace(/[\\/:*?"<>|\s]+/g, ' ')
          .trim()
          .slice(0, 60),
      )
      .join(' - ');
  }

  const pageTitle = document.title;

  function clearReport() {
    document.title = pageTitle;
    document.body.classList.remove('printing');
    $('report').replaceChildren();
    ['pointerdown', 'keydown'].forEach((type) => window.removeEventListener(type, clearReport, true));
  }

  function printReport(run) {
    renderReport(run);
    document.title = reportName(run);
    document.body.classList.add('printing');
    const pictures = Array.from($('report').querySelectorAll('img'));
    // Printing before the photos are decoded leaves blanks. One that can't be read must not stop the rest.
    Promise.allSettled(pictures.map((img) => img.decode())).then(() => {
      window.print();
      // Some phones build the preview after print() returns, so the report stays until the next touch or key.
      ['pointerdown', 'keydown'].forEach((type) => window.addEventListener(type, clearReport, true));
    });
  }

  // Made-up checklists for the empty page. They are never stored or exported.
  let exampleOn = false;

  function exampleRuns() {
    const sample = DEFAULTS[lang];
    const places = sample.sites.split('\n');
    const lists = parseTemplates(sample.tpl);
    const people = ['Alex', 'Sam', 'Alex', 'Jo'];
    return [4, 3, 4, 2].map((done, i) => {
      const list = lists[i % lists.length];
      const day = new Date(Date.now() - i * 86400000).toISOString();
      return {
        id: 'example-' + i,
        site: places[i % places.length],
        checklist: list.name,
        who: people[i],
        started: day,
        finished: day,
        notes: '',
        initials: people[i].slice(0, 1),
        items: list.items.map((item, n) => ({
          text: item.text,
          done: n < done,
          photo: null,
          problem: i === 1 && n === done,
          note: i === 1 && n === done ? t('exampleProblem') : '',
        })),
      };
    });
  }

  function emptyRow(noneAtAll) {
    if (!noneAtAll) return el('li', { className: 'muted' }, t('none'));
    const button = el('button', { type: 'button', className: 'ghost' }, t('showExample'));
    button.addEventListener('click', () => {
      exampleOn = true;
      renderManager();
    });
    return el('li', { className: 'empty' }, el('p', {}, t('emptyAll')), button);
  }

  $('hideExample').addEventListener('click', () => {
    exampleOn = false;
    renderManager();
  });
  $('seeRecord').addEventListener('click', () => {
    selectTab(tabs[1], true);
    window.scrollTo(0, 0);
  });

  function renderManager() {
    return allRuns()
      .then((stored) => {
        // Real checklists always replace the example.
        if (stored.length) exampleOn = false;
        const runs = exampleOn ? exampleRuns() : stored;
        $('exampleNote').hidden = !exampleOn;
        $('csv').disabled = !stored.length;
        const keep = $('fSite').value;
        fillSelect($('fSite'), Array.from(new Set(runs.map((r) => r.site))).sort(), true);
        $('fSite').value = keep;
        const rows = filtered(runs);
        let done = 0;
        let total = 0;
        let full = 0;
        rows.forEach((r) => {
          const d = r.items.filter((i) => i.done).length;
          done += d;
          total += r.items.length;
          if (d === r.items.length) full += 1;
        });
        $('stats').replaceChildren(
          stat(t('stRuns'), rows.length),
          stat(t('stComplete'), rows.length ? Math.round((100 * full) / rows.length) + '%' : '–'),
          stat(t('stItems'), total ? Math.round((100 * done) / total) + '%' : '–'),
          stat(t('stSites'), new Set(rows.map((r) => r.site)).size),
          stat(t('stProblems'), renderProblems(rows)),
        );
        $('listTitle').hidden = $('problemsCard').hidden;
        $('list').replaceChildren(...(rows.length ? rows.map(runEntry) : [emptyRow(!runs.length)]));
        return rows;
      })
      .catch(() => {
        say(t('storageError'), true);
        return [];
      });
  }
  ['fSite', 'fFrom', 'fTo'].forEach((id) => $(id).addEventListener('change', renderManager));

  function download(name, text, type) {
    const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 0);
  }

  const today = () => new Date().toISOString().slice(0, 10);

  // CSV cells are quoted, and cells a spreadsheet would read as a formula
  // (=, +, -, @, tab, carriage return) get a leading apostrophe (OWASP advice).
  function csvCell(value) {
    let s = String(value == null ? '' : value);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  $('csv').addEventListener('click', () => {
    renderManager().then((rows) => {
      const lines = [
        [
          'finished',
          'site',
          'checklist',
          'crew',
          'item',
          'done',
          'photo',
          'notes',
          'problem',
          'item note',
          'signed',
          'initials',
        ].join(','),
      ];
      rows.forEach((r) =>
        r.items.forEach((i) =>
          lines.push(
            [
              r.finished,
              r.site,
              r.checklist,
              r.who,
              i.text,
              i.done ? 'yes' : 'no',
              i.photo ? 'yes' : 'no',
              r.notes,
              i.problem ? 'yes' : 'no',
              i.note,
              r.signature || r.initials ? 'yes' : 'no',
              r.initials,
            ]
              .map(csvCell)
              .join(','),
          ),
        ),
      );
      // The byte-order mark makes Excel open the file as UTF-8 (accents intact).
      download('fieldcheck-' + today() + '.csv', '\ufeff' + lines.join('\r\n'), 'text/csv');
    });
  });

  $('json').addEventListener('click', () => {
    allRuns()
      .then((runs) => {
        const backup = {
          app: 'fieldcheck',
          version: 1,
          sites: store.get('sites', defaults.sites),
          templates: store.get('tpl', defaults.tpl),
          runs,
        };
        download('fieldcheck-backup-' + today() + '.json', JSON.stringify(backup), 'application/json');
      })
      .catch(() => say(t('storageError'), true));
  });

  /* ---------- import: validate every field before it touches the app ---------- */

  // Caps sit far above anything the app itself produces; they only stop absurd files.
  const MAX_FIELD = 10000;
  const MAX_NOTES = 100000;
  const MAX_ITEMS = 2000;
  const MAX_PHOTO_CHARS = 5 * 1024 * 1024; // a resized photo is well under 1 MB
  const MAX_FILE_BYTES = 500 * 1024 * 1024;
  const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
  const isText = (v, max) => typeof v === 'string' && v.length <= max;
  // The manager view filters on the first 10 characters, so only ISO dates (what the app writes) pass.
  const isDate = (v) => typeof v === 'string' && ISO_DATE.test(v) && !Number.isNaN(Date.parse(v));

  const cleanPicture = (v) => (isText(v, MAX_PHOTO_CHARS) && PHOTO_RE.test(v) ? v : null);

  // Returns a clean copy of a run from a backup file, or null if it isn't one.
  function cleanRun(r) {
    if (!r || typeof r !== 'object') return null;
    if (!isText(r.id, 64) || !isText(r.site, MAX_FIELD) || !isText(r.checklist, MAX_FIELD)) return null;
    if (!isText(r.who, MAX_FIELD) || !isDate(r.finished)) return null;
    if (!Array.isArray(r.items) || r.items.length > MAX_ITEMS) return null;
    if (r.notes != null && !isText(r.notes, MAX_NOTES)) return null;
    const items = [];
    for (const i of r.items) {
      if (!i || !isText(i.text, MAX_FIELD)) return null;
      items.push({
        text: i.text,
        needPhoto: i.needPhoto === true,
        done: i.done === true,
        photo: cleanPicture(i.photo),
        problem: i.problem === true,
        note: isText(i.note, MAX_FIELD) ? i.note : '',
      });
    }
    return {
      id: r.id,
      site: r.site,
      checklist: r.checklist,
      who: r.who,
      started: isDate(r.started) ? r.started : r.finished,
      finished: r.finished,
      notes: r.notes || '',
      signature: cleanPicture(r.signature),
      initials: isText(r.initials, MAX_FIELD) ? r.initials : '',
      items,
    };
  }

  $('importFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    // Clear the picker now, so choosing the same file again always fires a change.
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      say(t('badFile'), true);
      return;
    }
    file
      .text()
      .catch(() => {
        say(t('badFile'), true);
        return null;
      })
      .then((text) => {
        if (text == null) return;
        let data;
        try {
          data = JSON.parse(text);
        } catch {
          data = null;
        }
        if (!data || data.app !== 'fieldcheck' || !Array.isArray(data.runs)) {
          say(t('badFile'), true);
          return;
        }
        const runs = data.runs.map(cleanRun).filter(Boolean);
        const skipped = data.runs.length - runs.length;
        Promise.all(runs.map(putRun))
          .then(() => {
            say(t('imported') + runs.length + (skipped ? t('skipped') + skipped + ')' : ''), skipped > 0);
            renderManager();
          })
          .catch(() => say(t('storageError'), true));
      });
  });

  /* ---------- setup ---------- */

  $('saveSetup').addEventListener('click', () => {
    store.set('sites', $('sitesTxt').value.trim() || defaults.sites);
    store.set('tpl', $('tplTxt').value.trim() || defaults.tpl);
    refreshPickers();
    store.set('intro', 'hidden');
    showIntro(false);
    $('saveSetup').textContent = t('savedSetup');
    setTimeout(() => {
      $('saveSetup').textContent = t('save');
    }, 1500);
  });

  // The boxes are plain text, so show what they mean while people type.
  function renderPreview() {
    const places = $('sitesTxt')
      .value.split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const lists = parseTemplates($('tplTxt').value);
    $('previewSites').textContent = places.join(' · ');
    $('preview').replaceChildren(
      ...(lists.length
        ? lists.map((list) =>
            el(
              'section',
              {},
              el(
                'h2',
                {},
                list.name,
                list.sign ? el('span', { className: 'need-tag' }, ' (' + t('signRequired') + ')') : null,
              ),
              el(
                'ul',
                { className: 'results' },
                ...list.items.map((item) =>
                  el(
                    'li',
                    { className: 'no' },
                    item.text,
                    item.photo
                      ? el('span', { className: 'need-tag' }, ' (' + t('photoRequired') + ')')
                      : null,
                  ),
                ),
              ),
            ),
          )
        : [el('p', { className: 'muted' }, t('previewEmpty'))]),
    );
  }
  $('sitesTxt').addEventListener('input', renderPreview);
  $('tplTxt').addEventListener('input', renderPreview);

  // The expected columns, shown as the small sheet they come from.
  function sampleRows() {
    const fr = lang === 'fr';
    const yesNo = fr ? ['non', 'oui'] : ['no', 'yes'];
    const rows = [fr ? ['site', 'liste', 'élément', 'photo'] : ['site', 'checklist', 'item', 'photo']];
    DEFAULTS[lang].sites.split('\n').forEach((site) => rows.push([site, '', '', '']));
    parseTemplates(DEFAULTS[lang].tpl).forEach((tpl) =>
      tpl.items.forEach((item) => rows.push(['', tpl.name, item.text, yesNo[Number(item.photo)]])),
    );
    return rows;
  }

  function renderLayout() {
    const [header, ...rows] = sampleRows();
    const shown = [rows[0], rows[1], rows[3], rows[5]];
    $('layout').replaceChildren(
      el('thead', {}, el('tr', {}, ...header.map((name) => el('th', { scope: 'col' }, name)))),
      el('tbody', {}, ...shown.map((row) => el('tr', {}, ...row.map((cell) => el('td', {}, cell))))),
    );
  }

  /* ---------- setup link: the sites and checklists travel in the part after "#" ---------- */

  // Browsers never send that part to a server, so the setup stays between the people who have the link.
  const MAX_LINK_TEXT = 6000;

  function encodeSetup(setup) {
    const bytes = new TextEncoder().encode(JSON.stringify(setup));
    return btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  // Returns the setup in a link, or null when it isn't a whole, valid one.
  function decodeSetup(code) {
    try {
      const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
      const setup = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
      const valid = [setup.sites, setup.tpl].every((x) => typeof x === 'string' && x.length <= MAX_LINK_TEXT);
      return valid && setup.sites.trim() && parseTemplates(setup.tpl).length ? setup : null;
    } catch {
      return null;
    }
  }

  const savedSetup = () => ({
    sites: store.get('sites', defaults.sites),
    tpl: store.get('tpl', defaults.tpl),
  });

  function hasUnsavedSetup() {
    const { sites: savedSites, tpl } = savedSetup();
    return $('sitesTxt').value.trim() !== savedSites.trim() || $('tplTxt').value.trim() !== tpl.trim();
  }

  $('share').addEventListener('click', () => {
    const setup = savedSetup();
    if (hasUnsavedSetup()) {
      say(t('shareUnsaved'), true);
      return;
    }
    if (setup.sites.length + setup.tpl.length > MAX_LINK_TEXT) {
      say(t('shareTooLong'), true);
      return;
    }
    const link = location.origin + location.pathname + '#setup=' + encodeSetup(setup);
    const byHand = () => say(t('shareManual') + link);
    if (!navigator.clipboard) byHand();
    else navigator.clipboard.writeText(link).then(() => say(t('shared')), byHand);
  });

  let offered = null;

  function showOffer() {
    const siteCount = offered.sites.split('\n').filter((line) => line.trim()).length;
    $('offerText').textContent = t('offer').replace(
      '{what}',
      loadedSummary(siteCount, parseTemplates(offered.tpl).length),
    );
    $('offer').hidden = false;
  }

  function closeOffer() {
    offered = null;
    $('offer').hidden = true;
  }

  function readSetupLink() {
    if (!location.hash.startsWith('#setup=')) return;
    const hash = location.hash;
    history.replaceState(null, '', location.pathname + location.search);
    offerSetup(hash);
  }

  // Nothing changes until the person says yes: a link can come from anyone.
  function offerSetup(link) {
    const match = /#setup=([\w-]+)/.exec(link);
    offered = match && decodeSetup(match[1]);
    if (!offered) {
      say(t('offerBad'), true);
      return;
    }
    selectTab(tabs[0], false);
    showIntro(false);
    showOffer();
    window.scrollTo(0, 0);
    $('offerYes').focus();
  }
  window.addEventListener('hashchange', readSetupLink);

  $('paste').addEventListener('submit', (e) => {
    e.preventDefault();
    if (hasUnsavedSetup()) {
      say(t('pasteUnsaved'), true);
      return;
    }
    const link = $('pasted').value;
    $('pasted').value = '';
    offerSetup(link);
  });

  $('offerYes').addEventListener('click', () => {
    store.set('sites', offered.sites.trim());
    store.set('tpl', offered.tpl.trim());
    store.set('intro', 'hidden');
    closeOffer();
    refreshPickers();
    say(t(current ? 'offerNext' : 'offerDone'));
    if (!current) $('site').focus();
  });
  $('offerNo').addEventListener('click', closeOffer);

  /* ---------- setup: import sites and checklists from an Excel or CSV file ---------- */

  // One row per checklist item. A row with only a site adds a site, and a blank
  // checklist cell continues the checklist above (as in a sheet with merged cells).
  const MAX_CSV_BYTES = 1024 * 1024;
  const MAX_CSV_ROWS = 5000;
  const MAX_CSV_CELL = 500;
  // Header names in English and French, compared without case or accents.
  const CSV_COLUMNS = {
    site: ['site', 'sites', 'location', 'lieu', 'emplacement'],
    checklist: ['checklist', 'checklists', 'list', 'liste', 'liste de controle', 'nom de la liste'],
    item: ['item', 'items', 'task', 'step', 'element', 'elements', 'tache', 'etape'],
    photo: ['photo', 'photo required', 'photo obligatoire', 'photo requise'],
  };
  const YES = new Set(['yes', 'y', 'oui', 'o', 'true', 'vrai', '1', 'x', '*']);

  const fold = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();

  // Excel saves "CSV UTF-8", plain "CSV" in the Windows-1252 code page, or "Unicode text"
  // in UTF-16: accents survive all three.
  function decodeCsv(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return new TextDecoder('windows-1252').decode(bytes);
    }
  }

  // The separator used most in the header line: comma, semicolon (French-language Excel) or tab.
  function guessDelimiter(text) {
    const header = text.split(/\r\n|\r|\n/, 1)[0];
    const counts = [',', ';', '\t'].map((d) => [d, header.split(d).length]);
    return counts.reduce((best, next) => (next[1] > best[1] ? next : best))[0];
  }

  // RFC 4180 with any line ending. Stops after MAX_CSV_ROWS + 2 rows: the caller then refuses the file.
  function parseCsv(text, delimiter) {
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length && rows.length <= MAX_CSV_ROWS + 1; i += 1) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else if (c === '"' && cell.trim() === '') {
        cell = '';
        quoted = true;
      } else if (c === delimiter) {
        row.push(cell);
        cell = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) rows.push([...row, cell]);
    return rows;
  }

  // Excel files are zip archives. Their reader loads only when one is picked; the offline cache has it.
  async function readRows(buffer) {
    const bytes = new Uint8Array(buffer);
    const { isZip, isOldExcel, readWorkbook } = await import('./xlsx.js');
    if (isOldExcel(bytes)) throw new Error('old-excel');
    if (!isZip(bytes)) {
      const text = decodeCsv(buffer);
      return parseCsv(text, guessDelimiter(text));
    }
    const sheets = await readWorkbook(bytes);
    // The first sheet with the right columns, or the first one so the message can say what is missing.
    const fits = sheets.find((sheet) => setupFromRows(sheet.records));
    return (fits || sheets[0] || { records: [] }).records;
  }

  // Turns parsed rows into sites and checklists, or null when the header names no known column.
  function setupFromRows(rows) {
    const header = (rows[0] || []).map(fold);
    const col = {};
    Object.entries(CSV_COLUMNS).forEach(([key, names]) => {
      col[key] = header.findIndex((h) => names.includes(h));
    });
    // Items need a checklist to belong to, so an item column without one is refused too.
    if (col.site < 0 && (col.checklist < 0 || col.item < 0)) return null;
    if (col.item >= 0 && col.checklist < 0) return null;
    // Cells become single lines, because the Setup text format is line based.
    const cellAt = (row, i) =>
      i < 0
        ? ''
        : String(row[i] || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, MAX_CSV_CELL);
    const sites = [];
    const lists = new Map();
    let list = '';
    rows.slice(1).forEach((row) => {
      const site = cellAt(row, col.site);
      if (site && !sites.includes(site)) sites.push(site);
      list = cellAt(row, col.checklist) || list;
      const raw = cellAt(row, col.item);
      const text = raw.replace(/^\*\s*/, '');
      if (!list || col.item < 0 || !text) return;
      const photo = raw.startsWith('*') || YES.has(fold(cellAt(row, col.photo)));
      if (!lists.has(list)) lists.set(list, []);
      lists.get(list).push((photo ? '*' : '') + text);
    });
    return { sites, lists };
  }

  // "2 sites and 1 checklist", leaving out a part the file did not have.
  function loadedSummary(siteCount, listCount) {
    const count = (n, one, many) => (n === 1 ? t(one) : t(many).replace('{n}', n));
    return [
      siteCount ? count(siteCount, 'oneSite', 'manySites') : '',
      listCount ? count(listCount, 'oneList', 'manyLists') : '',
    ]
      .filter(Boolean)
      .join(t('csvAnd'));
  }

  // Counts the files chosen: a slow one must not replace the result of a file chosen after it.
  let imports = 0;

  $('csvFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    // Clear the picker now, so choosing the same file again always fires a change.
    e.target.value = '';
    if (!file) return;
    const turn = ++imports;
    if (file.size > MAX_CSV_BYTES) {
      say(t('csvTooBig'), true);
      return;
    }
    file
      .arrayBuffer()
      .then(async (buffer) => {
        const rows = await readRows(buffer);
        if (turn !== imports) return;
        if (rows.length > MAX_CSV_ROWS + 1) {
          say(t('csvTooBig'), true);
          return;
        }
        const setup = setupFromRows(rows);
        if (!setup) {
          say(t('csvNoColumns'), true);
          return;
        }
        if (!setup.sites.length && !setup.lists.size) {
          say(t('csvEmpty'), true);
          return;
        }
        // Only the boxes are filled: nothing is stored until the manager checks them and saves.
        if (setup.sites.length) $('sitesTxt').value = setup.sites.join('\n');
        if (setup.lists.size) {
          $('tplTxt').value = Array.from(setup.lists, ([name, items]) => [name, ...items].join('\n')).join(
            '\n\n',
          );
        }
        renderPreview();
        say(t('csvLoaded').replace('{what}', loadedSummary(setup.sites.length, setup.lists.size)));
      })
      .catch(() => {
        if (turn === imports) say(t('csvUnreadable'), true);
      });
  });

  // The sample follows the language on screen; French uses semicolons, as French-language Excel does.
  $('sampleCsv').addEventListener('click', () => {
    const fr = lang === 'fr';
    const lines = sampleRows().map((cells) => cells.map(csvCell).join(fr ? ';' : ','));
    download(
      fr ? 'fieldcheck-exemple.csv' : 'fieldcheck-sample.csv',
      '\ufeff' + lines.join('\r\n'),
      'text/csv',
    );
  });

  /* ---------- start ---------- */

  showConnection();
  refreshPickers();
  showIntro(isNew());
  // A device used only to import backups has none of those settings, but it isn't new either.
  allRuns().then(
    (runs) => runs.length && isNew() && showIntro(false),
    () => {},
  );
  applyLang();
  selectTab(tabs[0], false);
  readSetupLink();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // The page opens from the offline copy, so after a release it shows the old version until the next
    // visit. When the new version takes over: refresh if nothing has been touched, otherwise offer it.
    let updating = Boolean(navigator.serviceWorker.controller);
    let touched = location.hash !== '' || Boolean(offered);
    ['pointerdown', 'keydown'].forEach((type) =>
      addEventListener(type, () => (touched = true), { once: true, capture: true }),
    );
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!updating) {
        updating = true; // First visit: the app has just been saved for offline use.
      } else if (touched || offered) {
        $('update').hidden = false;
      } else {
        location.reload();
      }
    });
    $('updateNow').addEventListener('click', () => location.reload());
    navigator.serviceWorker.register('sw.js').catch(() => {
      // Offline mode is a bonus; the app still works online without it.
    });
  }
})();
