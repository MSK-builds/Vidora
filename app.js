// Vidora: shared room state and the player.
// The OWNER browser holds the real state and sends it to everyone. Guests only watch.
'use strict';
const $ = s => document.querySelector(s);
const EMBEDDED = window.parent !== window;        // inside Free4Talk? otherwise solo test mode (you are the host)
const f4t = EMBEDDED ? window.Free4Talk() : null;

const S = {
  me: EMBEDDED ? { id: '', role: '' } : { id: 'me', role: 'OWNER' },
  people: [], view: 'home',
  room: { now: null, playing: false, pos: 0, queue: [], rate: 1 },   // now: {type:'yt',id,title} | {type:'tv',title,urls}
  ui: { view: 'home', query: '' }, at: Date.now(),
};
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('desitube.' + k)); return v ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('desitube.' + k, JSON.stringify(v)); } catch (e) { /* blocked */ } },
};
const isHost = () => S.me.role === 'OWNER';
const hostId = () => (S.people.find(p => p.role === 'OWNER') || (isHost() ? S.me : {})).id;
const isGuest = () => EMBEDDED && !isHost();
const canControl = () => !isGuest();
const expected = () => S.room.pos + (S.room.playing ? (Date.now() - S.at) / 1000 * S.room.rate : 0);

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
let toastTimer;
function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3500); }

// ---- sync --------------------------------------------------------------------
function send(to, data) { if (f4t && to && (!Array.isArray(to) || to.length)) f4t.sendMessage(to, data); }
const others = () => S.people.map(p => p.id).filter(id => id !== S.me.id);
function broadcast() { S.room.pos = expected(); S.at = Date.now(); send(others(), { type: 'STATE', room: S.room, ui: S.ui }); }
function updateHostUI(view = S.view, query = '') {
  if (!isHost()) return;
  S.ui = { view, query: String(query || '').slice(0, 200), category: view === 'music' ? (typeof songChip === 'number' ? songChip : 0) : (typeof chip === 'number' ? chip : 0), tvCountry: typeof tv !== 'undefined' ? tv.country : '', tvGroup: typeof tv !== 'undefined' ? tv.group : 'all' };
  broadcast();
}
let remoteUiSig = '';
function applyRemoteUI(ui) {
  if (!isGuest() || !ui || typeof ui !== 'object') return;
  const view = ['home', 'search', 'music', 'tv', 'watch', 'history', 'people', 'queue'].includes(ui.view) ? ui.view : 'home';
  const query = typeof ui.query === 'string' ? ui.query.slice(0, 200) : '';
  const category = Number.isInteger(ui.category) ? ui.category : 0;
  const tvCountry = ['PK', 'IN', 'ALL'].includes(ui.tvCountry) ? ui.tvCountry : 'ALL';
  const tvGroup = typeof ui.tvGroup === 'string' ? ui.tvGroup : 'all';
  const key = JSON.stringify([view, query, category, tvCountry, tvGroup]);
  if (key === remoteUiSig) return;
  remoteUiSig = key;
  if (view === 'music' && typeof songChip !== 'undefined') songChip = category;
  else if (typeof chip !== 'undefined') chip = category;
  if (typeof tv !== 'undefined') { tv.country = tvCountry; tv.group = tvGroup; tv.q = query; }
  if ($('#searchInput')) $('#searchInput').value = query;
  show(view);
  if (query) {
    if (view === 'music') showMusic(query);
    else if (view === 'tv') searchTv(query);
    else showHome(query);
  }
}

// Accept well-formed items only (messages come from another browser).
function cleanItem(x) {
  if (!x || typeof x.title !== 'string') return null;
  const title = x.title.slice(0, 200);
  if (x.type === 'yt' && /^[\w-]{11}$/.test(x.id)) return { type: 'yt', id: x.id, title };
  if (x.type === 'tv' && Array.isArray(x.urls)) {
    const urls = x.urls.filter(u => typeof u === 'string' && u.length < 600 && /^https?:\/\/[^\s"'<>]+$/.test(u)).slice(0, 4);
    if (urls.length) return { type: 'tv', title, urls };
  }
  return null;
}
function apply(a) {   // host only
  const r = S.room;
  const setNow = item => { r.now = item; r.pos = 0; r.playing = !!item; S.at = Date.now(); };
  if (a.type === 'PLAY') { const item = cleanItem(a.item); if (!item) return; setNow(item); }
  else if (a.type === 'ADD') { const item = cleanItem(a.item); if (!item || r.queue.length >= 100) return; if (!r.now) setNow(item); else r.queue.push(item); }
  else if (a.type === 'REMOVE') r.queue.splice(a.i | 0, 1);
  else if (a.type === 'NEXT') { if (!r.queue.length) return; setNow(r.queue.shift()); }
  else if (a.type === 'STOP') setNow(null);
  else if (a.type === 'TOGGLE') { r.pos = expected(); S.at = Date.now(); r.playing = !r.playing; }
  else return;
  broadcast(); render();
}
function act(a) {
  if (!canControl()) return;
  apply(a);
  if (a.type === 'ADD') toast('Added to the queue.');
}
function play(item) { if (!canControl()) return; act({ type: 'PLAY', item }); show('watch'); remember(item); }
function remember(item) { store.set('history', [item, ...store.get('history', []).filter(h => (h.id || h.title) !== (item.id || item.title))].slice(0, 60)); }

if (EMBEDDED) {
  let ownerReady = false, synced = false;
  const askSync = () => { if (isGuest() && hostId()) send(hostId(), { type: 'SYNC' }); };
  const openOwnerApp = () => { if (isHost() && !ownerReady) { ownerReady = true; fillRailTv(); show('home'); } };
  addEventListener('free4talk:me', e => { S.me = e.detail.data || S.me; openOwnerApp(); askSync(); render(); });
  addEventListener('free4talk:participant-list', e => {
    const before = hostId(), known = new Set(others());
    S.people = e.detail.data || [];
    if (isHost()) { const joined = others().filter(id => !known.has(id)); if (joined.length) send(joined, { type: 'STATE', room: { ...S.room, pos: expected() }, ui: S.ui }); }
    else if (hostId() !== before) { synced = false; askSync(); }
    render();
  });
  addEventListener('free4talk:ready', () => { if (isHost()) broadcast(); else askSync(); render(); });
  // Free4Talk rule: a minimized app must be silent
  addEventListener('free4talk:display-mode', e => { minimized = e.detail.data === 'MINIMIZED'; applyMute(); });
  addEventListener('free4talk:message', e => {
    const { from, data } = e.detail;
    if (!data || typeof data !== 'object') return;
    if (isHost()) {
      if (data.type === 'SYNC') send(from, { type: 'STATE', room: { ...S.room, pos: expected() }, ui: S.ui });   // the only thing a guest may ask
    } else if (data.type === 'STATE' && from === hostId() && data.room) {
      const r = data.room;
      synced = true;
      S.room = { now: cleanItem(r.now), playing: !!r.playing, pos: Number(r.pos) || 0, rate: Number(r.rate) || 1, queue: [] };
      S.at = Date.now();
      applyRemoteUI(data.ui);
      render();
    }
  });
  // guests: correct drift every second, and keep asking until the owner answers
  setInterval(() => { if (!isGuest()) return; if (!synced) askSync(); if (S.room.now) syncPlayer(); }, 1000);
}
setInterval(() => { if (isHost() && S.room.now) broadcast(); }, 3000);

// ---- views -------------------------------------------------------------------
function render() {
  const guest = isGuest();
  document.body.classList.toggle('guest', guest);
  $('#waiting').hidden = !(guest && !S.room.now);
  syncPlayer();
  const now = S.room.now, player = $('#player');
  if (!now && S.view === 'watch') return show('home');
  player.hidden = !now;
  player.classList.toggle('mini', !!now && !guest && S.view !== 'watch');
  if (now) $('#nowTitle').textContent = (now.type === 'tv' ? '🔴 ' : '') + now.title;
  $('#ctrls').hidden = !canControl();
  $('#nextBtn').hidden = !S.room.queue.length;
  document.querySelectorAll('.side button').forEach(b => b.classList.toggle('on', b.dataset.view === S.view));
  // the video changed while watching (queue, or the host picked another): refresh the recommendations
  if (S.view === 'watch' && now && watching !== sig(now)) { watching = sig(now); showRecommended(now); }
  renderRailQueue();
  renderPeople();
  if (S.view === 'queue') renderQueuePage();
}
let watching = '';
function show(view) {
  S.view = view; watching = '';
  stopFeed();
  $('#chips').textContent = ''; $('#grid').textContent = ''; $('#more').textContent = ''; $('#notice').hidden = true;
  $('#grid').className = 'grid';
  $('#recTitle').hidden = view !== 'watch';
  document.body.classList.toggle('watch', view === 'watch');
  document.body.classList.toggle('people', view === 'people');
  if (view === 'home') showHome();
  if (view === 'tv') showTv();
  if (view === 'music') showMusic();
  if (view === 'history') { const h = store.get('history', []).map(cleanItem).filter(Boolean); listRows(h); if (!h.length) notice('Nothing watched yet.'); }
  if (view === 'people') notice(!EMBEDDED ? 'Solo test mode. Inside a Free4Talk room, viewers appear here.' : 'Everyone here is watching with you.');
  render();
  if (isHost()) updateHostUI(view, '');
  window.scrollTo(0, 0);
}
function notice(text) { $('#notice').textContent = text; $('#notice').hidden = !text; }
function row(title, onPlay, btnText, onBtn) {
  const d = el('div', 'row'), info = el('div', 'info', title);
  info.onclick = onPlay; d.append(info);
  if (btnText) { const b = el('button', 'add', btnText); b.onclick = onBtn; d.append(b); }
  return d;
}
function listRows(items) {
  const g = $('#grid'); g.className = 'grid list';
  g.append(...items.map(i => row(i.title, () => play(i), '＋', () => act({ type: 'ADD', item: i }))));
}
const queueRows = () => S.room.queue.map((q, i) => row(q.title, () => { if (canControl()) act({ type: 'REMOVE', i }); play(q); },
  canControl() ? '✕' : '', () => act({ type: 'REMOVE', i })));
function renderRailQueue() {
  $('#railQueue').hidden = !S.room.queue.length;
  $('#queueList').replaceChildren(...queueRows());
}
function renderQueuePage() {
  const g = $('#grid'); g.className = 'grid list'; g.replaceChildren(...queueRows());
  notice(S.room.queue.length ? '' : 'The queue is empty. Press ＋ on any video.');
}
let peopleSig = '';
function renderPeople() {
  const next = JSON.stringify([S.people, S.me]);
  if (next === peopleSig) return;          // rebuilding the name frames every time would make them flicker
  peopleSig = next;
  const box = $('#railPeople'); box.textContent = '';
  if (!EMBEDDED) { const d = el('div', 'person'); d.append(el('span', 'who', 'You'), el('span', 'sub', 'Host')); box.append(d); return; }
  for (const p of S.people) {
    const d = el('div', 'person'), nm = f4t.createClientIframe('name', p.id, { color: '#f1f1f1', fontSize: '14px', height: '22px' });
    nm.className = 'nm'; d.append(nm);
    if (p.role === 'OWNER') d.append(el('span', 'sub', 'Host'));
    box.append(d);
  }
}

// ---- player ------------------------------------------------------------------
let yt = null, ytReady = false, loaded = '', stalled = 0;
const sig = now => (now ? (now.type === 'yt' ? now.id : now.urls.join()) : '');

window.onYouTubeIframeAPIReady = () => {
  yt = new YT.Player('yt', {
    host: 'https://www.youtube.com', width: '100%', height: '100%',
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady: () => { ytReady = true; loaded = ''; syncPlayer(); },
      onStateChange: e => {
        if (e.data === YT.PlayerState.ENDED && isHost()) endSong();
        // the host pausing / seeking with YouTube's own controls applies to everyone
        if (isHost() && S.room.now?.type === 'yt' && yt.getVideoData().video_id === S.room.now.id && (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.PAUSED)) {
          const playing = e.data === YT.PlayerState.PLAYING;
          if (playing !== S.room.playing || Math.abs(yt.getCurrentTime() - expected()) > 2) {
            S.room.playing = playing; S.room.pos = yt.getCurrentTime(); S.at = Date.now(); broadcast();
          }
        }
      },
      onPlaybackRateChange: e => { if (isHost()) { S.room.pos = yt.getCurrentTime(); S.at = Date.now(); S.room.rate = e.data; broadcast(); } },
      onError: () => toast('This video cannot be played inside the app. Pick another one.'),
    },
  });
};
document.head.append(Object.assign(document.createElement('script'), { src: 'https://www.youtube.com/iframe_api' }));

function syncPlayer() {
  const now = S.room.now, isTv = now?.type === 'tv';
  $('#ytBox').hidden = isTv; $('#tvVideo').hidden = !isTv;
  if (!isTv) stopTv();
  if (!now) { if (ytReady && loaded) yt.stopVideo(); loaded = ''; $('#tapSound').hidden = true; $('#playerMsg').hidden = true; return; }
  if (isTv) {
    if (ytReady && loaded && !loaded.includes('://')) yt.stopVideo();
    if (loaded !== sig(now)) { loaded = sig(now); playTv(now); }
    const v = $('#tvVideo');
    if (isGuest()) v.muted = false;
    if (!S.room.playing) v.pause(); else if (v.paused && v.readyState > 2) v.play().catch(() => {});
    return;
  }
  $('#playerMsg').hidden = true;
  if (!ytReady) return;
  if (loaded !== now.id) {
    loaded = now.id; stalled = Date.now();
    yt[S.room.playing ? 'loadVideoById' : 'cueVideoById']({ videoId: now.id, startSeconds: expected() });
    return;
  }
  const st = yt.getPlayerState();
  if (!isHost() && (st === 1 || st === 2) && Math.abs(yt.getCurrentTime() - expected()) > 1.5) yt.seekTo(expected(), true);
  if (!isHost() && yt.getPlaybackRate() !== S.room.rate) yt.setPlaybackRate(S.room.rate);
  if (isGuest()) yt.unMute();
  if (S.room.playing && st !== 1 && st !== 3 && st !== 0) yt.playVideo();
  if (!S.room.playing && st === 1) yt.pauseVideo();
}
// Keep the host clock authoritative; attempt unmuted autoplay on guests and use muted fallback only for the host.
setInterval(() => {
  const now = S.room.now;
  if (!now || now.type !== 'yt' || !ytReady || loaded !== now.id) return;
  const st = yt.getPlayerState();
  if (S.room.playing && (st === -1 || st === 5) && Date.now() - stalled > 2500) { if (isHost()) yt.mute(); else yt.unMute(); yt.playVideo(); }
  if (isHost() && (st === 1 || st === 2)) {
    const t = yt.getCurrentTime(), jumped = Math.abs(t - expected()) > 1.5;   // the owner seeked
    S.room.pos = t; S.at = Date.now();
    if (jumped) broadcast();
  }
  $('#tapSound').hidden = isGuest() || minimized || !yt.isMuted();
  $('#tapSound').classList.remove('hint');
  $('#tapSound').textContent = '🔊 Tap for sound';
  if (minimized && !yt.isMuted()) yt.mute();
}, 1000);

let minimized = false, wasMuted = false;
function applyMute() {
  const v = $('#tvVideo');
  if (minimized) { wasMuted = !!yt?.isMuted?.(); yt?.mute?.(); v.muted = true; }
  else if (!wasMuted) { yt?.unMute?.(); v.muted = false; }
}

// ---- start -------------------------------------------------------------------
function start() {
  document.addEventListener('click', e => {
    if (isGuest()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('keydown', e => {
    if (isGuest()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  $('#tapSound').onclick = () => {
    yt?.unMute?.(); const v = $('#tvVideo'); v.muted = false; $('#tapSound').hidden = true;
    if (S.room.playing) { if (S.room.now?.type === 'tv') v.play().catch(() => {}); else yt?.playVideo?.(); }
  };
  // the owner's own TV controls apply to everyone
  for (const name of ['play', 'pause']) $('#tvVideo').addEventListener(name, () => {
    const v = $('#tvVideo'), playing = !v.paused;
    if (!isHost() || S.room.now?.type !== 'tv' || v.readyState < 3 || playing === S.room.playing) return;
    S.room.playing = playing; broadcast();
  });
  $('#playBtn').onclick = () => act({ type: 'TOGGLE' });
  $('#nextBtn').onclick = () => act({ type: 'NEXT' });
  $('#stopBtn').onclick = () => act({ type: 'STOP' });
  $('#expandBtn').onclick = () => show('watch');
  $('#allTv').onclick = () => show('tv');
  $('#menuBtn').onclick = () => document.body.classList.toggle('mini-side');
  $('#logo').onclick = () => show('home');
  document.querySelectorAll('.side button').forEach(b => { b.onclick = () => show(b.dataset.view); });
  // no form submit: a sandboxed frame without allow-forms silently blocks it
  const search = e => { e.preventDefault(); submitSearch($('#searchInput').value.trim()); };
  $('#searchBtn').onclick = search;
  $('#searchInput').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) search(e); };
  $('#searchForm').onsubmit = search;
  if (EMBEDDED) { render(); f4t.sendReady(); } else { fillRailTv(); show('home'); }
}
