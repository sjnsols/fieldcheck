/*
 * FieldCheck: offline checklists for field crews. MIT license.
 *
 * Everything stays on the device: settings in localStorage, completed
 * checklists (with resized photos) in IndexedDB. The app makes no network
 * calls. The Content-Security-Policy in index.html blocks outside code, except
 * the demo site's cookieless page counter (Cloudflare Web Analytics).
 */
(function () {
  'use strict';

  const I18N = {
    en: {
      tabCrew: 'Crew',
      tabManager: 'Manager',
      tabSetup: 'Setup',
      offline: 'Offline: everything is saved on this device.',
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
        'One site per line. A checklist is a name on the first line, then one item per line. Separate checklists with a blank line. Start an item with * to require a photo.',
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
      needPhoto: 'This item needs a photo: ',
      imported: 'Imported: ',
      skipped: ' (skipped, not valid: ',
      badFile: 'That file is not a FieldCheck backup.',
      noSetup: 'Add at least one site and one checklist in Setup first.',
      storageError: 'This browser blocked local storage, so checklists cannot be saved here.',
      photoError: 'That photo could not be read. Try another one.',
      importCsv: 'Import a CSV file',
      sampleCsv: 'Download a sample CSV',
      csvHelp:
        'Or import them from a spreadsheet: one row per checklist item, with the columns site, checklist, item and photo (yes or no). Commas or semicolons both work. The import fills the boxes below; check them, then Save.',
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
      csvUnreadable: 'That file could not be read.',
    },
    fr: {
      tabCrew: 'Équipe',
      tabManager: 'Gestion',
      tabSetup: 'Réglages',
      offline: 'Hors ligne : tout est enregistré sur cet appareil.',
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
        'Un site par ligne. Une liste commence par son nom sur la première ligne, puis un élément par ligne. Séparez les listes par une ligne vide. Commencez un élément par * pour exiger une photo.',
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
      needPhoto: 'Cet élément exige une photo : ',
      imported: 'Importé : ',
      skipped: ' (ignorés, non valides : ',
      badFile: "Ce fichier n'est pas une sauvegarde FieldCheck.",
      noSetup: "Ajoutez d'abord au moins un site et une liste dans Réglages.",
      storageError:
        'Ce navigateur bloque le stockage local : les listes ne peuvent pas être enregistrées ici.',
      photoError: 'Cette photo ne peut pas être lue. Essayez-en une autre.',
      importCsv: 'Importer un fichier CSV',
      sampleCsv: 'Télécharger un exemple de fichier CSV',
      csvHelp:
        "Vous pouvez aussi les importer à partir d'un tableur : une ligne par élément de liste, avec les colonnes site, liste, élément et photo (oui ou non). La virgule et le point-virgule fonctionnent tous les deux. L'importation remplit les champs ci-dessous; vérifiez-les, puis enregistrez.",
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
      csvUnreadable: 'Ce fichier ne peut pas être lu.',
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

  let lang = store.get('lang', (navigator.language || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en');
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
          name: lines[0],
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
    document.querySelectorAll('input[data-item]').forEach((input) => {
      input.setAttribute('aria-label', t('photo') + ': ' + input.dataset.item);
    });
    disarmCancel();
    renderManager();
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
    if (tab.dataset.view === 'manager') renderManager();
    if (tab.dataset.view === 'setup') {
      $('sitesTxt').value = sites().join('\n');
      $('tplTxt').value = store.get('tpl', defaults.tpl);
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

  /* ---------- crew flow ---------- */

  let current = null;

  function showStart() {
    current = null;
    $('run').hidden = true;
    $('start').hidden = false;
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
      items: tpl.items.map((x) => ({ text: x.text, needPhoto: x.photo, done: false, photo: null })),
    };
    $('runTitle').textContent = tpl.name;
    $('runMeta').textContent = current.site + ' · ' + current.who;
    $('items').replaceChildren(...current.items.map(itemRow));
    $('notes').value = '';
    $('start').hidden = true;
    $('run').hidden = false;
    $('done').hidden = true;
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
    fileInput.dataset.item = item.text;
    fileInput.setAttribute('aria-label', t('photo') + ': ' + item.text);
    checkbox.addEventListener('change', () => {
      item.done = checkbox.checked;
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
        })
        .catch(() => say(t('photoError'), true));
    });
    return li;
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
    current.notes = $('notes').value.trim();
    current.finished = new Date().toISOString();
    putRun(current)
      .then(() => {
        showStart();
        $('done').hidden = false;
      })
      .catch(() => say(t('storageError'), true));
  });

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

  // Small DOM helper: builds elements from text only, never from HTML strings.
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    children.filter((c) => c != null).forEach((c) => node.append(c));
    return node;
  }

  function stat(label, value) {
    return el(
      'div',
      { className: 'stat' },
      el('span', { className: 'muted' }, label),
      el('b', {}, String(value)),
    );
  }

  function runEntry(run) {
    const done = run.items.filter((i) => i.done).length;
    const complete = done === run.items.length;
    const items = run.items.map((i) =>
      el(
        'li',
        {},
        (i.done ? '✅ ' : '⬜ ') + i.text,
        i.photo ? el('br', {}) : null,
        i.photo ? el('img', { src: i.photo, alt: i.text }) : null,
      ),
    );
    return el(
      'li',
      {},
      el(
        'div',
        { className: 'top' },
        el('span', {}, run.site + ' · ' + run.checklist),
        el('span', { className: complete ? 'badge full' : 'badge' }, done + '/' + run.items.length),
      ),
      el('div', { className: 'muted small' }, formatDate(run.finished) + ' · ' + t('by') + ' ' + run.who),
      el(
        'details',
        {},
        el('summary', { className: 'small' }, t('checklist')),
        el('ul', {}, ...items),
        run.notes ? el('p', {}, run.notes) : null,
      ),
    );
  }

  function renderManager() {
    return allRuns()
      .then((runs) => {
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
        );
        $('list').replaceChildren(
          ...(rows.length ? rows.map(runEntry) : [el('li', { className: 'muted' }, t('none'))]),
        );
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
      const lines = [['finished', 'site', 'checklist', 'crew', 'item', 'done', 'photo', 'notes'].join(',')];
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
        photo: isText(i.photo, MAX_PHOTO_CHARS) && PHOTO_RE.test(i.photo) ? i.photo : null,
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
    $('saveSetup').textContent = t('savedSetup');
    setTimeout(() => {
      $('saveSetup').textContent = t('save');
    }, 1500);
  });

  /* ---------- setup: import sites and checklists from a CSV file ---------- */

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

  $('csvFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    // Clear the picker now, so choosing the same file again always fires a change.
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      say(t('csvTooBig'), true);
      return;
    }
    file.arrayBuffer().then(
      (buffer) => {
        const text = decodeCsv(buffer);
        const rows = parseCsv(text, guessDelimiter(text));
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
        say(t('csvLoaded').replace('{what}', loadedSummary(setup.sites.length, setup.lists.size)));
      },
      () => say(t('csvUnreadable'), true),
    );
  });

  // The sample follows the language on screen; French uses semicolons, as French-language Excel does.
  $('sampleCsv').addEventListener('click', () => {
    const fr = lang === 'fr';
    const sample = DEFAULTS[lang];
    const row = (cells) => cells.map(csvCell).join(fr ? ';' : ',');
    const yesNo = fr ? ['non', 'oui'] : ['no', 'yes'];
    const lines = [row(fr ? ['site', 'liste', 'élément', 'photo'] : ['site', 'checklist', 'item', 'photo'])];
    sample.sites.split('\n').forEach((site) => lines.push(row([site, '', '', ''])));
    parseTemplates(sample.tpl).forEach((tpl) =>
      tpl.items.forEach((item) => lines.push(row(['', tpl.name, item.text, yesNo[Number(item.photo)]]))),
    );
    download(
      fr ? 'fieldcheck-exemple.csv' : 'fieldcheck-sample.csv',
      '\ufeff' + lines.join('\r\n'),
      'text/csv',
    );
  });

  /* ---------- start ---------- */

  showConnection();
  refreshPickers();
  applyLang();
  selectTab(tabs[0], false);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {
      // Offline mode is a bonus; the app still works online without it.
    });
  }
})();
