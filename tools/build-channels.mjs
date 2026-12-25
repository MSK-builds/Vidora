// Rebuilds channels.js from iptv-org's public data.
//   git clone --depth 1 https://github.com/iptv-org/iptv.git
//   git clone --depth 1 https://github.com/iptv-org/database.git
//   node tools/build-channels.mjs iptv database
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

const [iptv, db] = process.argv.slice(2);
if (!iptv || !db) { console.error('usage: node tools/build-channels.mjs <iptv-dir> <database-dir>'); process.exit(1); }

function csv(file) {
  const rows = []; let row = [], cell = '', quoted = false;
  const s = readFileSync(join(db, 'data', file), 'utf8');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  const head = rows.shift();
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}

const info = new Map(csv('channels.csv').map(c => [c.id, c]));
const blocked = new Set(csv('blocklist.csv').map(b => b.channel));   // DMCA + nsfw
const logos = new Map();
for (const l of csv('logos.csv'))
  if (l.in_use === 'TRUE' && !l.feed && l.url.startsWith('https://') && !logos.has(l.channel)) logos.set(l.channel, l.url);

const out = new Map();
for (const file of readdirSync(join(iptv, 'streams')).filter(f => /^(pk|in)(_\w+)?\.m3u$/.test(f)).sort().reverse()) {
  const country = file.slice(0, 2).toUpperCase();
  let cur = null;
  for (const line of readFileSync(join(iptv, 'streams', file), 'utf8').split('\n').map(x => x.trim())) {
    if (line.startsWith('#EXTINF')) {
      const id = (line.match(/tvg-id="([^"@]*)/) || [])[1] || '';
      cur = { id, title: line.slice(line.lastIndexOf(',') + 1), bad: /http-(user-agent|referrer)/.test(line) };
    } else if (line.startsWith('#EXTVLCOPT')) { if (cur) cur.bad = true; }   // a browser cannot send these headers
    else if (line && !line.startsWith('#') && cur) {
      const c = info.get(cur.id), url = line;
      const skip = cur.bad || !/^https?:\/\//.test(url) || blocked.has(cur.id) || (c && (c.is_nsfw === 'TRUE' || c.closed || /xxx/.test(c.categories)));
      if (!skip) {
        const geo = /geo-blocked/i.test(cur.title), part = /not 24\/7/i.test(cur.title);
        const name = cur.title.replace(/\s*\[[^\]]*\]/g, '').replace(/\s*\(\d+[pi]\)/gi, '').trim().slice(0, 60);
        const key = cur.id || country + ':' + name.toLowerCase();
        const e = out.get(key) || { n: (c && c.name) || name, c: country, g: (c && c.categories.split(';')[0]) || 'other', l: logos.get(cur.id) || '', u: [], f: geo ? 'geo' : part ? 'part' : '' };
        if (e.u.length < 4 && !e.u.includes(url)) e.u.push(url);
        if (!geo && !part) e.f = '';
        out.set(key, e);
      }
      cur = null;
    }
  }
}
const list = [...out.values()].sort((a, b) => (a.c === b.c ? a.n.localeCompare(b.n) : a.c === 'PK' ? -1 : 1));
writeFileSync(new URL('../channels.js', import.meta.url),
  `window.CHANNELS_DATE=${JSON.stringify(new Date().toISOString().slice(0, 10))};\nwindow.CHANNELS=${JSON.stringify(list)};\n`);
const count = k => list.filter(x => x.c === k).length;
console.log(`channels: ${list.length}  (PK ${count('PK')}, IN ${count('IN')})`);
