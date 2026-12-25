// Theme, language and the "next song" poll.
'use strict';
// ---- theme -------------------------------------------------------------------
const setTheme = t => { document.documentElement.dataset.theme = t; store.set('theme', t); $('#themeBtn').textContent = t === 'light' ? '🌙' : '☀️'; };
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
setTheme(store.get('theme', 'dark'));

// ---- language ----------------------------------------------------------------
// each line: English | اردو | हिन्दी | বাংলা | العربية
const WORDS = `Home|ہوم|होम|হোম|الرئيسية
Live TV|لائیو ٹی وی|लाइव टीवी|লাইভ টিভি|بث مباشر
Music|میوزک|संगीत|সঙ্গীত|موسيقى
Queue|قطار|कतार|সারি|قائمة الانتظار
People|لوگ|लोग|মানুষ|الأشخاص
History|ہسٹری|इतिहास|ইতিহাস|السجل
Search, or paste a YouTube / .m3u8 link|تلاش کریں یا لنک پیسٹ کریں|खोजें या लिंक पेस्ट करें|খুঁজুন বা লিংক দিন|ابحث أو الصق رابطًا
Play / Pause|چلائیں / روکیں|चलाएँ / रोकें|চালান / থামান|تشغيل / إيقاف
Next|اگلا|अगला|পরবর্তী|التالي
Close|بند کریں|बंद करें|বন্ধ|إغلاق
Open|کھولیں|खोलें|খুলুন|فتح
Recommended|تجویز کردہ|सुझाव|প্রস্তাবিত|مقترحات
Up next|اگلی باری|आगे|এরপর|التالي في القائمة
See all|سب دیکھیں|सब देखें|সব দেখুন|عرض الكل
Host & viewers|ہوسٹ اور ناظرین|होस्ट और दर्शक|হোস্ট ও দর্শক|المضيف والمشاهدون
Host|ہوسٹ|होस्ट|হোস্ট|المضيف
You|آپ|आप|আপনি|أنت
Make DJ|ڈی جے بنائیں|DJ बनाएँ|DJ করুন|اجعله DJ
Tap for sound|آواز کے لیے دبائیں|आवाज़ के लिए दबाएँ|শব্দের জন্য চাপুন|اضغط للصوت
All|سب|सब|সব|الكل
Dramas|ڈرامے|ड्रामे|নাটক|دراما
News|خبریں|समाचार|খবর|أخبار
Cricket|کرکٹ|क्रिकेट|ক্রিকেট|كريكيت
Gaming|گیمنگ|गेमिंग|গেমিং|ألعاب
Comedy|کامیڈی|कॉमेडी|কৌতুক|كوميديا
Movies|فلمیں|फ़िल्में|সিনেমা|أفلام
Naats|نعتیں|नात|নাত|أناشيد
Sports|کھیل|खेल|খেলা|رياضة
Entertainment|تفریح|मनोरंजन|বিনোদন|ترفيه
Latest|تازہ ترین|नए|নতুন|الأحدث
Loading…|لوڈ ہو رہا ہے…|लोड हो रहा है…|লোড হচ্ছে…|جارٍ التحميل…
No videos found.|کوئی ویڈیو نہیں ملی|कोई वीडियो नहीं मिला|কোনো ভিডিও নেই|لا توجد فيديوهات
Nothing watched yet.|ابھی کچھ نہیں دیکھا|अभी कुछ नहीं देखा|এখনও কিছু দেখা হয়নি|لم تشاهد شيئًا بعد
Added to the queue.|قطار میں شامل|कतार में जोड़ा|সারিতে যোগ হয়েছে|أضيف إلى القائمة
Vote for the next song|اگلے گانے کے لیے ووٹ دیں|अगले गाने के लिए वोट करें|পরের গানে ভোট দিন|صوّت للأغنية التالية
Videos could not be loaded. Try again, or paste a YouTube link in the search box.|ویڈیوز لوڈ نہیں ہوئیں، دوبارہ کوشش کریں یا لنک پیسٹ کریں|वीडियो लोड नहीं हुए, फिर कोशिश करें या लिंक पेस्ट करें|ভিডিও লোড হয়নি, আবার চেষ্টা করুন বা লিংক দিন|تعذر التحميل، حاول مجددًا أو الصق رابطًا`.split('\n').map(l => l.split('|'));
const LANGS = ['en', 'ur', 'hi', 'bn', 'ar'];
let lang = store.get('lang', 'en');
function word(text) {
  const [, lead, body] = /^([^A-Za-z]*)([\s\S]*?)$/.exec(text);
  const row = WORDS.find(w => w[0] === body.trim());
  return row ? lead + row[LANGS.indexOf(lang)] : text;
}
function translate(n) {
  if (n.nodeType === 1) return n.childNodes.forEach(translate);
  if (n.nodeType !== 3 || n.parentElement?.closest('.title,.info,#nowTitle,#lang,script')) return;   // video names stay as they are
  if (n.nodeValue !== n._shown) n._en = n.nodeValue;
  const out = word(n._en);
  n._shown = out;
  if (out !== n.nodeValue) n.nodeValue = out;
}
function setLang(l) {
  lang = LANGS.includes(l) ? l : 'en'; store.set('lang', lang);
  $('#lang').value = document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ur' || lang === 'ar' ? 'rtl' : 'ltr';
  $('#searchInput').placeholder = word('Search, or paste a YouTube / .m3u8 link');
  translate(document.body);
}
new MutationObserver(list => list.forEach(m => (m.type === 'characterData' ? translate(m.target) : m.addedNodes.forEach(translate))))
  .observe(document.body, { subtree: true, childList: true, characterData: true });
$('#lang').onchange = () => setLang($('#lang').value);
setLang(lang);

// ---- poll --------------------------------------------------------------------
// The host picks 4 songs, everyone may vote, the winner plays when the current one ends.
let pool = [], pollShown = '';
const tally = i => Object.values(S.room.poll?.votes || {}).filter(v => v === i).length;
function makePoll() {
  const r = S.room;
  if (!isHost() || r.now?.type !== 'yt' || (r.poll?.for === r.now.id && r.poll.opts.length >= 4)) return;
  if (r.poll?.for === r.now.id && Object.keys(r.poll.votes).length) return;
  const seen = new Set([r.now.id, ...store.get('history', []).slice(0, 10).map(h => h.id)]);
  const opts = [...r.queue.filter(q => q.type === 'yt'), ...pool.filter(v => !seen.has(v.id))]
    .filter((v, i, a) => a.findIndex(x => x.id === v.id) === i).slice(0, 4).map(v => ({ type: 'yt', id: v.id, title: v.title }));
  if (!opts.length || (r.poll?.for === r.now.id && opts.length === r.poll.opts.length)) return;
  r.poll = { for: r.now.id, opts, votes: {} }; r.v++; broadcast();
}
function vote(from, i) {      // host only
  const p = S.room.poll;
  if (!p || !p.opts[i]) return;
  p.votes[from] = i; S.room.v++; broadcast(); drawPoll();
}
function endSong() {          // host only: most votes, else the queue, else the first suggestion
  const r = S.room, p = r.poll?.for === r.now?.id ? r.poll : null;
  let item = null;
  if (p && Object.keys(p.votes).length) item = p.opts.reduce((best, o, i) => (tally(i) > tally(p.opts.indexOf(best)) ? o : best), p.opts[0]);
  item = item || r.queue[0] || p?.opts[0];
  if (!item) return;
  const q = r.queue.findIndex(x => x.id === item.id);
  if (q >= 0) r.queue.splice(q, 1);
  apply({ type: 'PLAY', item }); remember(item);
}
function drawPoll() {
  const p = S.room.now && S.room.poll?.for === S.room.now.id ? S.room.poll : null;
  const next = JSON.stringify([p, S.me.id]);
  if (next === pollShown) return;
  pollShown = next;
  const box = $('#poll'); box.hidden = !p; box.textContent = '';
  if (!p) return;
  box.append(el('h3', '', 'Vote for the next song'));
  p.opts.forEach((o, i) => {
    const b = el('button', p.votes[S.me.id] === i ? 'on' : '');
    b.append(el('span', 'title', o.title), el('b', '', String(tally(i))));
    b.onclick = () => (isHost() ? vote(S.me.id, i) : send(hostId(), { type: 'VOTE', i }));
    box.append(b);
  });
}
setInterval(() => { makePoll(); drawPoll(); }, 1000);
