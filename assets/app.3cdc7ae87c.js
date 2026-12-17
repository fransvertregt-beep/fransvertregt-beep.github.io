(()=>{"use strict";
// Sjablonen voor hoesjes en albumkaartjes. Dit bestand wordt door de build gebruikt én in de
// browser geladen, zodat een kaartje er overal precies hetzelfde uitziet.
// Een album is hier: {id, slug, artist, as (artiest-slug), album, year, label, ls (label-slug),
//   w (wereld 0-12), core, cv (0 of [breedte, hoogte]), sp, yt (directe links of '')}
const T = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const enc = encodeURIComponent;
  const q = (x) => x.artist + ' ' + x.album;
  const name = (x) => esc(x.artist + ' · ' + x.album);

  // size: 250 of 500. eager: direct laden (bovenaan de pagina) in plaats van pas bij scrollen.
  function cover(x, size = 250, eager = false) {
    if (!x.cv) return `<span class="cv cv-n w${x.w}"><b>${name(x)}</b><i>Graphic tile · not original artwork</i></span>`;
    const w = Math.min(size, x.cv[0]);
    const h = Math.round((x.cv[1] * w) / x.cv[0]);
    const src = size === 500
      ? `src="/covers/500/${x.id}.webp" srcset="/covers/250/${x.id}.webp 250w, /covers/500/${x.id}.webp 500w" sizes="(max-width:720px) 90vw, 340px"`
      : `src="/covers/250/${x.id}.webp"`;
    return `<span class="cv"><img ${src} width="${w}" height="${h}" alt="Cover: ${name(x)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></span>`;
  }

  const spotify = (x, long) => x.sp
    ? `<a class="sp" href="${esc(x.sp)}" target="_blank" rel="noopener noreferrer">${long ? 'Listen on Spotify' : 'Spotify'}</a>`
    : `<a class="sp" href="https://open.spotify.com/search/${enc(q(x))}" target="_blank" rel="noopener noreferrer">${long ? 'Find on Spotify' : 'Spotify'}</a>`;
  const youtube = (x, long) => x.yt
    ? `<a class="yt" href="${esc(x.yt)}" target="_blank" rel="noopener noreferrer">${long ? 'Listen on YouTube' : 'YouTube'}</a>`
    : `<a class="yt" href="https://www.youtube.com/results?search_query=${enc(q(x))}" target="_blank" rel="noopener noreferrer">${long ? 'Find on YouTube' : 'YouTube'}</a>`;

  const artist = (x) => (x.as ? `<a href="/artists/${x.as}/">${esc(x.artist)}</a>` : esc(x.artist));
  const label = (x) => (!x.label ? '' : x.ls ? `<a href="/labels/${x.ls}/">${esc(x.label)}</a>` : esc(x.label));
  const meta = (x) => [x.year ? esc(x.year) : 'Year unknown', label(x)].filter(Boolean).join(' · ');

  // Het standaardkaartje in alle overzichten.
  function card(x, note) {
    return `<article class="card" data-id="${x.id}" data-y="${esc(String(x.year || '').slice(0, 4))}">`
      + `<a class="card-a" href="/albums/${x.slug}/">${cover(x)}<h3>${esc(x.album)}</h3></a>`
      + `<p class="card-by">${artist(x)}${x.core ? ' <em class="ess">Essential</em>' : ''}</p>`
      + `<p class="card-m">${meta(x)}</p>`
      + (note ? `<p class="card-n">${esc(note)}</p>` : '')
      + `<p class="card-x">${spotify(x)}${youtube(x)}</p>`
      + `<span class="marks" data-m="${x.id}"></span></article>`;
  }

  // Alleen het hoesje, als tegel in een wand.
  const tile = (x) => `<a class="tile" href="/albums/${x.slug}/" title="${name(x)}">${cover(x)}</a>`;

  return { esc, enc, q, cover, spotify, youtube, artist, label, meta, card, tile };
})();

// Het script voor de bezoeker. De build zet de sjablonen uit tpl.js (T) hierboven en pakt alles in één functie.
// Bezoekersgegevens blijven in de browser, onder dezelfde sleutels als de oude site, zodat niemand iets kwijtraakt.

const INDEX_URL = '/data/index.ad390f1671.json';
const ROUTES = {"home":"/","worldsOverview":"/encyclopedia/","borderlands17":"/borderlands/","imaginary":"/atlas/","register":"/catalogue/","artists":"/artists/","labels":"/labels/","photo8":"/picture-encyclopedia/","core":"/essentials/","forgotten":"/overlooked-gems/","pioneers":"/pioneers/","tree":"/family-tree/","time":"/time-machine/","shop":"/shop/","cabinet":"/listening-compass/","night13":"/evening/","twins":"/kindred-spirits/","weekly":"/label-of-the-week/","evening":"/evening-album/","magazine13":"/magazine/","museum":"/museum/","museumBeyondShop":"/museum/beyond-the-record-shop/","rarities":"/cabinet-of-curiosities/","artwork":"/album-artwork/","journal":"/archive/","yearbook":"/yearbook/","explore":"/discover/","manifestoPublic":"/manifesto/","archiveIndex13":"/archive-information/","sources":"/sources/","editorialPublic":"/editorial/","wisUpdates":"/whats-new/","archaeology":"/archaeology/","listening":"/listening-room/","salon":"/salon/","instruments":"/museum/"};
const BUILD_DATE = '2026-12-17';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const esc = T.esc;
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const fold = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, one) => `${n.toLocaleString('en-GB')} ${one}${n === 1 ? '' : 's'}`;

// ---- opslag in de browser ------------------------------------------------------------------
const store = {
  read(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } },
  write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  raw(k) { try { return localStorage.getItem(k); } catch { return null; } },
  rawSet(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const K = { marks: 'beyond-relaxation-v1', disc: 'beyond-relaxation-discovery-v4', extra: 'beyond-relaxation-extra-v3', recent: 'iw-recent-20' };
let marks = store.read(K.marks, {});
if (!marks || typeof marks !== 'object' || Array.isArray(marks)) marks = {};
const d0 = store.read(K.disc, {}) || {};
let seen = Array.isArray(d0.history) ? d0.history : [];
let queue = Array.isArray(d0.queue) ? d0.queue : [];
const saveMarks = () => store.write(K.marks, marks);
const saveDisc = () => store.write(K.disc, { history: seen, queue });
const has = (id, k) => !!marks[id]?.[k];
const rec = (id) => (marks[id] ??= {});

// ---- data en tijd --------------------------------------------------------------------------
function amsterdamDate(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
const dayHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rotate = (list, offset, ok) => { for (let i = 0; i < list.length; i++) { const n = list[(((offset + i) % list.length) + list.length) % list.length]; if (ok(n)) return n; } return null; };
const mondayWeek = (s) => Math.floor((Date.parse(s + 'T00:00:00Z') + 259200000) / 604800000);
const dayNumber = (s) => Math.floor(Date.parse(s + 'T00:00:00Z') / 86400000);
const longDate = (s) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T12:00:00Z'));
const TODAY = amsterdamDate();

// ---- de index: alle albums compact, pas geladen als iemand zoekt, bladert of laat verrassen ----
let indexP = null;
function loadIndex() {
  return (indexP ||= fetch(INDEX_URL).then((r) => { if (!r.ok) throw new Error('index'); return r.json(); }).then((j) => {
    const X = { W: j.W, A: j.A, L: j.L, j, albums: [], byId: new Map(), byArtist: new Map() };
    for (const r of j.R) {
      const a = j.A[r[2]] || ['', '', 0];
      const l = r[5] >= 0 ? j.L[r[5]] : null;
      const p = j.P[r[0]];
      const x = { id: r[0], slug: r[1], ai: r[2], artist: a[0], as: a[1], sort: fold(a[3] || a[0]), album: r[3], year: r[4], li: r[5], label: l ? l[0] : '', ls: l ? l[1] : '', w: r[6], core: r[7] & 1, be: r[7] & 2, hasNote: r[7] & 4, cv: r[8] === 1 ? [500, 500] : r[8], sp: (p && p[0]) || '', yt: (p && p[1]) || '' };
      X.albums.push(x); X.byId.set(x.id, x);
      if (!X.byArtist.has(x.ai)) X.byArtist.set(x.ai, []);
      X.byArtist.get(x.ai).push(x);
    }
    return X;
  }).catch((e) => { indexP = null; throw e; }));
}
const yearOf = (x) => { const m = String(x.year || '').match(/\d{4}/); return m ? +m[0] : 0; };
const byArtist = (a, b) => a.sort.localeCompare(b.sort) || yearOf(a) - yearOf(b) || a.album.localeCompare(b.album);

// ---- bezoekmeting: dezelfde meldingen naar hetzelfde adres als de oude site ------------------------
const live = () => location.protocol === 'https:' && /^(www\.)?worldsinsound\.(com|nl)$/.test(location.hostname) && !/(?:^|; )iw_vo_exclude=1/.test(document.cookie) && navigator.globalPrivacyControl !== true && navigator.doNotTrack !== '1';
function send(event, item = '') {
  try {
    if (!live()) return;
    fetch('/observatory/index.php?collect=1', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, item: String(item).slice(0, 160) }), keepalive: true, credentials: 'same-origin', referrerPolicy: 'no-referrer' }).catch(() => {});
  } catch {}
}
const pageKind = (root.dataset.a || '').split('|');
function trackPage() {
  const [kind, ...rest] = pageKind; const item = rest.join('|');
  if (!kind) return;
  const view = kind === 'world' ? 'World: ' + item : kind === 'album' ? 'albumPublic' : kind === 'artist' ? 'artists' : kind === 'label' ? 'labels' : kind;
  let first = false;
  try { first = !sessionStorage.getItem('iw-vo'); sessionStorage.setItem('iw-vo', '1'); } catch {}
  if (first) {
    let ref = '';
    try { const u = new URL(document.referrer); if (u.hostname !== location.hostname) ref = u.hostname; } catch {}
    send('entry', ref || 'Direct / unknown'); send('landing', view);
  }
  send('page', view);
  if (kind === 'album' || kind === 'artist' || kind === 'label' || kind === 'world') send(kind, item);
  else if (['museum', 'salon', 'rarities', 'artwork', 'instruments', 'museumBeyondShop'].includes(kind)) send('museum', kind);
}
let searchTimer = 0, lastSearch = '', lastSearchAt = 0;
function trackSearch(q, total) {
  clearTimeout(searchTimer); q = String(q).trim(); if (q.length < 2) return;
  searchTimer = setTimeout(() => { const k = q.toLowerCase() + '|' + (total === 0); if (k === lastSearch && Date.now() - lastSearchAt < 15000) return; lastSearch = k; lastSearchAt = Date.now(); send(total === 0 ? 'search_empty' : 'search', q); }, 1100);
}
const SERVICES = ['spotify.com', 'youtube.com', 'youtu.be', 'bandcamp.com', 'music.apple.com', 'soundcloud.com', 'deezer.com', 'tidal.com', 'qobuz.com', 'music.amazon.com'];
function trackClick(e) {
  try {
    const a = e.target.closest('a,button'); if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href) {
      const h = new URL(href, location.href).hostname.toLowerCase();
      const service = SERVICES.find((s) => h === s || h.endsWith('.' + s));
      if (service) {
        send('listening', service);
        const host = a.closest('[data-album]');
        if (host) { const t = host.dataset.t || (pageKind[0] === 'album' ? pageKind.slice(1).join('|') : ''); if (t) send('listening_album', t); }
      }
      if (/support|donat|paypal|buymeacoffee|ko-fi/i.test(href + ' ' + a.textContent)) send('support', 'Link / button click');
    }
    if (a.closest('#daily')) send('feature', 'Album of the Day');
    if (a.closest('#artist-spotlight')) send('feature', 'Artist Spotlight');
  } catch {}
}

// ---- kleine hulpjes --------------------------------------------------------------------------
let toastTimer = 0;
function toast(text) {
  $('.toast')?.remove(); clearTimeout(toastTimer);
  const t = el(`<div class="toast" role="status">${esc(text)}</div>`); document.body.append(t);
  toastTimer = setTimeout(() => t.remove(), 2600);
}

// ---- weergave: nachtstand en boekstand ---------------------------------------------------------
function syncView() {
  const t = $('#theme'), b = $('#booknav');
  if (t) t.textContent = root.classList.contains('night') ? '☀ Day mode' : '☾ Night mode';
  if (b) b.textContent = root.classList.contains('bookmode') ? '❦ Exit book mode' : '❦ Book mode';
}
function initShell() {
  syncView();
  $('#theme')?.addEventListener('click', () => { store.rawSet('atlas-theme', root.classList.toggle('night') ? 'night' : 'day'); syncView(); });
  $('#booknav')?.addEventListener('click', () => { store.rawSet('imaginary-bookmode', root.classList.toggle('bookmode') ? '1' : '0'); syncView(); });
  $('#back')?.addEventListener('click', () => { let same = false; try { same = new URL(document.referrer).origin === location.origin; } catch {} if (same && history.length > 1) history.back(); else location.href = '/'; });
  const bar = $('.navbar'), menu = $('.menu-btn');
  menu?.addEventListener('click', () => menu.setAttribute('aria-expanded', String(bar.classList.toggle('open'))));
  const drops = $$('.ng, .viewset');
  for (const d of drops) d.addEventListener('toggle', () => { if (d.open) for (const o of drops) if (o !== d) o.open = false; });
  document.addEventListener('click', (e) => {
    for (const d of drops) if (d.open && !d.contains(e.target)) d.open = false;
    if (!e.target.closest('.search, #results')) closeResults();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { for (const d of drops) d.open = false; closeResults(); } });
}

// ---- oude adressen (#view=…, #label=…) blijven werken ------------------------------------------
function legacy() {
  const h = decodeURIComponent(location.hash || '');
  let m = h.match(/^#view=([A-Za-z0-9]+)/);
  if (m && location.pathname === '/' && ROUTES[m[1]] && ROUTES[m[1]] !== '/') { location.replace(ROUTES[m[1]]); return; }
  m = h.match(/^#label=(.+)$/);
  if (m && location.pathname === '/labels/') loadIndex().then((X) => { const l = X.L.find((x) => x[0] === m[1]); if (l && l[1]) location.replace(`/labels/${l[1]}/`); }).catch(() => {});
}

// ---- markeringen: in bezit, beluisterd, favoriet, notities -----------------------------------------
const MARKS = [['owned', '▣', 'Owned'], ['heard', '✓', 'Listened'], ['fav', '★', 'Favourite']];
function marksHtml(id, long) {
  return MARKS.map(([k, sym, label]) => `<button type="button" data-k="${k}" class="${has(id, k) ? 'on' : ''}" aria-pressed="${has(id, k)}" title="${label}">${sym}${long ? ' ' + label : ''}</button>`).join('')
    + `<button type="button" data-k="note" class="${marks[id]?.note || marks[id]?.rating ? 'on' : ''}" title="My listening journal">✎${long ? ' Notes' : ''}</button>`;
}
function hydrate(scope = document) {
  for (const m of $$('.marks[data-m]', scope)) {
    if (m.firstChild || m.closest('[hidden]')) continue;
    m.innerHTML = marksHtml(+m.dataset.m, !!m.closest('.record, .daily, dialog, .feature-album'));
  }
  for (const b of $$('[data-queue]', scope)) if (queue.includes(+b.dataset.queue)) b.textContent = '✓ On listening list';
}
function refreshMarks(id) {
  for (const m of $$(`.marks[data-m="${id}"]`)) { m.innerHTML = ''; }
  hydrate();
}
function onMarkClick(b) {
  const id = +b.parentElement.dataset.m, k = b.dataset.k;
  if (k === 'note') return openJournal(id);
  const r = rec(id); r[k] = !r[k];
  if (k === 'heard' && r.heard && !r.date) r.date = TODAY;
  if (!saveMarks()) toast('Your browser did not allow saving. Private mode?');
  refreshMarks(id);
}

// ---- luisterdagboek en luisterkamer (één venster) ---------------------------------------------------
let dlg = null;
async function openJournal(id, room = false) {
  let x = null;
  try { x = (await loadIndex()).byId.get(id); } catch {}
  if (!x) return toast('This album could not be loaded.');
  const m = rec(id);
  dlg?.remove();
  dlg = el(`<dialog aria-label="Listening journal"><div class="roomgrid"><div>${T.cover(x, 500)}</div><div data-album="${id}" data-t="${esc(id + ' | ' + x.artist + ' · ' + x.album)}">
<small class="cap">${room ? 'LISTENING ROOM' : 'MY LISTENING JOURNAL'}</small><h2>${esc(x.album)}</h2><p><strong>${T.artist(x)}</strong> · ${T.meta(x)}</p>
<p class="acts">${T.spotify(x, true)}${T.youtube(x, true)}</p><span class="marks" data-m="${id}"></span>
<label for="j-rating">Rating</label><select id="j-rating">${['Unrated', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v, i) => `<option value="${i || ''}">${v}${i ? ' / 10' : ''}</option>`).join('')}</select>
<label for="j-format">Format</label><select id="j-format">${['Not specified', 'LP', 'CD', 'Cassette', 'Digital', 'Multiple formats'].map((v, i) => `<option value="${i ? v : ''}">${v}</option>`).join('')}</select>
<label for="j-date">Listening date</label><input type="date" id="j-date">
<label for="j-note">My listening notes</label><textarea id="j-note"></textarea>
<p class="acts"><button type="button" class="btn-gold" data-j="save">Save note</button><button type="button" data-j="today">Listened today</button><a class="btn" href="/albums/${x.slug}/">Album page</a><button type="button" data-j="close">Close</button></p></div></div></dialog>`);
  document.body.append(dlg);
  $('#j-rating', dlg).value = m.rating || ''; $('#j-format', dlg).value = m.format || ''; $('#j-date', dlg).value = m.date || ''; $('#j-note', dlg).value = m.note || '';
  const keep = () => { const r = rec(id); r.rating = $('#j-rating', dlg).value ? +$('#j-rating', dlg).value : ''; r.format = $('#j-format', dlg).value; r.date = $('#j-date', dlg).value; r.note = $('#j-note', dlg).value.trim(); return saveMarks(); };
  dlg.addEventListener('click', (e) => {
    const j = e.target.closest('[data-j]')?.dataset.j;
    if (e.target === dlg || j === 'close') return dlg.close();
    if (j === 'today') { $('#j-date', dlg).value = TODAY; rec(id).heard = true; }
    if (j === 'save' || j === 'today') { toast(keep() ? 'Saved in this browser.' : 'Your browser did not allow saving.'); refreshMarks(id); document.dispatchEvent(new CustomEvent('iw:marks')); if (j === 'save') dlg.close(); }
  });
  dlg.addEventListener('close', () => dlg.remove());
  hydrate(dlg);
  dlg.showModal();
}

// ---- lijsten ---------------------------------------------------------------------------------
// Eén werkbalk (zoeken, sorteren, bladeren) voor twee soorten lijsten: kaartjes die al in de pagina
// staan (werelden, artiesten, labels) en lijsten die uit de index getekend worden (catalogus e.d.).
const SORTS = [['', 'Editorial order'], ['artist', 'Artist A–Z'], ['title', 'Title A–Z'], ['old', 'Oldest first'], ['new', 'Newest first']];
function listUI(host, { count, draw, per = 48, sorts = SORTS, essentials = false, extra = '', q = '', placeholder = 'Filter by artist, album, label or year' }) {
  const state = { q, sort: sorts[0][0], ess: false, page: 0 };
  const tools = host.querySelector('.tools') || host.insertBefore(el('<p class="acts tools"></p>'), host.firstChild);
  tools.insertAdjacentHTML('beforeend', `<input type="search" placeholder="${placeholder}" aria-label="${placeholder}" value="${esc(q)}">${extra}`
    + (sorts.length > 1 ? `<select data-sort aria-label="Sort order">${sorts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>` : '')
    + (essentials ? '<label class="muted"><input type="checkbox" data-ess> Essentials only</label>' : ''));
  const info = el('<p class="count" aria-live="polite"></p>'); tools.after(info);
  const pager = el('<p class="pager"><button type="button" data-p="-1">← Previous</button><span></span><button type="button" data-p="1">Next →</button></p>'); host.append(pager);
  function update(resetPage = true) {
    if (resetPage) state.page = 0;
    const total = count(state), pages = Math.max(1, Math.ceil(total / per));
    state.page = Math.min(state.page, pages - 1);
    draw(state, state.page * per, per);
    info.textContent = total ? `${plural(total, 'recording')}${pages > 1 ? ` · page ${state.page + 1} of ${pages}` : ''}` : 'Nothing found. Try another word.';
    pager.hidden = pages < 2;
    $('span', pager).textContent = `Page ${state.page + 1} of ${pages}`;
    $('[data-p="-1"]', pager).disabled = state.page === 0; $('[data-p="1"]', pager).disabled = state.page >= pages - 1;
    hydrate(host);
  }
  let timer = 0;
  tools.addEventListener('input', (e) => {
    if (e.target.type === 'search') { clearTimeout(timer); timer = setTimeout(() => { state.q = e.target.value.trim(); update(); }, 140); }
  });
  tools.addEventListener('change', (e) => {
    if (e.target.matches('[data-sort]')) state.sort = e.target.value;
    else if (e.target.matches('[data-ess]')) state.ess = e.target.checked;
    else if (e.target.type === 'search') return;
    else state[e.target.dataset.f || 'pick'] = e.target.value;
    update();
  });
  pager.addEventListener('click', (e) => { const p = e.target.closest('[data-p]'); if (!p) return; state.page += +p.dataset.p; update(false); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  return { state, update, tools };
}

// Kaartjes die al in de pagina staan.
function staticList(host) {
  const grid = $('.grid', host); if (!grid) return;
  const per = +host.dataset.list || 48;
  const cards = $$('.card', grid).map((c, i) => ({ c, i, y: +c.dataset.y || 0, artist: fold($('.card-by', c)?.firstChild?.textContent), title: fold($('h3', c)?.textContent), core: !!$('.ess', c), text: '' }));
  if (host.hasAttribute('data-notools') || cards.length <= 12) { hydrate(host); return; }
  let shown = cards;
  const cmp = { artist: (a, b) => a.artist.localeCompare(b.artist) || a.y - b.y, title: (a, b) => a.title.localeCompare(b.title), old: (a, b) => (a.y || 9999) - (b.y || 9999), new: (a, b) => b.y - a.y, '': (a, b) => a.i - b.i };
  const ui = listUI(host, {
    per, essentials: cards.some((x) => x.core) && !cards.every((x) => x.core),
    count(s) {
      const words = fold(s.q).split(/\s+/).filter(Boolean);
      if (words.length) for (const x of cards) x.text ||= fold(x.c.textContent);
      shown = cards.filter((x) => (!s.ess || x.core) && words.every((w) => x.text.includes(w))).sort(cmp[s.sort] || cmp['']);
      return shown.length;
    },
    draw(s, from, n) {
      const page = new Set(shown.slice(from, from + n));
      for (const x of cards) x.c.hidden = !page.has(x);
      grid.append(...shown.slice(from, from + n).map((x) => x.c));
    },
  });
  ui.update();
}

// Lijsten uit de index.
function indexList(host, X, { items, per = 48, extra = '', filter = null, sorts = SORTS, q = '', empty = '', tiles = false, essentials = true }) {
  const grid = $('.grid, .wall', host) || host.appendChild(el('<div class="grid"></div>'));
  let pool = items, shown = [];
  const cmp = { artist: byArtist, title: (a, b) => a.album.localeCompare(b.album), old: (a, b) => (yearOf(a) || 9999) - (yearOf(b) || 9999) || byArtist(a, b), new: (a, b) => yearOf(b) - yearOf(a) || byArtist(a, b) };
  const ui = listUI(host, {
    per, extra, sorts, q, essentials,
    count(s) {
      const words = fold(s.q).split(/\s+/).filter(Boolean);
      shown = pool.filter((x) => (!s.ess || x.core) && (!filter || filter(x, s)) && words.every((w) => (x.text ||= fold(`${x.artist} ${x.album} ${x.label} ${x.year}`)).includes(w)));
      if (cmp[s.sort]) shown = [...shown].sort(cmp[s.sort]);
      return shown.length;
    },
    draw(s, from, n) { grid.innerHTML = shown.slice(from, from + n).map((x) => (tiles ? T.tile(x) : T.card(x))).join('') || (empty ? `<p class="muted">${empty}</p>` : ''); },
  });
  ui.set = (list) => { pool = list; ui.update(); };
  ui.update();
  return ui;
}

// Een simpel zoekveld dat regels of kaartjes verbergt.
function initFilters() {
  for (const box of $$('[data-filter]')) {
    const input = $('input', box); if (!input) continue;
    input.addEventListener('input', () => {
      const words = fold(input.value).split(/\s+/).filter(Boolean);
      for (const n of $$(box.dataset.filter, box.parentElement)) n.hidden = !words.every((w) => fold(n.textContent).includes(w));
    });
  }
}

// ---- zoeken ------------------------------------------------------------------------------------
const resultsBox = () => $('#results');
function closeResults() { const r = resultsBox(); if (r) r.hidden = true; }
function score(name, q, words) { return name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : words.every((w) => name.includes(w)) ? 3 : -1; }
function top(list, n = 12) { return list.filter((x) => x[0] >= 0).sort((a, b) => a[0] - b[0] || a[1].length - b[1].length || a[1].localeCompare(b[1])).slice(0, n); }
let pagesList = null;
function runSearch(X, raw) {
  const q = fold(raw).trim(), box = resultsBox();
  if (q.length < 2) return closeResults();
  const words = q.split(/\s+/);
  pagesList ||= [...new Map($$('#nav .nm a, .nseries').map((a) => [a.getAttribute('href'), a.textContent.replace('✴', '').trim()])).entries()];
  const groups = [
    ['Artists', top(X.A.map((a) => [a[1] ? score(a.f ||= fold(a[0]), q, words) : -1, a[0], `/artists/${a[1]}/`, plural(a[2], 'album')]))],
    ['Albums', top(X.albums.map((x) => { const s = score(x.ft ||= fold(x.album), q, words); return [s >= 0 ? s : words.length > 1 && words.every((w) => (x.text ||= fold(`${x.artist} ${x.album} ${x.label} ${x.year}`)).includes(w)) ? 4 : -1, x.album, `/albums/${x.slug}/`, x.artist + (x.year ? ' · ' + x.year : '')]; }))],
    ['Labels', top(X.L.map((l) => [l[1] ? score(l.f ||= fold(l[0]), q, words) : -1, l[0], `/labels/${l[1]}/`, plural(l[2], 'recording')]), 8)],
    ['Worlds', top(X.W.map((w, i) => [score(fold(w[0]), q, words), w[0], `/worlds/${w[1]}/`, 'Chapter ' + (i + 1)]), 6)],
    ['Pages', top(pagesList.map(([href, name]) => [score(fold(name), q, words), name, href, '']), 6)],
  ].filter((g) => g[1].length);
  const total = groups.reduce((n, g) => n + g[1].length, 0);
  trackSearch(raw, total);
  box.innerHTML = `<div class="results-top"><strong>${total ? 'Results for' : 'Nothing found for'} “${esc(raw.trim())}”</strong><a href="/catalogue/?q=${encodeURIComponent(raw.trim())}">Search the full catalogue →</a></div>`
    + `<div class="results-groups">${groups.map(([name, rows]) => `<div><h4>${name}</h4>${rows.map((r) => `<a href="${r[2]}">${esc(r[1])}${r[3] ? ` <span>· ${esc(r[3])}</span>` : ''}</a>`).join('')}</div>`).join('')}</div>`;
  box.hidden = false;
}
function initSearch() {
  const input = $('#q'); if (!input) return;
  let timer = 0;
  input.addEventListener('focus', () => { loadIndex().catch(() => {}); });
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => loadIndex().then((X) => runSearch(X, input.value)).catch(() => {}), 110); });
  input.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { const a = $('a', resultsBox()); if (a && !resultsBox().hidden) { e.preventDefault(); $$('.results-groups a')[0]?.focus(); } } });
}

// ---- ontdekken -----------------------------------------------------------------------------------
function draw(X, mode = 'all', world = -1, current = null) {
  let pool = X.albums.filter((x) => (world < 0 || x.w === world) && (mode === 'all' || (mode === 'core' && x.core) || (mode === 'unheard' && !has(x.id, 'heard')) || (mode === 'owned' && has(x.id, 'owned') && !has(x.id, 'heard')) || (mode === 'rare' && !x.core && X.byArtist.get(x.ai).length <= 3)));
  if (!pool.length) return null;
  const fresh = pool.filter((x) => !seen.includes(x.id));
  if (fresh.length) pool = fresh; else if (pool.length > 1) pool = pool.filter((x) => x !== current);
  const x = pool[Math.floor(Math.random() * pool.length)];
  seen = [x.id, ...seen.filter((id) => id !== x.id)].slice(0, 100); saveDisc();
  return x;
}
function featureHtml(X, x, kicker = 'YOUR DISCOVERY') {
  return `<article class="daily feature-album" data-album="${x.id}" data-t="${esc(x.id + ' | ' + x.artist + ' · ' + x.album)}"><div class="edition">✧ ${kicker}</div><div class="daily-grid"><a class="daily-cv" href="/albums/${x.slug}/">${T.cover(x, 500)}</a><div class="daily-info">`
    + `<h3><a href="/albums/${x.slug}/">${esc(x.album)}</a></h3><strong>${T.artist(x)}</strong><p>${x.year ? esc(x.year) + ' · ' : ''}<a href="/worlds/${X.W[x.w][1]}/">${esc(X.W[x.w][0])}</a>${x.label ? ' · ' + T.label(x) : ''}</p>`
    + `<p class="acts"><a class="btn btn-gold" href="/albums/${x.slug}/">View album</a>${T.spotify(x, true)}${T.youtube(x, true)}<button type="button" data-queue="${x.id}">+ Listening list</button></p><span class="marks" data-m="${x.id}"></span></div></div></article>`;
}
function initSurprise() {
  $('#surprise')?.addEventListener('click', async () => {
    try {
      const X = await loadIndex();
      if ($('#disc-out')) return $('#disc-draw').click();
      const x = draw(X); if (!x) return;
      send('surprise', x.id + ' | ' + x.artist + ' · ' + x.album);
      location.href = '/discover/#album=' + x.id;
    } catch { location.href = '/discover/'; }
  });
}
async function initDiscover() {
  const out = $('#disc-out'); if (!out) return;
  let X; try { X = await loadIndex(); } catch { out.innerHTML = '<p class="muted">The catalogue could not be loaded. Please reload the page.</p>'; return; }
  let current = null;
  const show = (x, track) => {
    if (!x) { out.innerHTML = '<p class="muted">No recordings match this selection. Try another one.</p>'; return; }
    current = x; out.innerHTML = featureHtml(X, x); hydrate(out); lists();
    if (track) send('surprise', x.id + ' | ' + x.artist + ' · ' + x.album);
  };
  const lists = () => {
    const q = $('#queue-out'), h = $('#history-out');
    const rows = queue.map((id) => X.byId.get(id)).filter(Boolean);
    q.innerHTML = rows.length ? `<div class="grid">${rows.map((x) => T.card(x).replace('</article>', `<p class="card-x"><button type="button" data-unqueue="${x.id}">Remove from listening list</button></p></article>`)).join('')}</div>` : '<p class="muted">No saved albums yet. Add a discovery or use “+ Listening list” on any album.</p>';
    const r = seen.slice(0, 12).map((id) => X.byId.get(id)).filter(Boolean);
    h.innerHTML = r.length ? `<div class="wall">${r.map(T.tile).join('')}</div>` : '<p class="muted">Your discoveries will appear here.</p>';
    hydrate(q);
  };
  const mode = () => $('#disc-mode').value, world = () => +$('#disc-world').value;
  $('#disc-draw').addEventListener('click', () => show(draw(X, mode(), world(), current), true));
  $('#disc-twelve').addEventListener('click', () => {
    const pool = shuffle(X.albums.filter((x) => world() < 0 || x.w === world())).slice(0, 12);
    out.innerHTML = `<div class="grid">${pool.map((x) => T.card(x)).join('')}</div>`; hydrate(out);
  });
  document.addEventListener('click', (e) => {
    const u = e.target.closest('[data-unqueue]'); if (u) { queue = queue.filter((id) => id !== +u.dataset.unqueue); saveDisc(); lists(); }
    const r = e.target.closest('[data-route]');
    if (r) {
      const names = shuffle(r.dataset.route.split('|'));
      const picks = [];
      for (const n of names) { const i = X.A.findIndex((a) => a[0] === n); const list = X.byArtist.get(i); if (list?.length) picks.push(list[Math.floor(Math.random() * list.length)]); if (picks.length === 5) break; }
      const box = $('.route-out', r.closest('.route-card')); box.innerHTML = `<div class="grid">${picks.map((x) => T.card(x)).join('')}</div>`; hydrate(box);
    }
  });
  document.addEventListener('iw:queue', lists);
  const m = location.hash.match(/^#album=(\d+)/);
  if (m && X.byId.has(+m[1])) { show(X.byId.get(+m[1])); $('#discovery').scrollIntoView({ block: 'start' }); } else lists();
}

// ---- pagina's die uit de index getekend worden -------------------------------------------------------
async function initIndexPages() {
  const cat = $('[data-catalogue]'), border = $('[data-border]'), shop = $('[data-shop]'), mine = $('[data-mine]'), index = $('[data-index]'), twelve = $('#refresh-twelve');
  if (twelve) twelve.addEventListener('click', async () => { try { const X = await loadIndex(); const pool = X.albums.filter((x) => x.cv); $('#twelve').innerHTML = shuffle(pool.length > 11 ? pool : X.albums).slice(0, 12).map(T.tile).join(''); } catch {} });
  const wall = $('[data-wall]'), yrs = $('[data-years]');
  if (!cat && !border && !shop && !mine && !index && !wall && !yrs && !$('[data-yearbook]') && !$('[data-journal]')) return;
  let X; try { X = await loadIndex(); } catch { return; }
  const params = new URLSearchParams(location.search);

  if (cat) {
    const worldsSel = `<select data-f="world" aria-label="World"><option value="">All worlds</option>${X.W.map((w, i) => `<option value="${i}">${esc(w[0])}</option>`).join('')}</select>`
      + '<select data-f="mine" aria-label="Selection"><option value="">Everything</option><option value="be">Borderlands essentials</option><option value="owned">Owned</option><option value="heard">Listened</option><option value="unheard">Not yet listened</option><option value="fav">Favourites</option></select>';
    const ui = indexList(cat, X, {
      items: [...X.albums].sort(byArtist), extra: worldsSel, q: params.get('q') || '', sorts: [['', 'Artist A–Z'], ['title', 'Title A–Z'], ['old', 'Oldest first'], ['new', 'Newest first']],
      filter: (x, s) => (!s.world || x.w === +s.world) && (!s.mine || (s.mine === 'be' ? x.be : s.mine === 'unheard' ? !has(x.id, 'heard') : has(x.id, s.mine))),
    });
    if (params.get('q')) trackSearch(params.get('q'), 1);
    void ui;
  }
  if (border) {
    const sel = $('select', border); const B = X.j.B;
    const get = () => (sel.value === 'canon' ? B.canon : sel.value === 'all' ? [...new Set(B.groups.flatMap((g) => g[1]))] : (B.groups.find((g) => g[0] === sel.value) || [0, []])[1]).map((id) => X.byId.get(id)).filter(Boolean);
    sel.dataset.f = 'pick';
    const ui = indexList(border, X, { items: get(), per: 48 });
    sel.addEventListener('change', () => ui.set(get()));
    if (location.pathname.endsWith('/essentials/')) sel.value = 'canon';
  }
  if (shop) {
    const sel = $('select', shop), grid = $('.grid', shop);
    const fill = () => { const pool = sel.value ? X.albums.filter((x) => x.label === sel.value) : X.albums; grid.innerHTML = shuffle(pool).slice(0, 24).map((x) => T.card(x)).join(''); hydrate(shop); };
    sel.addEventListener('change', fill); $('[data-shuffle]', shop).addEventListener('click', fill); fill();
  }
  if (index) initIndexTabs(index, X);
  if ($('[data-journal]')) initJournal(X);
  if ($('[data-yearbook]')) initYearbook(X);
  if (wall) {
    const sel = $('select', wall);
    const get = () => X.albums.filter((x) => x.cv && (sel.value === 'core' ? x.core : x.w === +sel.value.slice(1)));
    const ui = indexList(wall, X, { items: get(), tiles: true, essentials: false, sorts: [['', 'Editorial order'], ['artist', 'Artist A–Z'], ['old', 'Oldest first'], ['new', 'Newest first']], empty: 'No covers in this selection yet.' });
    sel.addEventListener('change', () => ui.set(get()));
  }
  if (yrs) {
    const sel = $('select', yrs), title = $('[data-years-title]', yrs);
    const get = () => X.albums.filter((x) => String(yearOf(x)) === sel.value).sort(byArtist);
    const ui = indexList(yrs, X, { items: get(), per: 24 });
    sel.addEventListener('change', () => { const l = get(); title.textContent = `${sel.value} · ${plural(l.length, 'album')}`; ui.set(l); });
  }
}

// Het register: albums, labels, jaren en landen (artiesten staan al in de pagina).
function initIndexTabs(host, X) {
  const body = $('.index-body', host), artistsHtml = body.innerHTML;
  const names = (rows) => `<ul class="names">${rows.join('')}</ul>`;
  const letterOf = (s) => { const c = fold(s).replace(/^(the|a|an) /, '')[0]?.toUpperCase() || '#'; return /[A-Z]/.test(c) ? c : '#'; };
  const albumLi = (x) => `<li><a href="/albums/${x.slug}/">${esc(x.album)}</a> <span class="muted">· ${esc(x.artist)}${x.year ? ', ' + esc(x.year) : ''}</span></li>`;
  const picker = (keys, current, attr) => `<p class="acts letters">${keys.map((k) => `<a href="#" data-${attr}="${esc(k)}"${k === current ? ' style="font-weight:800;text-decoration:underline"' : ''}>${esc(k)}</a>`).join('')}</p>`;
  const tabs = {
    artists: () => artistsHtml,
    albums(letter = 'A') {
      const groups = new Map(); for (const x of X.albums) { const l = letterOf(x.album); if (!groups.has(l)) groups.set(l, []); groups.get(l).push(x); }
      const keys = [...groups.keys()].sort(); const list = (groups.get(letter) || []).sort((a, b) => fold(a.album).localeCompare(fold(b.album)));
      return picker(keys, letter, 'pick') + `<h2 class="letter">${esc(letter)} · ${plural(list.length, 'album')}</h2>` + names(list.map(albumLi));
    },
    labels: () => names(X.L.filter((l) => l[1]).map((l) => `<li><a href="/labels/${l[1]}/">${esc(l[0])}</a> <span class="muted">· ${l[2]}</span></li>`)),
    years(year) {
      const groups = new Map(); for (const x of X.albums) { const y = yearOf(x) || 'Unknown'; if (!groups.has(y)) groups.set(y, []); groups.get(y).push(x); }
      const keys = [...groups.keys()].sort((a, b) => (a === 'Unknown') - (b === 'Unknown') || a - b).map(String); year ||= keys[0];
      const list = (groups.get(+year) || groups.get(year) || []).sort(byArtist);
      return picker(keys, String(year), 'pick') + `<h2 class="letter">${esc(year)} · ${plural(list.length, 'album')}</h2>` + names(list.map((x) => `<li><a href="/albums/${x.slug}/">${esc(x.artist)} · ${esc(x.album)}</a></li>`));
    },
    countries() {
      const groups = new Map(); for (const a of X.A) if (a[4] && a[1]) { if (!groups.has(a[4])) groups.set(a[4], []); groups.get(a[4]).push(a); }
      const keys = [...groups.keys()].sort();
      return keys.length ? keys.map((k) => `<h2 class="letter">${esc(k)} · ${groups.get(k).length}</h2>` + names(groups.get(k).map((a) => `<li><a href="/artists/${a[1]}/">${esc(a[0])}</a> <span class="muted">· ${a[2]}</span></li>`))).join('') : '<p class="muted">No countries have been recorded yet.</p>';
    },
  };
  let tab = 'artists';
  host.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]'), p = e.target.closest('[data-pick]');
    if (t) { tab = t.dataset.tab; for (const b of $$('[data-tab]', host)) b.classList.toggle('on', b === t); body.innerHTML = tabs[tab](); }
    else if (p) { e.preventDefault(); body.innerHTML = tabs[tab](p.dataset.pick); }
  });
}

// ---- mijn archief ----------------------------------------------------------------------------------
function initJournal(X) {
  const stats = $('#journal-stats'), status = $('#journal-status');
  const drawStats = () => { stats.innerHTML = [['owned', 'Owned'], ['heard', 'Listened'], ['fav', 'Favourites'], ['note', 'Notes']].map(([k, t]) => `<div><strong>${X.albums.filter((x) => has(x.id, k)).length}</strong><span>${t}</span></div>`).join('') + `<div><strong>${queue.length}</strong><span>Listening list</span></div>`; };
  drawStats();
  const recent = store.read(K.recent, []);
  const ok = Array.isArray(recent) ? recent.filter((x) => x && typeof x.name === 'string' && /^(albums|artists)\/[\w%-]+\/index\.html$/.test(x.path || '')).slice(0, 10) : [];
  $('#recent-out').innerHTML = ok.length ? `<ul class="names">${ok.map((x) => `<li><a href="/${x.path.replace(/index\.html$/, '')}">${esc(x.name)}</a></li>`).join('')}</ul>` : '<p class="muted">Albums and artists you open will appear here.</p>';
  const marked = () => X.albums.filter((x) => { const m = marks[x.id]; return (m && (m.owned || m.heard || m.fav || m.note || m.rating)) || queue.includes(x.id); });
  const ui = indexList($('[data-mine]'), X, {
    items: marked(), empty: 'Nothing here yet. Use ▣ ✓ ★ on any album to start your archive.',
    extra: '<select data-f="mine" aria-label="Selection"><option value="">All my recordings</option><option value="owned">Owned</option><option value="heard">Listened</option><option value="fav">Favourites</option><option value="note">With notes</option><option value="queue">Listening list</option></select>',
    filter: (x, s) => !s.mine || (s.mine === 'queue' ? queue.includes(x.id) : has(x.id, s.mine)),
  });
  document.addEventListener('iw:marks', drawStats);
  $('#journal-export').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ version: 4, marks, extra: store.read(K.extra, []), history: seen, queue }, null, 2)], { type: 'application/json' }));
    a.download = 'imaginary-worlds-listening-journal.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#journal-import').addEventListener('change', async (e) => {
    try {
      const j = JSON.parse(await e.target.files[0].text());
      let m = j.marks;
      if (!m && Array.isArray(j.albums)) { m = {}; for (const x of j.albums) m[x.id] = { owned: x.owned, heard: x.heard, fav: x.fav, date: x.date, note: x.note, rating: x.rating, format: x.format }; }
      let n = 0;
      for (const [id, v] of Object.entries(m || {})) { if (!v || typeof v !== 'object') continue; const r = rec(id); for (const k of ['owned', 'heard', 'fav']) r[k] = r[k] || !!v[k]; for (const k of ['date', 'note', 'rating', 'format', 'cover']) if (!r[k] && v[k]) r[k] = v[k]; n++; }
      if (Array.isArray(j.history)) seen = [...new Set([...j.history, ...seen])].slice(0, 100);
      if (Array.isArray(j.queue)) queue = [...new Set([...queue, ...j.queue])];
      saveMarks(); saveDisc(); drawStats(); ui.set(marked());
      status.textContent = `Imported and merged: ${n} recordings.`;
    } catch { status.textContent = 'This file could not be read as a listening journal.'; }
  });
}
function initYearbook(X) {
  const host = $('[data-yearbook]');
  const dated = X.albums.filter((x) => marks[x.id]?.date && /^\d{4}-\d{2}/.test(marks[x.id].date));
  if (!dated.length) { host.innerHTML = '<p class="muted">Your yearbook fills itself as you mark albums as listened, with a date. Start with ✓ on any album.</p>'; return; }
  const years = [...new Set(dated.map((x) => marks[x.id].date.slice(0, 4)))].sort().reverse();
  const drawYear = (y) => {
    const list = dated.filter((x) => marks[x.id].date.startsWith(y)).sort((a, b) => marks[b.id].date.localeCompare(marks[a.id].date));
    const rated = list.filter((x) => marks[x.id].rating);
    const months = Array.from({ length: 12 }, (_, i) => list.filter((x) => +marks[x.id].date.slice(5, 7) === i + 1).length);
    const max = Math.max(1, ...months);
    const byWorld = X.W.map((w, i) => [w[0], list.filter((x) => x.w === i).length]).filter((r) => r[1]).sort((a, b) => b[1] - a[1]);
    host.innerHTML = `<p class="acts tools"><select aria-label="Year">${years.map((v) => `<option${v === y ? ' selected' : ''}>${v}</option>`).join('')}</select></p>`
      + `<div class="stats"><div><strong>${list.length}</strong><span>Albums listened</span></div><div><strong>${list.filter((x) => has(x.id, 'fav')).length}</strong><span>Favourites</span></div><div><strong>${rated.length ? (rated.reduce((n, x) => n + +marks[x.id].rating, 0) / rated.length).toFixed(1) : '–'}</strong><span>Average rating</span></div><div><strong>${new Set(list.map((x) => x.artist)).size}</strong><span>Artists</span></div></div>`
      + `<h2 class="rule">Month by month</h2><div class="bars">${months.map((n, i) => `<div><i style="height:${Math.round((n / max) * 100)}%"></i><b>${n || ''}</b><span>${'JFMAMJJASOND'[i]}</span></div>`).join('')}</div>`
      + `<h2 class="rule">Worlds visited</h2><ul class="names">${byWorld.map(([n, c]) => `<li>${esc(n)} <span class="muted">· ${c}</span></li>`).join('')}</ul>`
      + `<h2 class="rule">Listened in ${y}</h2><div class="grid">${list.slice(0, 96).map((x) => T.card(x)).join('')}</div>`;
    hydrate(host);
    $('select', host).addEventListener('change', (e) => drawYear(e.target.value));
  };
  drawYear(years[0]);
}

// ---- blokken die met de datum meelopen ----------------------------------------------------------------
// De build zet het album van de dag klaar. Wie de pagina op een latere dag opent krijgt hier alsnog het
// juiste album, zodat de site ook klopt als er een paar dagen niet gebouwd is.
async function pagePart(url, selector) {
  try { const r = await fetch(url); if (!r.ok) return ''; const doc = new DOMParser().parseFromString(await r.text(), 'text/html'); return doc.querySelector(selector)?.outerHTML || ''; } catch { return ''; }
}
async function initRotation() {
  const stale = $$('[data-date]').filter((n) => n.dataset.date !== TODAY);
  if (!stale.length) return;
  for (const n of stale) n.classList.add('stale');
  let X; try { X = await loadIndex(); } catch { for (const n of stale) n.classList.remove('stale'); return; }
  const S = X.j.S;
  for (const n of stale) {
    try {
      if (n.id === 'daily' || n.id === 'evening') {
        let x;
        if (n.id === 'daily') x = (X.j.O && X.j.O[0] === TODAY && X.byId.get(X.j.O[1])) || X.byId.get(rotate(X.j.D, (Date.parse(TODAY + 'T00:00:00Z') - Date.UTC(2026, 11, 15)) / 86400000, (id) => X.byId.has(id)));
        else { const pool = X.albums.filter((a) => a.w >= 8 && a.w <= 10).sort((a, b) => String(a.id).localeCompare(String(b.id))); x = pool[dayHash('evening:' + TODAY) % pool.length]; }
        const note = x.hasNote ? (await pagePart(`/albums/${x.slug}/`, '.note')).replace('class="note"', '') : n.id === 'evening' ? '<p>A daily selection from space music, ritual ambient and dark ambient.</p>' : '';
        const g = $('.daily-grid', n);
        g.dataset.album = x.id; g.dataset.t = x.id + ' | ' + x.artist + ' · ' + x.album;
        g.innerHTML = `<a class="daily-cv" href="/albums/${x.slug}/">${T.cover(x, 500)}</a><div class="daily-info"><small>${longDate(TODAY)}</small><h3><a href="/albums/${x.slug}/">${esc(x.album)}</a></h3><strong>${T.artist(x)}</strong><p>${x.year ? esc(x.year) + ' · ' : ''}<a href="/worlds/${X.W[x.w][1]}/">${esc(X.W[x.w][0])}</a></p>${note}<p class="acts"><a class="btn btn-gold" href="/albums/${x.slug}/">View album</a>${T.spotify(x, true)}${T.youtube(x, true)}<button type="button" data-queue="${x.id}">Save for later</button></p><span class="marks" data-m="${x.id}"></span></div>`;
        const room = $('#evening-room'); if (room && n.id === 'evening') room.dataset.room = x.id;
      } else if (n.id === 'weekly') {
        const week = mondayWeek(TODAY);
        const li = rotate(S.labels, week - S.start, (i) => i >= 0 && X.L[i][2] >= 10 && X.L[i][1]);
        if (li == null) continue;
        const l = X.L[li];
        const picks = X.albums.filter((x) => x.li === li).sort((p, q) => q.core - p.core || dayHash(week + ':' + p.id) - dayHash(week + ':' + q.id)).slice(0, 10);
        const profile = (await pagePart(`/labels/${l[1]}/`, '.lede')) || '';
        n.innerHTML = `<small class="cap">◈ LABEL OF THE WEEK</small><h2><a href="/labels/${l[1]}/">${esc(l[0])}</a></h2>${profile}<p class="acts"><a class="btn btn-gold" href="/labels/${l[1]}/">Catalogue · ${plural(l[2], 'recording')}</a></p><div class="weekly-out"><div class="grid">${picks.map((x) => T.card(x)).join('')}</div></div>`;
      } else if (n.id === 'artist-spotlight') {
        const week = mondayWeek(TODAY), bios = new Set(S.bios);
        const ai = rotate(S.artists, week - S.start, (i) => i >= 0 && bios.has(i) && (X.byArtist.get(i)?.length || 0) >= 3);
        if (ai == null) continue;
        const a = X.A[ai];
        const picks = [...X.byArtist.get(ai)].sort((p, q) => q.core - p.core || dayHash(`spotlight:${week}:${p.id}`) - dayHash(`spotlight:${week}:${q.id}`)).slice(0, 3);
        const [bio, portrait] = await Promise.all([pagePart(`/artists/${a[1]}/`, '.bio'), pagePart(`/artists/${a[1]}/`, '.portrait')]);
        $('.spot-top', n).innerHTML = `${portrait}<div><h2><a href="/artists/${a[1]}/">${esc(a[0])}</a></h2>${bio.replace('class="bio"', '')}<small class="muted">${plural(a[2], 'album')} in the encyclopedia</small></div>`;
        $('.spot-picks', n).innerHTML = picks.map((x) => `<article><a href="/albums/${x.slug}/">${T.cover(x)}<strong>${esc(x.album)}</strong></a><small>${esc(x.year || '')}</small>${T.spotify(x)}</article>`).join('');
        const btn = $('.acts .btn-gold', n); if (btn) btn.href = `/artists/${a[1]}/`;
        const sp = $('.acts .sp', n); if (sp) sp.href = 'https://open.spotify.com/search/' + encodeURIComponent(a[0]);
      } else if (n.classList.contains('footnote')) {
        const pool = X.albums.filter((x) => x.core && x.hasNote);
        const x = pool[((dayNumber(TODAY) % pool.length) + pool.length) % pool.length];
        const note = await pagePart(`/albums/${x.slug}/`, '.note');
        n.innerHTML = `<small class="cap">MUSICAL FOOTNOTE · LISTENING NOTE</small><h3><a href="/albums/${x.slug}/">${esc(x.artist)} · ${esc(x.album)}</a></h3>${note.replace('class="note"', '')}<p class="acts"><a class="btn" href="/albums/${x.slug}/">View album</a>${T.spotify(x, true)}</p>`;
      } else document.dispatchEvent(new CustomEvent('iw:stale', { detail: { node: n, X } }));
    } catch {}
    n.dataset.date = TODAY; n.classList.remove('stale');
  }
  hydrate();
}

// Blokken op de overige pagina's die een willekeurige of persoonlijke selectie tonen. De build zet er
// alvast een selectie in; de index wordt pas geladen als iemand om een nieuwe trekking vraagt.
function dynFill(node, X) {
  const s = node.dataset.dyn, i = s.indexOf(':'), kind = i < 0 ? s : s.slice(0, i), arg = i < 0 ? '' : s.slice(i + 1);
  if (!X.nA) { X.nA = new Map(); X.nL = new Map(); for (const x of X.albums) { X.nA.set(x.ai, (X.nA.get(x.ai) || 0) + 1); if (x.label) X.nL.set(x.label, (X.nL.get(x.label) || 0) + 1); } }
  const set = new Set(arg.split(kind === 'artists' ? '|' : ','));
  const tests = {
    all: () => true, core: (x) => x.core, world: (x) => x.w === +arg, worlds: (x) => set.has(String(x.w)), label: (x) => x.label === arg, artists: (x) => set.has(x.artist),
    radar: (x) => !x.core && X.nA.get(x.ai) <= 3, smalldisc: (x) => !x.core && X.nA.get(x.ai) <= 2, smalllabel: (x) => !x.core && x.label && X.nL.get(x.label) <= 12,
    undated: (x) => !x.core && !x.year, pre1982: (x) => x.year && Number(x.year) < 1982, post2000: (x) => Number(x.year) >= 2000,
    ownedunheard: (x) => has(x.id, 'owned') && !has(x.id, 'heard'), unheard: (x) => !has(x.id, 'heard'), unheardrest: (x) => !x.core && !has(x.id, 'heard'),
  };
  let pool = X.albums.filter(tests[kind] || tests.all);
  const n = +node.dataset.n || 12, tiles = node.hasAttribute('data-tiles');
  if (tiles || node.hasAttribute('data-covers')) { const c = pool.filter((x) => x.cv); if (c.length >= 6) pool = c; }
  const picks = shuffle(pool).slice(0, n), out = $('.dyn-out', node) || node;
  out.innerHTML = !picks.length ? '<p class="muted">No albums match this selection yet.</p>' : tiles ? `<div class="wall">${picks.map(T.tile).join('')}</div>` : `<div class="grid">${picks.map((x) => T.card(x)).join('')}</div>`;
  const t = $('.dyn-title', node); if (t) t.textContent = (node.dataset.title ? node.dataset.title + ' · ' : '') + plural(pool.length, 'matching album');
  hydrate(node);
}
function initDyn() {
  document.addEventListener('click', async (e) => {
    const again = e.target.closest('[data-again]'), pick = e.target.closest('[data-dyn-set]');
    if (!again && !pick) return;
    const node = again ? again.closest('[data-dyn]') : document.getElementById(pick.dataset.target);
    if (!node) return;
    if (pick) { node.dataset.dyn = pick.dataset.dynSet; node.dataset.title = pick.dataset.title || pick.textContent.trim(); }
    try { dynFill(node, await loadIndex()); if (pick) node.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { toast('The catalogue could not be loaded.'); }
  });
  for (const node of $$('[data-dyn]:not([data-keep])')) loadIndex().then((X) => dynFill(node, X)).catch(() => {});
}

// Losse onderdelen van de bijzondere pagina's.
function initExtras() {
  for (const b of $$('[data-surprise]')) b.addEventListener('click', () => $('#surprise')?.click());
  const note = $('[data-museum-note]');
  if (note) {
    const area = $('textarea', note); area.value = store.raw('beyond-museum-note') || '';
    $('[data-note-save]', note).addEventListener('click', () => { store.rawSet('beyond-museum-note', area.value); toast('Museum note saved in this browser.'); });
    $('[data-note-copy]', note).addEventListener('click', () => (navigator.clipboard?.writeText(area.value) || Promise.reject()).then(() => toast('Note copied.'), () => toast('Copying is not available here.')));
  }
  const pr = $('[data-progress]');
  if (pr) {
    const heard = Object.keys(marks).filter((id) => marks[id]?.heard).map(Number), total = +pr.dataset.total, coreN = +pr.dataset.core;
    $('[data-p="all"]', pr).textContent = `${heard.length} of ${total.toLocaleString('en-GB')} albums marked as listened to`;
    $('.progress i', pr).style.width = Math.min(100, (heard.length / total) * 100) + '%';
    $('[data-p="core"]', pr).textContent = `0 of ${coreN} essential albums listened to`;
    if (heard.length) loadIndex().then((X) => { $('[data-p="core"]', pr).textContent = `${heard.filter((id) => X.byId.get(id)?.core).length} of ${coreN} essential albums listened to`; }).catch(() => {});
  }
  const j = $('[data-journey]');
  if (j) {
    const sel = $('select', j), out = $('.journey-out', j);
    $('[data-new]', j).addEventListener('click', async () => {
      let X; try { X = await loadIndex(); } catch { return; }
      const data = JSON.parse($('#journey-data').textContent);
      let w = +sel.value; if (w < 0) w = Math.floor(Math.random() * X.W.length);
      const used = new Set(), four = [];
      for (const x of shuffle(X.albums.filter((a) => a.w === w))) { if (used.has(x.ai)) continue; used.add(x.ai); four.push(x); if (four.length === 4) break; }
      const [route, begin] = data[w] || ['', []];
      out.innerHTML = `<h2>${esc(X.W[w][0])}</h2><p class="route">${esc(route)}${begin.length ? ' <strong>Begin with:</strong> ' + begin.map(([l, u]) => (u ? `<a href="${esc(u)}">${esc(l)}</a>` : esc(l))).join(' · ') : ''}</p><div class="grid">${four.map((x) => T.card(x)).join('')}</div>`;
      hydrate(out);
    });
    $('[data-save-all]', j).addEventListener('click', () => { for (const c of $$('.card', out)) { const id = +c.dataset.id; if (!queue.includes(id)) queue.push(id); } saveDisc(); toast('These albums are on your listening list.'); });
  }
  const rs = $('[data-roomsearch]');
  if (rs) {
    const list = $('.room-list', rs), first = list.innerHTML; let timer = 0;
    $('[data-random]', rs).addEventListener('click', async () => { try { const X = await loadIndex(); openJournal(X.albums[Math.floor(Math.random() * X.albums.length)].id, true); } catch {} });
    $('input', rs).addEventListener('input', (e) => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const words = fold(e.target.value).trim().split(/\s+/).filter(Boolean);
        if (!words.length || words.join('').length < 2) { list.innerHTML = first; return; }
        try { const X = await loadIndex(); list.innerHTML = X.albums.filter((x) => words.every((w) => (x.text ||= fold(`${x.artist} ${x.album} ${x.label} ${x.year}`)).includes(w))).slice(0, 40).map((x) => `<button type="button" data-room="${x.id}">${esc(x.artist)} · ${esc(x.album)}</button>`).join('') || '<p class="muted">Nothing found. Try another word.</p>'; } catch {}
      }, 140);
    });
  }
}

// ---- recent bekeken ------------------------------------------------------------------------------------
function remember() {
  const m = location.pathname.match(/^\/(albums|artists)\/([^/]+)\/$/); if (!m) return;
  const name = pageKind[0] === 'album' ? pageKind.slice(1).join('|').replace(/^\d+ \| /, '') : pageKind.slice(1).join('|');
  if (!name) return;
  const path = `${m[1]}/${m[2]}/index.html`;
  let list = store.read(K.recent, []); if (!Array.isArray(list)) list = [];
  store.write(K.recent, [{ name, path }, ...list.filter((x) => x && x.path !== path)].slice(0, 20));
}

// ---- start -----------------------------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.k && b.parentElement.matches('.marks')) return onMarkClick(b);
  if (b.dataset.queue) {
    const id = +b.dataset.queue;
    if (!queue.includes(id)) { queue.push(id); saveDisc(); toast('Added to your listening list.'); } else toast('Already on your listening list.');
    b.textContent = '✓ On listening list'; document.dispatchEvent(new CustomEvent('iw:queue'));
  } else if (b.dataset.room) openJournal(+b.dataset.room, true);
  else if (b.hasAttribute('data-copy')) (navigator.clipboard?.writeText(location.href) || Promise.reject()).then(() => toast('Link copied.'), () => toast(location.href));
});
document.addEventListener('click', trackClick, true);
document.addEventListener('auxclick', (e) => { if (e.button === 1) trackClick(e); }, true);

legacy();
initShell();
initSearch();
initSurprise();
initFilters();
initDyn();
initExtras();
for (const l of $$('[data-list]')) staticList(l);
hydrate();
remember();
trackPage();
initRotation();
initDiscover();
initIndexPages();
window.addEventListener('pageshow', (e) => { if (e.persisted) { marks = store.read(K.marks, {}) || {}; for (const m of $$('.marks[data-m]')) m.innerHTML = ''; hydrate(); } });

})();