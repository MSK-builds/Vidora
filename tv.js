// Live TV: Pakistani and Indian channels (channels.js).
'use strict';
const HTTPS_PAGE = location.protocol === 'https:';
const usable = u => !HTTPS_PAGE || u.startsWith('https://');     // an https page cannot play http links
const tv = { country: '', group: 'all', q: '', shown: 0, list: [] };
let hls = null, tvRun = 0;

function chips() {
  const box = $('#chips'); box.textContent = '';
  const add = (label, on, fn) => { const b = el('button', on ? 'on' : '', label); b.onclick = () => { fn(); tv.q = ''; chips(); fill(); updateHostUI('tv', ''); }; box.append(b); };
  add('🇵🇰 Pakistan', tv.country === 'PK', () => { tv.country = 'PK'; tv.group = 'all'; });
  add('🇮🇳 India', tv.country === 'IN', () => { tv.country = 'IN'; tv.group = 'all'; });
  add('Both', tv.country === 'ALL', () => { tv.country = 'ALL'; });
  const groups = [...new Set(window.CHANNELS.filter(c => tv.country === 'ALL' || c.c === tv.country).map(c => c.g))].sort();
  for (const g of ['all', ...groups]) add(g[0].toUpperCase() + g.slice(1), tv.group === g, () => { tv.group = g; });
}
function channelCard(c) {
  const d = el('article', 'card'), thumb = el('div', 'thumb');
  const initials = () => el('span', 'ph', c.n.slice(0, 2).toUpperCase());
  if (c.l) { const img = el('img'); img.loading = 'lazy'; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.src = c.l; img.onerror = () => img.replaceWith(initials()); thumb.append(img); }
  else thumb.append(initials());
  const note = c.f === 'geo' ? ' • Geo-blocked' : c.f === 'part' ? ' • Not 24/7' : '';
  d.append(thumb, el('div', 'title', c.n), el('div', 'sub', (c.c === 'PK' ? 'Pakistan' : 'India') + ' • ' + c.g + note));
  d.onclick = () => play({ type: 'tv', title: c.n, urls: c.u.filter(usable) });
  return d;
}
function page() {
  const next = tv.list.slice(tv.shown, tv.shown + 120);
  $('#grid').append(...next.map(channelCard));
  tv.shown += next.length;
  $('#more').textContent = tv.shown < tv.list.length ? 'Scroll for more…' : `${tv.list.length} channels`;
}
function fill() {
  const q = tv.q.toLowerCase();
  tv.list = window.CHANNELS.filter(c => c.u.some(usable) && (q ? c.n.toLowerCase().includes(q)
    : (tv.country === 'ALL' || c.c === tv.country) && (tv.group === 'all' || c.g === tv.group)));
  tv.shown = 0; $('#grid').textContent = ''; $('#grid').className = 'grid tv';
  page();
}
function showTv() { if (!tv.country) tv.country = 'ALL'; chips(); fill(); }
function searchTv(q) { tv.q = q; fill(); }
new IntersectionObserver(e => { if (e[0].isIntersecting && (S.view === 'tv' || (S.view === 'watch' && S.room.now?.type === 'tv')) && tv.shown < tv.list.length) page(); }, { rootMargin: '400px' }).observe($('#more'));

// right rail: popular channels of the chosen country first
const POPULAR = /^(ary news|geo|samaa|dunya|express|ptv|hum |a sports|ten sports|aaj tak|ndtv|republic|zee|sony|star|abp|india tv|sab tv|9xm|mastiii)/i;
function miniChannel(c) {
  const d = el('div', 'item'), info = el('div', 'info');
  let pic = el('div', 'pic logo-pic', c.n.slice(0, 2).toUpperCase());
  if (c.l) { const img = el('img', 'pic logo-pic'); img.loading = 'lazy'; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.src = c.l; const ph = pic; img.onerror = () => img.replaceWith(ph); pic = img; }
  info.append(el('div', 'title', c.n), el('div', 'sub', (c.c === 'PK' ? 'Pakistan' : 'India') + ' • ' + c.g));
  d.append(pic, info); d.onclick = () => play({ type: 'tv', title: c.n, urls: c.u.filter(usable) });
  return d;
}
function fillRailTv() {
  const list = window.CHANNELS.filter(c => c.c === region() && c.u.some(usable));
  list.sort((a, b) => POPULAR.test(b.n) - POPULAR.test(a.n));
  $('#railTv').replaceChildren(...list.slice(0, 12).map(miniChannel));
}
function showSimilarChannels(now) {
  const me = window.CHANNELS.find(c => c.n === now.title);
  tv.list = window.CHANNELS.filter(c => c.u.some(usable) && c.n !== now.title && c.c === (me ? me.c : region()) && (!me || c.g === me.g));
  tv.shown = 0; $('#grid').textContent = ''; $('#grid').className = 'grid tv';
  $('#railRec').replaceChildren(...tv.list.slice(0, 8).map(miniChannel));
  railRecDone = true;
  page();
}

// ---- playing -----------------------------------------------------------------
const script = src => new Promise((ok, no) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
function stopTv() {
  tvRun++;
  if (hls) { hls.destroy(); hls = null; }
  const v = $('#tvVideo');
  if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); }
}
async function playTv(ch, i = 0) {
  stopTv();
  const run = tvRun, v = $('#tvVideo'), msg = $('#playerMsg');
  const urls = ch.urls.filter(usable);
  const say = t => { msg.textContent = t; msg.hidden = !t; };
  if (i >= urls.length) return say('This channel is not working right now. Try another one.');
  say('Loading…');
  $('#tapSound').classList.remove('hint'); $('#tapSound').textContent = '🔊 Tap for sound';
  let failed = false;
  const fail = () => { if (failed || run !== tvRun) return; failed = true; clearTimeout(timer); playTv(ch, i + 1); };
  const timer = setTimeout(fail, 15000);
  v.onplaying = () => { clearTimeout(timer); if (run === tvRun) say(''); };
  const start = () => {
      if (isGuest()) { v.muted = false; v.play().catch(() => {}); }
      else v.play().catch(() => { v.muted = true; $('#tapSound').hidden = false; v.play().catch(() => {}); });
    };
  try {
    if (!window.Hls) await script('https://cdn.jsdelivr.net/npm/hls.js@1.7.5/dist/hls.min.js');
    if (run !== tvRun) return clearTimeout(timer);
    if (window.Hls.isSupported()) {
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); });
      hls.on(Hls.Events.MANIFEST_PARSED, start);
      hls.loadSource(urls[i]); hls.attachMedia(v);
    } else { v.onerror = fail; v.src = urls[i]; start(); }   // Safari
  } catch (e) { say('The TV player did not load. Check your internet connection.'); clearTimeout(timer); }
}
