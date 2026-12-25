// Theme, language and the "next song" poll.
'use strict';
// ---- theme -------------------------------------------------------------------
const setTheme = t => { document.documentElement.dataset.theme = t; store.set('theme', t); $('#themeBtn').textContent = t === 'light' ? '🌙' : '☀️'; };
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
setTheme(store.get('theme', 'dark'));

// ---- language ----------------------------------------------------------------
// each line: English | اردو | हिन्दी | বাংলা | العربية | Tiếng Việt | Indonesia | Türkçe | Español
const WORDS = `Home|ہوم|होम|হোম|الرئيسية|Trang chủ|Beranda|Ana sayfa|Inicio
Live TV|لائیو ٹی وی|लाइव टीवी|লাইভ টিভি|بث مباشر|TV trực tiếp|TV Langsung|Canlı TV|TV en vivo
Music|میوزک|संगीत|সঙ্গীত|موسيقى|Âm nhạc|Musik|Müzik|Música
Queue|قطار|कतार|সারি|قائمة الانتظار|Hàng đợi|Antrean|Sıra|Cola
People|لوگ|लोग|মানুষ|الأشخاص|Mọi người|Orang|Kişiler|Personas
History|ہسٹری|इतिहास|ইতিহাস|السجل|Lịch sử|Riwayat|Geçmiş|Historial
Search, or paste a YouTube / .m3u8 link|تلاش کریں یا لنک پیسٹ کریں|खोजें या लिंक पेस्ट करें|খুঁজুন বা লিংক দিন|ابحث أو الصق رابطًا|Tìm kiếm hoặc dán liên kết|Cari atau tempel tautan|Ara veya bağlantı yapıştır|Busca o pega un enlace
Play / Pause|چلائیں / روکیں|चलाएँ / रोकें|চালান / থামান|تشغيل / إيقاف|Phát / Tạm dừng|Putar / Jeda|Oynat / Duraklat|Reproducir / Pausa
Next|اگلا|अगला|পরবর্তী|التالي|Tiếp theo|Berikutnya|Sonraki|Siguiente
Close|بند کریں|बंद करें|বন্ধ|إغلاق|Đóng|Tutup|Kapat|Cerrar
Open|کھولیں|खोलें|খুলুন|فتح|Mở|Buka|Aç|Abrir
Recommended|تجویز کردہ|सुझाव|প্রস্তাবিত|مقترحات|Đề xuất|Rekomendasi|Önerilenler|Recomendados
Up next|اگلی باری|आगे|এরপর|التالي في القائمة|Sắp phát|Selanjutnya|Sıradaki|A continuación
See all|سب دیکھیں|सब देखें|সব দেখুন|عرض الكل|Xem tất cả|Lihat semua|Tümünü gör|Ver todo
Host & viewers|ہوسٹ اور ناظرین|होस्ट और दर्शक|হোস্ট ও দর্শক|المضيف والمشاهدون|Chủ phòng và người xem|Host & penonton|Sunucu ve izleyiciler|Anfitrión y espectadores
Host|ہوسٹ|होस्ट|হোস্ট|المضيف|Chủ phòng|Host|Sunucu|Anfitrión
You|آپ|आप|আপনি|أنت|Bạn|Anda|Sen|Tú
Make DJ|ڈی جے بنائیں|DJ बनाएँ|DJ করুন|اجعله DJ|Đặt làm DJ|Jadikan DJ|DJ yap|Hacer DJ
Tap for sound|آواز کے لیے دبائیں|आवाज़ के लिए दबाएँ|শব্দের জন্য চাপুন|اضغط للصوت|Chạm để bật tiếng|Ketuk untuk suara|Ses için dokun|Toca para oír
All|سب|सब|সব|الكل|Tất cả|Semua|Tümü|Todo
Dramas|ڈرامے|ड्रामे|নাটক|دراما|Phim truyền hình|Drama|Diziler|Novelas
News|خبریں|समाचार|খবর|أخبار|Tin tức|Berita|Haberler|Noticias
Cricket|کرکٹ|क्रिकेट|ক্রিকেট|كريكيت|Cricket|Kriket|Kriket|Críquet
Gaming|گیمنگ|गेमिंग|গেমিং|ألعاب|Trò chơi|Game|Oyun|Juegos
Comedy|کامیڈی|कॉमेडी|কৌতুক|كوميديا|Hài|Komedi|Komedi|Comedia
Movies|فلمیں|फ़िल्में|সিনেমা|أفلام|Phim|Film|Filmler|Películas
Naats|نعتیں|नात|নাত|أناشيد|Naat|Naat|Naat|Naats
Sports|کھیل|खेल|খেলা|رياضة|Thể thao|Olahraga|Spor|Deportes
Entertainment|تفریح|मनोरंजन|বিনোদন|ترفيه|Giải trí|Hiburan|Eğlence|Entretenimiento
Latest|تازہ ترین|नए|নতুন|الأحدث|Mới nhất|Terbaru|En yeni|Lo último
Loading…|لوڈ ہو رہا ہے…|लोड हो रहा है…|লোড হচ্ছে…|جارٍ التحميل…|Đang tải…|Memuat…|Yükleniyor…|Cargando…
No videos found.|کوئی ویڈیو نہیں ملی|कोई वीडियो नहीं मिला|কোনো ভিডিও নেই|لا توجد فيديوهات|Không tìm thấy video.|Video tidak ditemukan.|Video bulunamadı.|No hay videos.
Nothing watched yet.|ابھی کچھ نہیں دیکھا|अभी कुछ नहीं देखा|এখনও কিছু দেখা হয়নি|لم تشاهد شيئًا بعد|Chưa xem gì.|Belum ada tontonan.|Henüz bir şey izlenmedi.|Aún no has visto nada.
Added to the queue.|قطار میں شامل|कतार में जोड़ा|সারিতে যোগ হয়েছে|أضيف إلى القائمة|Đã thêm vào hàng đợi.|Ditambahkan ke antrean.|Sıraya eklendi.|Añadido a la cola.
Vote for the next song|اگلے گانے کے لیے ووٹ دیں|अगले गाने के लिए वोट करें|পরের গানে ভোট দিন|صوّت للأغنية التالية|Bình chọn bài hát tiếp theo|Pilih lagu berikutnya|Sonraki şarkı için oy ver|Vota la próxima canción
Videos could not be loaded. Try again, or paste a YouTube link in the search box.|ویڈیوز لوڈ نہیں ہوئیں، دوبارہ کوشش کریں یا لنک پیسٹ کریں|वीडियो लोड नहीं हुए, फिर कोशिश करें या लिंक पेस्ट करें|ভিডিও লোড হয়নি, আবার চেষ্টা করুন বা লিংক দিন|تعذر التحميل، حاول مجددًا أو الصق رابطًا|Không tải được video. Hãy thử lại hoặc dán liên kết YouTube.|Video gagal dimuat. Coba lagi atau tempel tautan YouTube.|Videolar yüklenemedi. Tekrar dene veya YouTube bağlantısı yapıştır.|No se pudieron cargar los videos. Reintenta o pega un enlace de YouTube.`.split('\n').map(l => l.split('|'));
const LANGS = ['en', 'ur', 'hi', 'bn', 'ar', 'vi', 'id', 'tr', 'es'];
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
