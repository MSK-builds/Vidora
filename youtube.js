// Home feed and recommendations: trending, categories, search, endless scrolling.
'use strict';
const API = 'https://www.googleapis.com/youtube/v3/';
const apiKey = () => window.APP_CONFIG.YOUTUBE_API_KEY;
const region = () => window.APP_CONFIG.REGION;
// [label, {cat: YouTube category} or {q: search}]
const CHIPS = [['All', {}], ['Music', { cat: '10' }], ['Dramas', { q: 'new drama episode' }], ['News', { cat: '25' }],
  ['Cricket', { q: 'cricket highlights' }], ['Gaming', { cat: '20' }], ['Comedy', { cat: '23' }], ['Movies', { q: 'full movie hindi urdu' }],
  ['Naats', { q: 'new naat' }], ['Sports', { cat: '17' }], ['Entertainment', { cat: '24' }]];
let chip = 0;

async function api(path, params) {
  const url = API + path + '?' + new URLSearchParams({ ...params, key: apiKey() });
  const hit = store.get('cache', {})[url.replace(/key=[^&]+/, '')];
  if (hit && Date.now() - hit.t < 36e5) return hit.d;            // 1 hour, to save the free quota
  const res = await fetch(url);
  const d = await res.json();
  if (!res.ok) throw new Error(d.error?.message || res.status);
  const cache = Object.entries(store.get('cache', {})).slice(-20);
  store.set('cache', Object.fromEntries([...cache, [url.replace(/key=[^&]+/, ''), { t: Date.now(), d }]]));
  return d;
}
const seconds = iso => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const clock = s => (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : String(Math.floor(s / 60))) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const compact = n => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
function ago(date) {
  const s = (Date.now() - new Date(date)) / 1000;
  for (const [n, u] of [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']])
    if (s >= n) { const v = Math.floor(s / n); return `${v} ${u}${v > 1 ? 's' : ''} ago`; }
  return 'just now';
}

async function fromApi(f, page) {
  let d;
  if (f.q) {
    const s = await api('search', { part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: 24, q: f.q, regionCode: region(), ...(page && { pageToken: page }) });
    const ids = s.items.map(i => i.id.videoId).join();
    d = ids ? await api('videos', { part: 'snippet,statistics,contentDetails', id: ids }) : { items: [] };
    d.nextPageToken = s.nextPageToken;
  } else {
    d = await api('videos', { part: 'snippet,statistics,contentDetails', chart: 'mostPopular', regionCode: region(), maxResults: 24,
      ...(f.cat && { videoCategoryId: f.cat }), ...(page && { pageToken: page }) });
  }
  const chIds = [...new Set(d.items.map(v => v.snippet.channelId))].join();
  const ch = chIds ? await api('channels', { part: 'snippet', id: chIds, maxResults: 50 }).catch(() => ({ items: [] })) : { items: [] };
  const avatars = new Map((ch.items || []).map(c => [c.id, c.snippet.thumbnails.default.url]));
  return {
    next: d.nextPageToken || '',
    videos: d.items.map(v => ({ id: v.id, title: v.snippet.title, by: v.snippet.channelTitle, av: avatars.get(v.snippet.channelId),
      len: seconds(v.contentDetails.duration), live: v.snippet.liveBroadcastContent === 'live',
      sub: [v.statistics.viewCount && compact(v.statistics.viewCount) + ' views', ago(v.snippet.publishedAt)].filter(Boolean).join(' • ') })),
  };
}
// Without a key: free public Piped / Invidious servers (they come and go).
const PUBLIC = [['piped', 'https://api.piped.private.coffee'], ['piped', 'https://pipedapi.kavin.rocks'], ['inv', 'https://invidious.f5.si'], ['inv', 'https://iv.melmac.space']];
async function fromPublic(q, page) {   // page: null = first, else what the last answer gave
  const hosts = page ? [PUBLIC.find(h => h[1] === page.base)] : PUBLIC;
  for (const [kind, base] of hosts) {
    try {
      const url = kind === 'inv' ? `${base}/api/v1/search?type=video&q=${encodeURIComponent(q)}&page=${page ? page.n : 1}`
        : page ? `${base}/nextpage/search?filter=videos&q=${encodeURIComponent(q)}&nextpage=${encodeURIComponent(page.token)}`
        : `${base}/search?filter=videos&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) continue;
      const j = await res.json(), raw = kind === 'piped' ? j.items : j;
      const videos = (raw || []).map(v => (kind === 'piped'
        ? { id: (/v=([\w-]{11})/.exec(v.url || '') || [])[1], title: v.title, by: v.uploaderName, av: v.uploaderAvatar, len: v.duration, sub: [v.views > 0 && compact(v.views) + ' views', v.uploadedDate].filter(Boolean).join(' • ') }
        : { id: v.videoId, title: v.title, by: v.author, len: v.lengthSeconds, sub: [v.viewCount > 0 && compact(v.viewCount) + ' views', v.publishedText].filter(Boolean).join(' • ') }))
        .filter(v => /^[\w-]{11}$/.test(v.id || '') && typeof v.title === 'string');
      if (!videos.length) continue;
      const next = kind === 'inv' ? { base, n: page ? page.n + 1 : 2 } : j.nextpage ? { base, token: j.nextpage } : null;
      return { videos, next };
    } catch (e) { /* try the next one */ }
  }
  throw new Error('no public server answered');
}

// ---- endless feed ------------------------------------------------------------
// A feed = a list of sources used one after another, so scrolling does not stop after one page.
const MIX = ['new songs', 'pakistani drama latest episode', 'bollywood songs', 'cricket highlights', 'funny videos', 'news today',
  'coke studio', 'movie trailers', 'food vlog', 'travel vlog', 'tech review', 'stand up comedy', 'qawwali', 'podcast urdu hindi'];
const country = () => (region() === 'PK' ? 'Pakistan' : 'India');
const mixSources = () => MIX.map(q => ({ q: `${q} ${country()}` }));
let feed = null;
function stopFeed() { feed = null; }
function startFeed(sources, skip) {
  feed = { sources, token: null, seen: new Set(skip ? [skip] : []), busy: false, fails: 0 };
  $('#grid').textContent = ''; $('#grid').className = 'grid';
  loadMore();
}
async function loadMore() {
  const f = feed;
  if (!f || f.busy || !f.sources.length) return;
  f.busy = true; $('#more').textContent = 'Loading…';
  const src = f.sources[0];
  try {
    let res;
    if (apiKey()) res = await fromApi(src, f.token);
    else {
      res = await fromPublic(src.q || `trending ${src.label || ''} ${country()}`, f.token);
    }
    if (f !== feed) return;
    const fresh = res.videos.filter(v => !f.seen.has(v.id));
    fresh.forEach(v => f.seen.add(v.id));
    $('#grid').append(...fresh.map(card));
    if (S.view === 'watch' || !pool.length) pool = fresh.slice(0, 12);
    if (!railRecDone && fresh.length) fillRailRec(fresh);
    f.token = res.next || null;
    if (!f.token) f.sources.shift();
    f.fails = 0;
  } catch (e) {
    if (f !== feed) return;
    f.token = null; f.sources.shift();          // skip a source that fails (e.g. a category with no chart)
    if (++f.fails >= 3) {
      f.sources = [];
      notice(apiKey() ? 'YouTube did not return videos: ' + e.message
        : 'Videos could not be loaded. Try again, or paste a YouTube link in the search box.');
    }
  }
  f.busy = false;
  $('#more').textContent = f.sources.length ? '' : $('#grid').children.length ? 'You have reached the end.' : 'No videos found.';
  pump();
}
// load the next page whenever the bottom is near (also right after a page that did not fill the screen)
function pump() { if (feed && !feed.busy && $('#more').getBoundingClientRect().top < innerHeight + 900) loadMore(); }
addEventListener('scroll', pump, { passive: true, capture: true });
addEventListener('resize', pump);
setInterval(pump, 1500);

// ---- right rail --------------------------------------------------------------
let railRecDone = false;
function miniVideo(v) {
  const item = { type: 'yt', id: v.id, title: v.title };
  const d = el('div', 'item'), img = el('img', 'pic'), info = el('div', 'info');
  img.loading = 'lazy'; img.alt = ''; img.src = `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;
  info.append(el('div', 'title', v.title), el('div', 'sub', v.by || ''), el('div', 'sub', v.sub || ''));
  d.append(img, info); d.onclick = () => play(item);
  return d;
}
function fillRailRec(videos) { railRecDone = true; $('#railRec').replaceChildren(...videos.slice(0, 8).map(miniVideo)); }

function card(v) {
  const item = { type: 'yt', id: v.id, title: v.title };
  const c = el('article', 'card'), thumb = el('div', 'thumb'), img = el('img');
  img.loading = 'lazy'; img.alt = ''; img.src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  thumb.append(img);
  if (v.live) thumb.append(el('span', 'badge live', 'LIVE')); else if (v.len > 0) thumb.append(el('span', 'badge', clock(v.len)));
  const meta = el('div', 'meta'), av = el('div', 'av', (v.by || '?')[0]), info = el('div', 'info');
  if (v.av && /^https:\/\//.test(v.av)) { const a = el('img'); a.src = v.av; a.alt = ''; a.referrerPolicy = 'no-referrer'; av.textContent = ''; av.append(a); }
  info.append(el('div', 'title', v.title), el('div', 'sub', v.by || ''), el('div', 'sub', v.sub || ''));
  const add = el('button', 'add', '＋'); add.title = 'Add to queue';
  add.onclick = e => { e.stopPropagation(); act({ type: 'ADD', item }); };
  meta.append(av, info, add); c.append(thumb, meta); c.onclick = () => play(item);
  return c;
}

function drawChips() {
  $('#chips').textContent = '';
  CHIPS.forEach(([label], i) => {
    const b = el('button', i === chip ? 'on' : '', label);
    b.onclick = () => { chip = i; show('home'); };
    $('#chips').append(b);
  });
}
function showHome(query) {
  if (query) chip = -1; else if (chip < 0) chip = 0;
  drawChips();
  if (query) return startFeed([{ q: query }, { q: query + ' latest' }, { q: query + ' best' }]);
  const [label, f] = CHIPS[chip];
  const more = chip === 0 ? mixSources() : [{ q: `${label} ${country()}` }, { q: `best ${label} videos` }, { q: `latest ${label}` }];
  startFeed([{ ...f, label: chip ? label : '' }, ...more]);
}
// Music tab: songs only (YouTube's Music category).
const SONGS = [['Latest', 'new songs'], ['Bollywood', 'bollywood songs'], ['Pakistani', 'pakistani songs'], ['Coke Studio', 'coke studio'],
  ['Punjabi', 'punjabi songs'], ['Qawwali', 'qawwali'], ['Old is Gold', 'old hindi songs'], ['Lofi', 'hindi lofi songs'], ['English', 'english songs'],
  ['Vietnamese', 'nhạc việt'], ['Arabic', 'اغاني عربية'], ['Turkish', 'türkçe şarkılar'], ['Spanish', 'canciones en español'], ['Korean', 'kpop songs'],
  ['Indonesian', 'lagu indonesia'], ['Bangla', 'bangla songs'], ['Tamil', 'tamil songs'], ['Pashto', 'pashto songs'], ['Sindhi', 'sindhi songs']];
let songChip = 0;
function showMusic(query) {
  songChip = query ? -1 : Math.max(songChip, 0);
  stopFeed(); notice('');
  $('#chips').textContent = '';
  SONGS.forEach(([label], i) => {
    const b = el('button', i === songChip ? 'on' : '', label);
    b.onclick = () => { songChip = i; show('music'); };
    $('#chips').append(b);
  });
  const q = query ? query + ' song' : SONGS[songChip][1];
  startFeed([{ q }, { q: q + ' latest' }, { q: q + ' best' }]);
}
// YouTube has no "related videos" API any more, so recommendations come from a search on the current title.
function showRecommended(now) {
  stopFeed(); $('#more').textContent = '';
  notice('');
  if (now.type === 'tv') return showSimilarChannels(now);
  let title = now.title;
  if (title === 'YouTube video') title = 'popular ' + country();
  const words = title.replace(/[([{].*?[)\]}]/g, ' ').split(/[|#•:–—-]/)[0].trim().split(/\s+/).slice(0, 6).join(' ') || title;
  pool = [];
  railRecDone = false; $('#railRec').textContent = '';
  startFeed([{ q: words }, {}, ...mixSources()], now.id);
}
function submitSearch(text) {
  if (!text) return;
  const id = (/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/.exec(text) || [])[1];
  if (id) return play({ type: 'yt', id, title: 'YouTube video' });
  if (/^https?:\/\/\S+\.m3u8(\?\S*)?$/i.test(text)) return play({ type: 'tv', title: 'Custom TV link', urls: [text] });
  if (S.view === 'tv') { searchTv(text); updateHostUI('tv', text); return; }
  if (S.view === 'music') { showMusic(text); updateHostUI('music', text); return; }
  show('search'); notice(''); showHome(text); updateHostUI('search', text);
}
