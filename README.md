# Vidora: YouTube طرز کا ہوم + پاکستانی و انڈین Live TV

## 1) کمپیوٹر پر چلانا
1. زپ کو Extract کریں۔
2. Python انسٹال کریں (python.org)، انسٹال کرتے وقت **Add Python to PATH** پر ٹک لگائیں۔
3. Windows: `start-windows.bat` پر ڈبل کلک۔ Mac / Linux: ٹرمینل میں `sh start-mac-linux.sh`
4. براؤزر میں `http://localhost:8000` کھولیں۔

`index.html` کو سیدھا ڈبل کلک کر کے نہ کھولیں، YouTube ویڈیو نہیں چلے گی۔

## 2) YouTube ہوم پیج کے لیے مفت API key
1. https://console.cloud.google.com پر Google اکاؤنٹ سے لاگ اِن کریں۔
2. نیا Project بنائیں۔
3. **APIs & Services → Library** میں `YouTube Data API v3` تلاش کر کے **Enable** کریں۔
4. **APIs & Services → Credentials → Create credentials → API key**
5. key کاپی کر کے ایپ میں ⚙ دبا کر پیسٹ کریں (صرف آپ کے براؤزر میں رہتی ہے)،
   یا سب استعمال کرنے والوں کے لیے `config.js` میں لکھیں۔ دوسری صورت میں Console میں key کو
   Websites (اپنی سائٹ کا پتہ) اور صرف YouTube Data API تک restrict کر دیں۔

مفت روزانہ حد: عام طور پر 10,000 units۔ سرچ (اور Dramas, Cricket, Movies, Naats والے بٹن) مہنگے ہیں (100 units)۔

## 3) Free4Talk میں شامل کرنا (Step by step)
### A. آن لائن ڈالیں (GitHub Pages، مفت)
1. https://github.com پر اکاؤنٹ بنائیں / لاگ اِن کریں۔
2. **New repository** → نام `vidora` → **Public** → Create۔
3. **uploading an existing file** پر کلک کریں، `vidora` فولڈر کے **اندر** کی ساری فائلیں اور `tools` فولڈر گھسیٹ کر ڈالیں → **Commit changes**۔
4. **Settings → Pages → Source: Deploy from a branch → main, / (root) → Save**۔
5. 2 سے 5 منٹ بعد `https://USERNAME.github.io/vidora/` کھول کر دیکھیں۔

### B. روم میں ٹیسٹ کریں (Developer Mode)
1. اپنا روم کھولیں اور پتے کے آخر میں `?app-store-dev=true` لگائیں (پہلے سے `?` ہو تو `&app-store-dev=true`)۔
2. **App Store → Add New App**
3. Name: `Vidora`
4. Description: `Watch YouTube and Pakistani & Indian live TV together.`
5. Endpoint: `https://USERNAME.github.io/vidora` (آخر میں `/` یا `index.html` نہ لگائیں)
6. **Add** دبائیں، پھر Vidora کا آئیکن کھولیں۔

Developer Mode میں ایپ صرف ٹیسٹ کے لیے ہوتی ہے، سب کے App Store میں خود شائع نہیں ہوتی۔

### C. App Store میں شائع کرانا
`free4talk.help@gmail.com` کو ای میل بھیجیں۔ Subject: `Request to Publish an External App on Free4Talk`

```text
App Name: Vidora
App Description: Watch YouTube and Pakistani & Indian live TV together.

GitHub Username: USERNAME
GitHub Repository: vidora
App Path: / (repository root)

Contact Email: آپ کا ای میل
```
منظوری Free4Talk ٹیم کی مرضی پر ہے۔ ان کی پالیسی بغیر اجازت والے copyright مواد اور ہر قسم کی کمائی / اشتہار سے منع کرتی ہے،
اس لیے Live TV کے پبلک لنکس کی وجہ سے درخواست رد ہو سکتی ہے۔

## استعمال
- صرف Owner (ہوسٹ) سرچ، ویڈیو اور پلیئر کنٹرول کر سکتا ہے۔
- Guests کو صرف پلیئر دکھتا ہے، جو Owner کے play / pause / seek / speed کے ساتھ چلتا ہے۔
- **＋** ویڈیو کو Queue میں ڈالتا ہے۔
- آواز بند ہو تو **Tap for sound** دبائیں۔
- اپنا چینل: سرچ باکس میں `.m3u8` لنک پیسٹ کریں۔

## جاننے کی باتیں
- ہوم پیج YouTube **جیسا** ہے، اصل youtube.com نہیں (YouTube خود کو دوسری ایپ کے اندر کھلنے نہیں دیتا)۔
  آپ کے اکاؤنٹ کی recommendations، subscriptions اور comments اس میں نہیں۔
- TV لنکس [iptv-org](https://github.com/iptv-org/iptv) کی پبلک لسٹ سے ہیں۔ کئی بند، صرف مخصوص ملک میں
  چلنے والے، یا بغیر CORS کے ہو سکتے ہیں۔ چینل کے حقوق اس کے مالک کے ہیں۔
- `http` والے لنک صرف `localhost` پر دکھتے ہیں، آن لائن `https` سائٹ پر نہیں۔
- لسٹ تازہ کرنے کا طریقہ `tools/build-channels.mjs` کے شروع میں لکھا ہے۔
