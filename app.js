/* FieldCheck: offline checklists for field crews. MIT license.
   Everything stays on the device: settings in localStorage, completed
   checklists (with resized photos) in IndexedDB. No network calls. */
(function () {
  'use strict';

  var I18N = {
    en: {
      tabCrew: 'Crew', tabManager: 'Manager', tabSetup: 'Setup',
      offline: 'Offline: everything is saved on this device.',
      crewTitle: 'Start a checklist', site: 'Site', checklist: 'Checklist', crewName: 'Your name',
      begin: 'Begin', notes: 'Notes', cancel: 'Cancel', submit: 'Submit', photo: 'Photo',
      saved: 'Saved. You can close the app; it works offline.',
      mgrTitle: 'Completed checklists', all: 'All', from: 'From', to: 'To',
      exportCsv: 'Export CSV', exportJson: 'Export backup', importJson: 'Import backup',
      setupTitle: 'Sites and checklists',
      setupHelp: 'One site per line. A checklist is a name on the first line, then one item per line. Separate checklists with a blank line. Start an item with * to require a photo.',
      sites: 'Sites', checklists: 'Checklists', save: 'Save', savedSetup: 'Saved.',
      about: 'Free and open source (MIT). Data stays on this device: nothing is sent anywhere.',
      stRuns: 'Checklists', stComplete: 'Fully complete', stItems: 'Items done', stSites: 'Sites visited',
      by: 'by', none: 'Nothing yet for these filters.', needPhoto: 'This item needs a photo: ',
      imported: 'Imported: ', badFile: 'That file is not a FieldCheck backup.',
      confirmCancel: 'Discard this checklist?'
    },
    fr: {
      tabCrew: 'Équipe', tabManager: 'Gestion', tabSetup: 'Réglages',
      offline: 'Hors ligne : tout est enregistré sur cet appareil.',
      crewTitle: 'Commencer une liste', site: 'Site', checklist: 'Liste', crewName: 'Votre nom',
      begin: 'Commencer', notes: 'Notes', cancel: 'Annuler', submit: 'Envoyer', photo: 'Photo',
      saved: "Enregistré. Vous pouvez fermer l'appli : elle fonctionne hors ligne.",
      mgrTitle: 'Listes remplies', all: 'Tous', from: 'Du', to: 'Au',
      exportCsv: 'Exporter en CSV', exportJson: 'Exporter une sauvegarde', importJson: 'Importer une sauvegarde',
      setupTitle: 'Sites et listes',
      setupHelp: "Un site par ligne. Une liste commence par son nom sur la première ligne, puis un élément par ligne. Séparez les listes par une ligne vide. Commencez un élément par * pour exiger une photo.",
      sites: 'Sites', checklists: 'Listes', save: 'Enregistrer', savedSetup: 'Enregistré.',
      about: "Gratuit et libre (MIT). Les données restent sur cet appareil : rien n'est envoyé.",
      stRuns: 'Listes', stComplete: 'Complètes', stItems: 'Éléments faits', stSites: 'Sites visités',
      by: 'par', none: 'Rien pour ces filtres.', needPhoto: 'Cet élément exige une photo : ',
      imported: 'Importé : ', badFile: "Ce fichier n'est pas une sauvegarde FieldCheck.",
      confirmCancel: 'Abandonner cette liste?'
    }
  };

  var DEFAULT_SITES = 'Head office\nWarehouse A\nClient site 12';
  var DEFAULT_TPL = 'Opening inspection\nLights and alarms checked\nFloors clear and dry\n*Entrance photographed\nSupplies restocked\n\nWeekly safety check\nFire extinguishers in place\nExits unblocked\n*Any damage photographed\nFirst-aid kit complete';

  var DEFAULT_SITES_FR = 'Siège social\nEntrepôt A\nSite client 12';
  var DEFAULT_TPL_FR = "Inspection d'ouverture\nÉclairage et alarmes vérifiés\nPlanchers dégagés et secs\n*Entrée photographiée\nFournitures réapprovisionnées\n\nVérification de sécurité hebdomadaire\nExtincteurs en place\nSorties dégagées\n*Dommages photographiés\nTrousse de premiers soins complète";
  var $ = function (id) { return document.getElementById(id); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('fieldcheck-' + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('fieldcheck-' + k, v); } catch (e) {} }
  };
  var lang = store.get('lang', (navigator.language || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en');
  if (lang === 'fr') { DEFAULT_SITES = DEFAULT_SITES_FR; DEFAULT_TPL = DEFAULT_TPL_FR; }
  var t = function (k) { return I18N[lang][k] || I18N.en[k] || k; };

  /* ---------- IndexedDB ---------- */
  var dbp = new Promise(function (resolve, reject) {
    var r = indexedDB.open('fieldcheck', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('runs', { keyPath: 'id' }); };
    r.onsuccess = function () { resolve(r.result); };
    r.onerror = function () { reject(r.error); };
  });
  function tx(mode, fn) {
    return dbp.then(function (db) {
      return new Promise(function (resolve, reject) {
        var s = db.transaction('runs', mode).objectStore('runs');
        var req = fn(s);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }
  var putRun = function (run) { return tx('readwrite', function (s) { return s.put(run); }); };
  var allRuns = function () { return tx('readonly', function (s) { return s.getAll(); }); };

  /* ---------- settings ---------- */
  function sites() { return store.get('sites', DEFAULT_SITES).split('\n').map(function (s) { return s.trim(); }).filter(Boolean); }
  function templates() {
    return store.get('tpl', DEFAULT_TPL).split(/\n\s*\n/).map(function (block) {
      var lines = block.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      return { name: lines[0], items: lines.slice(1).map(function (l) { return { text: l.replace(/^\*\s*/, ''), photo: l.charAt(0) === '*' }; }) };
    }).filter(function (x) { return x.name && x.items.length; });
  }

  /* ---------- i18n + chrome ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    $('lang').textContent = lang === 'en' ? 'FR' : 'EN';
    $('lang').setAttribute('aria-label', lang === 'en' ? 'Français' : 'English');
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    renderManager();
  }
  $('lang').addEventListener('click', function () { lang = lang === 'en' ? 'fr' : 'en'; store.set('lang', lang); applyLang(); });

  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.tabs button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.view').forEach(function (v) { v.hidden = v.id !== b.dataset.view; });
      if (b.dataset.view === 'manager') renderManager();
      if (b.dataset.view === 'setup') { $('sitesTxt').value = sites().join('\n'); $('tplTxt').value = store.get('tpl', DEFAULT_TPL); }
    });
  });

  function online() { $('offline').hidden = navigator.onLine; }
  window.addEventListener('online', online); window.addEventListener('offline', online); online();

  function fill(sel, values, keepFirst) {
    var first = keepFirst ? sel.options[0] : null;
    sel.innerHTML = '';
    if (first) sel.appendChild(first);
    values.forEach(function (v, i) { var o = document.createElement('option'); o.value = typeof v === 'string' ? v : i; o.textContent = typeof v === 'string' ? v : v.name; sel.appendChild(o); });
  }
  function refreshPickers() { fill($('site'), sites()); fill($('tpl'), templates()); $('who').value = store.get('who', ''); }

  /* ---------- crew flow ---------- */
  var current = null;
  $('start').addEventListener('submit', function (e) {
    e.preventDefault();
    var tpl = templates()[+$('tpl').value];
    store.set('who', $('who').value.trim());
    current = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), site: $('site').value,
      checklist: tpl.name, who: $('who').value.trim(), started: new Date().toISOString(),
      items: tpl.items.map(function (x) { return { text: x.text, needPhoto: x.photo, done: false, photo: null }; }) };
    $('runTitle').textContent = tpl.name;
    $('runMeta').textContent = current.site + ' · ' + current.who;
    var ol = $('items'); ol.innerHTML = '';
    current.items.forEach(function (it, i) {
      var li = $('itemTpl').content.firstElementChild.cloneNode(true);
      li.classList.toggle('need', it.needPhoto);
      li.querySelector('.txt').textContent = it.text;
      li.querySelector('[data-i18n]').textContent = t('photo');
      li.querySelector('input[type=checkbox]').addEventListener('change', function (ev) { it.done = ev.target.checked; });
      li.querySelector('input[type=file]').addEventListener('change', function (ev) {
        var f = ev.target.files[0]; if (!f) return;
        shrink(f).then(function (url) { it.photo = url; var img = li.querySelector('.thumb'); img.src = url; img.hidden = false; img.alt = it.text; });
      });
      ol.appendChild(li);
    });
    $('notes').value = '';
    $('start').hidden = true; $('run').hidden = false; $('done').hidden = true;
  });
  $('cancel').addEventListener('click', function () {
    if (!confirm(t('confirmCancel'))) return;
    current = null; $('run').hidden = true; $('start').hidden = false;
  });
  $('run').addEventListener('submit', function (e) {
    e.preventDefault();
    var missing = current.items.filter(function (it) { return it.done && it.needPhoto && !it.photo; });
    if (missing.length) { alert(t('needPhoto') + missing[0].text); return; }
    current.notes = $('notes').value.trim();
    current.finished = new Date().toISOString();
    putRun(current).then(function () {
      current = null; $('run').hidden = true; $('start').hidden = false; $('done').hidden = false;
    });
  });

  // Resize photos to at most 1280 px so months of checklists fit on a phone.
  function shrink(file) {
    return new Promise(function (resolve) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1280 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.75));
      };
      img.src = url;
    });
  }

  /* ---------- manager ---------- */
  function filtered(runs) {
    var s = $('fSite').value, from = $('fFrom').value, to = $('fTo').value;
    return runs.filter(function (r) {
      var d = r.finished.slice(0, 10);
      return (!s || r.site === s) && (!from || d >= from) && (!to || d <= to);
    }).sort(function (a, b) { return b.finished.localeCompare(a.finished); });
  }
  function fmt(iso) { return new Date(iso).toLocaleString(lang === 'fr' ? 'fr-CA' : 'en-CA', { dateStyle: 'medium', timeStyle: 'short' }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function renderManager() {
    return allRuns().then(function (runs) {
      var keep = $('fSite').value;
      fill($('fSite'), Array.from(new Set(runs.map(function (r) { return r.site; }))).sort(), true);
      $('fSite').value = keep;
      var rows = filtered(runs);
      var done = 0, total = 0, full = 0;
      rows.forEach(function (r) { var d = r.items.filter(function (i) { return i.done; }).length; done += d; total += r.items.length; if (d === r.items.length) full++; });
      $('stats').innerHTML = [[t('stRuns'), rows.length], [t('stComplete'), rows.length ? Math.round(100 * full / rows.length) + '%' : '–'],
        [t('stItems'), total ? Math.round(100 * done / total) + '%' : '–'], [t('stSites'), new Set(rows.map(function (r) { return r.site; })).size]]
        .map(function (x) { return '<div class="stat"><span class="muted">' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('');
      $('list').innerHTML = rows.length ? rows.map(function (r) {
        var d = r.items.filter(function (i) { return i.done; }).length;
        return '<li><div class="top"><span>' + esc(r.site) + ' · ' + esc(r.checklist) + '</span><span class="badge' + (d === r.items.length ? ' full' : '') + '">' + d + '/' + r.items.length + '</span></div>' +
          '<div class="muted small">' + esc(fmt(r.finished)) + ' · ' + t('by') + ' ' + esc(r.who) + '</div>' +
          '<details><summary class="small">' + esc(t('checklist')) + '</summary><ul>' + r.items.map(function (i) {
            return '<li>' + (i.done ? '✅ ' : '⬜ ') + esc(i.text) + (i.photo ? '<br><img src="' + i.photo + '" alt="' + esc(i.text) + '">' : '') + '</li>';
          }).join('') + '</ul>' + (r.notes ? '<p>' + esc(r.notes) + '</p>' : '') + '</details></li>';
      }).join('') : '<li class="muted">' + esc(t('none')) + '</li>';
      return rows;
    });
  }
  ['fSite', 'fFrom', 'fTo'].forEach(function (id) { $(id).addEventListener('change', renderManager); });

  function download(name, text, type) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }
  $('csv').addEventListener('click', function () {
    renderManager().then(function (rows) {
      var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
      var lines = [['finished', 'site', 'checklist', 'crew', 'item', 'done', 'photo', 'notes'].join(',')];
      rows.forEach(function (r) { r.items.forEach(function (i) { lines.push([r.finished, r.site, r.checklist, r.who, i.text, i.done ? 'yes' : 'no', i.photo ? 'yes' : 'no', r.notes].map(q).join(',')); }); });
      download('fieldcheck-' + new Date().toISOString().slice(0, 10) + '.csv', '﻿' + lines.join('\r\n'), 'text/csv');
    });
  });
  $('json').addEventListener('click', function () {
    allRuns().then(function (runs) {
      download('fieldcheck-backup-' + new Date().toISOString().slice(0, 10) + '.json',
        JSON.stringify({ app: 'fieldcheck', version: 1, sites: store.get('sites', DEFAULT_SITES), templates: store.get('tpl', DEFAULT_TPL), runs: runs }), 'application/json');
    });
  });
  $('importFile').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var data; try { data = JSON.parse(txt); } catch (err) { data = null; }
      if (!data || data.app !== 'fieldcheck' || !Array.isArray(data.runs)) { alert(t('badFile')); return; }
      Promise.all(data.runs.map(putRun)).then(function () { alert(t('imported') + data.runs.length); renderManager(); });
    });
    e.target.value = '';
  });

  /* ---------- setup ---------- */
  $('saveSetup').addEventListener('click', function () {
    store.set('sites', $('sitesTxt').value.trim() || DEFAULT_SITES);
    store.set('tpl', $('tplTxt').value.trim() || DEFAULT_TPL);
    refreshPickers();
    $('saveSetup').textContent = t('savedSetup');
    setTimeout(function () { $('saveSetup').textContent = t('save'); }, 1500);
  });

  refreshPickers();
  applyLang();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
})();
