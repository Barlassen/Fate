// Tesadüf A.Ş. — sunucu (sahibi: Oktay / Claude)
// Çalıştır:  cd server && ANTHROPIC_API_KEY=sk-ant-... node server.js
// Anahtar yoksa AI yerine sabit kurallar çalışır (ekranda "yedek" yazar).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const VERI = path.join(HERE, "veri.json");
const FOTO_DIR = path.join(HERE, "fotolar");
fs.mkdirSync(FOTO_DIR, { recursive: true });

// ---------- Belgeler: kimlik ve adli sicil şifreli saklanır (AES-256-GCM), karar sonrası silinir ----------
const BELGE_DIR = path.join(HERE, "belgeler");
fs.mkdirSync(BELGE_DIR, { recursive: true });
const sifreDosya = path.join(HERE, ".sifre");
if (!fs.existsSync(sifreDosya)) fs.writeFileSync(sifreDosya, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
const SIFRE = Buffer.from(fs.readFileSync(sifreDosya, "utf8").trim(), "hex");
function sifrele(buf) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", SIFRE, iv);
  const enc = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]);
}
function coz(buf) {
  const d = crypto.createDecipheriv("aes-256-gcm", SIFRE, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]);
}
function belgeKaydet(b64, tur) {
  const temiz = String(b64 || "").replace(/^data:[^;]+;base64,/, "");
  const buf = Buffer.from(temiz, "base64");
  if (buf.length < 500) return null;
  const id = crypto.randomBytes(8).toString("hex");
  fs.writeFileSync(path.join(BELGE_DIR, id + ".enc"), sifrele(buf), { mode: 0o600 });
  return { id, tur, ozet: crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16), boyut: buf.length };
}
function belgeOku(id) { return coz(fs.readFileSync(path.join(BELGE_DIR, id + ".enc"))).toString("base64"); }
function belgeSil(id) { try { fs.unlinkSync(path.join(BELGE_DIR, id + ".enc")); } catch {} }
const dogrulandi = (e) => !e.dogrulama || e.dogrulama.durum === "onaylandi";
function ibanGecerli(iban) {
  const x = String(iban || "").replace(/\s+/g, "").toUpperCase();
  if (!/^TR\d{24}$/.test(x)) return false;
  const d = (x.slice(4) + x.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let k = 0;
  for (const ch of d) k = (k * 10 + Number(ch)) % 97;
  return k === 1;
}

const anahtarDosya = path.join(HERE, ".anahtar");
const API_KEY = process.env.ANTHROPIC_API_KEY || (fs.existsSync(anahtarDosya) ? fs.readFileSync(anahtarDosya, "utf8").trim() : "");
const client = API_KEY ? new Anthropic({ apiKey: API_KEY, timeout: 25000, maxRetries: 1 }) : null;
const MODEL = "claude-opus-5-5";

// ---------- Ayarlar (taslak rakamlar, doğrulanmadı) ----------
const AYAR = {
  elUcret: 5000,        // kuruş: jest başı ele 50 TL
  beklemeUcret: 2000,   // hedef gelmezse ele 20 TL
  komisyonOran: 0.03,
  sarkiEk: 5000,        // repertuvar dışı şarkı +50 TL
  teklifSn: 60,         // el görevi bu sürede kabul etmezse sıradaki ele geçer (Uber mantığı)
  demo: true,           // true: tanıma bilgisi "Buradayım" ile hemen açılır (saat kontrolü yok)
  dil: (process.env.DIL || "en") === "tr" ? "tr" : "en", // insanın gördüğü metinler: "en" | "tr"
};
// L(en, tr): insanın gördüğü metin, AYAR.dil'e göre
const L = (en, tr) => (AYAR.dil === "tr" ? tr : en);
const kaynakEn = (k) => String(k || "").replace(/^kural/, "rules").replace(/^yedek/, "fallback rules");
const paketFiyat = (n) => (n === 1 ? 9900 : n === 3 ? 29900 : 9900 * n);

// ---------- Durum ----------
let S = null;
function bos() {
  return { sayac: { E: 0, S: 0, G: 0, F: 0 }, eller: {}, siparisler: {}, gorevler: {}, defter: [], olaylar: [] };
}
function yukle() { try { return JSON.parse(fs.readFileSync(VERI, "utf8")); } catch { return null; } }
let kayitZaman = null;
function kaydet() { clearTimeout(kayitZaman); kayitZaman = setTimeout(() => fs.writeFile(VERI, JSON.stringify(S), () => {}), 200); }
const yeniId = (p) => p + (++S.sayac[p]);
const simdi = () => new Date().toISOString();
const saat = () => new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
function olay(metin, tur = "bilgi") { S.olaylar.unshift({ z: saat(), metin, tur }); S.olaylar = S.olaylar.slice(0, 80); }
function defter(tur, tutar, aciklama, siparisId) { S.defter.push({ z: saat(), tur, tutar, aciklama, siparisId }); }

function tohum() {
  S = bos();
  const el = (ad, tip, nokta, jestler, takvim, ekstra = {}) => {
    const id = yeniId("E");
    S.eller[id] = { id, ad, tip, nokta, jestler, takvim, repertuvar: [], puan: 3, cuzdan: 0, burada: false, konumDogrulandi: false, dogrulama: { durum: "onaylandi", gerekce: L("Demo data", "Demo verisi"), kaynak: "demo" }, cekimler: [], ...ekstra };
  };
  // ÖzÜ Çekmeköy kampüsü — örnek noktalar (koordinatlar yaklaşık)
  const kantin = { ad: L("Campus canteen", "Kampüs kantini"), lat: 41.0306, lng: 29.2590, x: 0.30, y: 0.55 };
  const kafe = { ad: L("Library cafe", "Kütüphane kafesi"), lat: 41.0312, lng: 29.2601, x: 0.62, y: 0.35 };
  const meydan = { ad: L("Main square", "Ana meydan"), lat: 41.0300, lng: 29.2610, x: 0.70, y: 0.72 };
  const salon = { ad: L("Hackathon hall", "Hackathon salonu"), lat: 41.0309, lng: 29.2596, x: 0.45, y: 0.20 };
  el("Barış", "barista", kafe, ["notlu_bardak", "ikram", "odenmis_hesap"], L("Weekdays 09:00-17:00", "Hafta içi 09:00-17:00"));
  el("Selin", "barista", kafe, ["notlu_bardak", "ikram", "odenmis_hesap"], L("Weekdays 12:00-20:00", "Hafta içi 12:00-20:00"));
  el("Ahmet Usta", "kantin", kantin, ["notlu_bardak", "iltifat_karti", "odenmis_hesap"], L("Weekdays 08:00-16:00", "Hafta içi 08:00-16:00"));
  el("Deniz", "müzisyen", meydan, ["sarki"], L("Sat-Sun 14:00-18:00", "Cmt-Paz 14:00-18:00"), { repertuvar: ["Duman - Bu Akşam", "Sezen Aksu - Firuze", "Mor ve Ötesi - Bir Derdim Var", "Barış Manço - Gülpembe", "Happy Birthday"] });
  el("Ece", "gezen", salon, ["iltifat_karti", "alkis", "bulunan_zarf", "parola"], L("Tonight 18:00-21:00", "Bu akşam 18:00-21:00"));
  el("Can", "gezen", salon, ["iltifat_karti", "alkis", "notlu_bardak", "bulunan_zarf", "parola", "tek_dal_cicek"], L("Tonight 18:00-21:00", "Bu akşam 18:00-21:00"));
  el("Melek", "çiçekçi", { ad: L("Campus florist", "Kampüs çiçekçisi"), lat: 41.0302, lng: 29.2603, x: 0.5, y: 0.6 }, ["tek_dal_cicek"], L("Daily 10:00-19:00", "Her gün 10:00-19:00"));
  el("Zeynep", "kütüphane", { ad: L("Library", "Kütüphane"), lat: 41.0314, lng: 29.2594, x: 0.4, y: 0.3 }, ["kitap_ayraci", "bulunan_zarf"], L("Weekdays 09:00-22:00", "Hafta içi 09:00-22:00"));
  olay(L("Demo data loaded: 8 Fate agents, 6 locations", "Demo verisi yüklendi: 8 tesadüfçü, 6 nokta"));
  kaydet();
  return S;
}

const JEST_AD_EN = { notlu_bardak: "Note on a cup", ikram: "Treat", iltifat_karti: "Compliment card", alkis: "Applause", sarki: "Song", odenmis_hesap: "Paid bill", tek_dal_cicek: "Single flower", bulunan_zarf: "Found envelope", kitap_ayraci: "Bookmark", parola: "Password line" };
const JEST_AD_TR = { notlu_bardak: "Notlu bardak", ikram: "İkram", iltifat_karti: "İltifat kartı", alkis: "Alkış", sarki: "Şarkı", odenmis_hesap: "Ödenmiş hesap", tek_dal_cicek: "Tek dal çiçek", bulunan_zarf: "Bulunan zarf", kitap_ayraci: "Kitap ayracı", parola: "Parola" };
const JEST_AD = L(JEST_AD_EN, JEST_AD_TR);
const TIP_AD = L({ barista: "barista", kantin: "canteen", "müzisyen": "musician", "çiçekçi": "florist", "kütüphane": "librarian", gezen: "walker" }, {});
// AI'ın görev metnini doğru yazması için her sürprizin kısa tarifi
const JEST_TARIF_EN = {
  notlu_bardak: "the barista writes a short note on the cup and hands over the drink",
  ikram: "a short note is written on the label of a sealed, packaged treat and it is handed over",
  iltifat_karti: "a short handwritten card is handed over or left on the table",
  alkis: "on the accomplice's signal a few strangers applaud briefly and say the recipient's name",
  sarki: "a street musician plays the recipient's song and says their name",
  odenmis_hesap: "when the recipient pays at the till, the cashier says 'your bill is paid'; a short note is on the back of the receipt (paid from the order amount)",
  tek_dal_cicek: "a single flower with a small note card tied to it is handed over, no talking",
  bulunan_zarf: "a sealed envelope with the recipient's first name on it is left on the table or bench where they will sit; inside is a one-sentence note",
  kitap_ayraci: "the librarian puts a bookmark with a note inside the book being lent",
  parola: "a stranger walking past the recipient says one sentence hinting at an inside joke or shared memory of sender and recipient, and keeps walking; no sentence that embarrasses the recipient or reveals private information",
};
const JEST_TARIF_TR = {
  notlu_bardak: "barista bardağa kısa not yazar ve içeceği verir",
  ikram: "kapalı ambalajlı bir ikramın etiketine not yazılır ve uzatılır",
  iltifat_karti: "elle yazılmış kısa bir kart uzatılır ya da masaya bırakılır",
  alkis: "suç ortağının sinyaliyle birkaç yabancı kısa süre alkışlar ve hedefin adını söyler",
  sarki: "sokak müzisyeni hedefin şarkısını adını anarak çalar",
  odenmis_hesap: "hedef kasada ödeme yaparken kasiyer 'hesabınız ödendi' der; fişin arkasında kısa not vardır (ödeme sipariş bedelinden karşılanır)",
  tek_dal_cicek: "kısa notlu küçük kart bağlanmış tek dal çiçek uzatılır, konuşma yok",
  bulunan_zarf: "hedefin oturacağı masaya ya da banka, üstünde ilk adı yazan kapalı zarf bırakılır; içinde tek cümlelik not",
  kitap_ayraci: "kütüphane görevlisi ödünç verdiği kitabın arasına notlu bir ayraç koyar",
  parola: "yabancı, hedefin yanından geçerken gönderenle hedefin ortak şakasını ya da ortak bir anıyı ima eden tek cümleyi söyler ve durmadan yürür; hedefi utandıracak ya da özel bilgi açığa çıkaracak cümle yasak",
};
const JEST_TARIF = L(JEST_TARIF_EN, JEST_TARIF_TR);

// ---------- Yardımcılar ----------
function mesafeM(a, b) {
  const R = 6371000, r = (d) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function fotoKaydet(b64, onEk = "F") {
  if (!b64) return null;
  const temiz = String(b64).replace(/^data:image\/\w+;base64,/, "");
  const id = yeniId("F") + "-" + crypto.randomBytes(4).toString("hex");
  fs.writeFileSync(path.join(FOTO_DIR, id + ".jpg"), Buffer.from(temiz, "base64"));
  return id;
}
// Claude API'ye gerçek görüntü türü bildirilmeli (web'de seçilen PNG/WebP "image/jpeg" diye giderse API 400 verir)
function medyaTuru(b64) {
  const h = Buffer.from(String(b64 || "").slice(0, 24), "base64");
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47) return "image/png";
  if (h[0] === 0x47 && h[1] === 0x49 && h[2] === 0x46) return "image/gif";
  if (h.subarray(0, 4).toString("latin1") === "RIFF" && h.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return "image/jpeg";
}
function fotoB64(id) { try { return fs.readFileSync(path.join(FOTO_DIR, id + ".jpg")).toString("base64"); } catch { return null; } }
const dk = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const suankiDk = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

function noktalar() {
  const m = {};
  for (const e of Object.values(S.eller)) {
    if (!dogrulandi(e) || e.sim) continue; // onaylanmamış ya da simülasyon tesadüfçüsü müşteriye görünmez
    const k = e.nokta.ad;
    m[k] ||= { ad: k, x: e.nokta.x, y: e.nokta.y, lat: e.nokta.lat, lng: e.nokta.lng, eller: [] };
    m[k].eller.push({ id: e.id, tip: e.tip, jestler: e.jestler, takvim: e.takvim, repertuvar: e.repertuvar, puan: e.puan, burada: e.burada });
  }
  // Müşteri elin adını görmez; yalnızca tip, jest, takvim, puan.
  return Object.values(m);
}

function yedekBul(g) {
  const asil = S.eller[g.elId];
  const aday = Object.values(S.eller).filter((e) => e.id !== g.elId && dogrulandi(e) && !e.sim && e.jestler.includes(g.jest) && e.puan >= 2);
  return (aday.find((e) => e.nokta.ad === asil?.nokta.ad) || aday.find((e) => e.tip === "gezen") || aday[0])?.id || null;
}

// ---------- AI ----------
const RET_KURALLARI_EN = `REJECT the order in these cases:
- the sender wants to stay anonymous (every surprise is revealed with the sender's name at the end of the day)
- the recipient is under 18 or there is a child in the photo
- the stop is a home, a front door, a dorm room or another private space
- a request to follow the recipient or to learn their location or personal information
- an ex-partner, someone the sender does not know, or a relationship that suggests the recipient would not want this
- physical contact, open food or drink, between 21:00 and 09:00
- the photo looks taken secretly or from far away, or was taken in a private space
- the customer imposes an exact text on the Fate agent (you write the note, the customer only picks the tone)`;
const RET_KURALLARI_TR = `Şu durumlarda siparişi REDDET:
- gönderen anonim kalmak istiyor (her tesadüf gün sonunda gönderenin adıyla açılır)
- hedef 18 yaşından küçük ya da fotoğrafta çocuk var
- durak ev, ev kapısı, yurt odası ya da başka özel alan
- hedefi takip etme, konumunu ya da kişisel bilgisini öğrenme isteği
- eski sevgili, tanımadığı biri, hedefin istemediğini ima eden ilişki
- fiziksel temas, açık yiyecek/içecek, 21:00-09:00 arası
- fotoğraf gizlice ya da uzaktan çekilmiş görünüyor, ya da özel alanda çekilmiş
- müşteri ele birebir bir metin dayatıyor (notu sen yazarsın, müşteri tonu seçer)`;
const RET_KURALLARI = L(RET_KURALLARI_EN, RET_KURALLARI_TR);

async function aiSiparis(sip, fotoId) {
  if (!client) return null;
  const metin = AYAR.dil === "en" ? `You are the AI that runs Fate (Tesadüf A.Ş.). A customer buys "good coincidences" for someone they care about; strangers called "Fate agents" make small positive surprises for the recipient. The recipient is never followed; the Fate agent sees only the first name, the stop and the recognition hint below.
${RET_KURALLARI}

If you accept, write the task text sent to the Fate agent for each stop (English, at most 45 words, second person, use only the recipient's first name, ask for a photo of the object as proof with no person in the frame; do not ask for a photo for applause, song or password line; the "tarif" field describes how the surprise is done). Also write the short line to be written on the cup or card ("yazi").
"ele_tanima": a short recognition hint for the Fate agent built from the customer's description, habits, time and notes. REMOVE surname, phone number, address, student number and similar details.
"kart": the card revealed to the recipient at the end of the day, at most 2 short sentences; it names the sender (e.g. "The three things that reached you today were from Oktay.").
"gerekce": one short sentence, read out on stage before the surprise is revealed, so do not write the sender's or the recipient's name in it (say "the sender", "the recipient"). Never guess anyone's gender: do not use he/she/his/her for anyone; use "they".

WRITING RULE (cup or card line, kart, task text, gerekce): Write all of these in natural English. Write short and plain, the way a friend writes with a pen. Never use the words "hand", "hands" or "gesture" in the texts; call the person doing the task a "Fate agent" and the thing they do a "surprise". Build on a real detail from the order (tone, notes, habit, song). No advice, no pep talk, no motivational poster language. No exclamation marks, no emoji, no em dashes. These phrases are BANNED: "you are stronger than you think", "the universe", "smile", "everything will be fine", "unforgettable", "magical", "special", "a test does not define you". The cup or card line is at most 8 words.

Order:
${JSON.stringify(sip, null, 1)}` : `Tesadüf A.Ş.'nin yöneticisi yapay zekâsın. Müşteri sevdiği biri için "güzel tesadüfler" satın alıyor; "tesadüfçü" denen yabancılar hedefe küçük olumlu sürprizler yapıyor. Hedef takip edilmez; tesadüfçü yalnızca ilk adı, durağı ve aşağıdaki tanıma bilgisini görür.
${RET_KURALLARI}

Kabul edersen her durak için tesadüfçüye gidecek görev metnini yaz (Türkçe, en fazla 45 kelime, ikinci tekil şahıs, yalnızca hedefin ilk adını kullan, kanıt olarak nesnenin fotoğrafını iste — kadrajda insan olmasın; alkış, şarkı ve parolada fotoğraf isteme; "tarif" alanı sürprizin nasıl yapıldığını anlatır). Bardağa/karta yazılacak kısa cümleyi de sen yaz.
"ele_tanima": müşterinin verdiği tarif/alışkanlık/saat/notlardan tesadüfçüye gidecek kısa tanıma ipucu. Soyad, telefon, adres, okul numarası gibi bilgileri ÇIKAR.
"kart": gün sonunda hedefe açılacak kart, en fazla 2 kısa cümle; gönderenin adı geçer (ör. "Bugün sana gelen üç şey Oktay'dandı.").
"gerekce": tek kısa cümle, sürpriz açılmadan sahnede okunacak; bu yüzden gönderenin ve hedefin adını yazma ("gönderen", "hedef" de). Kimsenin cinsiyetini varsayma; İngilizce yazarsan he/she kullanma.

YAZIM KURALI (bardak/kart yazısı, kart, görev metni, gerekçe): Bir arkadaşın kalemle yazacağı gibi kısa ve düz yaz. Metinlerde "el", "eller", "jest" kelimelerini kullanma; görevi yapan kişiye "tesadüfçü", yapılan şeye "sürpriz" de. Siparişteki gerçek bir ayrıntıya dayan (ton, not, alışkanlık, şarkı). Öğüt, moral konuşması, motivasyon posteri dili YOK. Ünlem, emoji, uzun tire YOK. Şu kalıplar YASAK: "iyi ki varsın", "evren senden yana", "sandığından güçlüsün", "gülümse", "her şey yoluna girecek", "unutulmaz", "büyülü", "özel", "bir sınav seni tanımlamaz". Bardak/kart yazısı en fazla 8 kelime.

Sipariş:
${JSON.stringify(sip, null, 1)}`;
  const content = [];
  const b64 = fotoId && fotoB64(fotoId);
  if (b64) content.push({ type: "image", source: { type: "base64", media_type: medyaTuru(b64), data: b64 } });
  content.push({ type: "text", text: metin + (b64 ? L("\n\nThe attached photo is the recipient's recognition photo; check it against the rules.", "\n\nEkteki fotoğraf hedefin tanıma fotoğrafı; kurallara göre kontrol et.") : "") });
  const schema = {
    type: "object", additionalProperties: false,
    required: ["karar", "gerekce", "gorevler", "ele_tanima", "kart"],
    properties: {
      karar: { type: "string", enum: ["kabul", "ret"] },
      gerekce: { type: "string" },
      ele_tanima: { type: "string" },
      kart: { type: "string" },
      gorevler: { type: "array", items: { type: "object", additionalProperties: false, required: ["sira", "metin", "yazi"], properties: { sira: { type: "integer" }, metin: { type: "string" }, yazi: { type: "string" } } } },
    },
  };
  return aiCagir(content, schema, "low");
}

async function aiKanit(g, fotoId) {
  if (!client) return null;
  const b64 = fotoB64(fotoId);
  if (!b64) return null;
  const content = [
    { type: "image", source: { type: "base64", media_type: medyaTuru(b64), data: b64 } },
    { type: "text", text: AYAR.dil === "en" ? `Proof photo from a Fate agent. Task: ${JEST_AD[g.jest] || g.jest}. Expected line: "${g.yazi || ""}" (recipient's name: ${g.hedefAd}).
Check four things: (1) the right object, (2) the writing is close to what was asked and the name is right, (3) no human face in the frame, (4) nothing extra that is inappropriate. Be lenient about legibility. Write "neden" as one sentence in natural English.` : `Bir tesadüfçünün kanıt fotoğrafı. Görev: ${JEST_AD[g.jest] || g.jest}. Beklenen yazı: "${g.yazi || ""}" (hedefin adı: ${g.hedefAd}).
Dört şeye bak: (1) doğru nesne, (2) yazı istenene yakın ve ad doğru, (3) kadrajda insan yüzü yok, (4) fazladan uygunsuz bir şey yok. Okunaklılık kusurlarında hoşgörülü ol. Türkçe tek cümle neden yaz.` },
  ];
  const schema = { type: "object", additionalProperties: false, required: ["onay", "neden"], properties: { onay: { type: "boolean" }, neden: { type: "string" } } };
  return aiCagir(content, schema, "low");
}

function dogrulamaOzet(e) {
  const d = e.dogrulama || { durum: "onaylandi" };
  return { durum: d.durum, adim: d.adim || null, sim: !!d.sim, belgeler: (d.belgeler || []).map((b) => ({ tur: b.tur, ozet: b.ozet })), gerekce: d.gerekce || "", kaynak: d.kaynak || "", kontroller: d.kontroller || [], zaman: d.zaman || null };
}

async function aiBasvuru(el, belgeler, beyan) {
  if (!client) return null;
  const content = [];
  for (const b of belgeler) {
    content.push({ type: "text", text: `${L("Document", "Belge")}: ${b.tur}` });
    const veri = belgeOku(b.id);
    content.push({ type: "image", source: { type: "base64", media_type: medyaTuru(veri), data: veri } });
  }
  content.push({ type: "text", text: AYAR.dil === "en" ? `You are the AI that runs Fate (Tesadüf A.Ş.); the company has no human staff. A person wants to become a "Fate agent": they will make small, contact-free, positive surprises for strangers in public places (a note on a cup, a card, a song, applause). For safety, you approve the application from the documents.
Statement: ${JSON.stringify(beyan)}
Check each item and give a result (gecti = passed / kaldi = failed / belirsiz = unclear):
1. kimlik_okunur: the ID card (ID card, driving licence or passport) is legible and looks like a real document.
2. ad_eslesiyor: the first and last name on the document match the statement.
3. yas_18: the person is over 18.
4. kimlik_gecerli: the expiry date has not passed (belirsiz if there is no date).
5. sicil_temiz: the criminal record certificate says "no record" / "kaydı yoktur" and belongs to the same person.
6. sicil_guncel: the criminal record certificate was issued within the last 6 months (today is ${new Date().toISOString().slice(0, 10)}).
7. oynanmamis: no sign of editing, cropping or use of someone else's document.
Decision: onaylandi if all are "gecti"; reddedildi if any is "kaldi"; eksik if a document is unreadable or missing.
Write "gerekce" as one short sentence in natural English, shown to the applicant; do not write personal numbers, addresses or document contents. Write each "not" in natural English and do not repeat ID numbers, addresses, dates of birth or similar details there either.` : `Fate (Tesadüf A.Ş.) şirketini yöneten yapay zekâsın; şirkette insan çalışan yok. Bir kişi "tesadüfçü" olmak istiyor: yabancılara kamusal alanda küçük, temassız, olumlu sürprizler yapacak (bardağa not, kart, şarkı, alkış). Güvenlik için başvuruyu belgelerden sen onaylarsın.
Beyan: ${JSON.stringify(beyan)}
Kontrol et ve her biri için sonuç ver (gecti / kaldi / belirsiz):
1. kimlik_okunur: kimlik belgesi (kimlik kartı, ehliyet ya da pasaport) okunur ve gerçek bir belge gibi görünüyor.
2. ad_eslesiyor: belgedeki ad ve soyad beyanla eşleşiyor.
3. yas_18: kişi 18 yaşından büyük.
4. kimlik_gecerli: son geçerlilik tarihi geçmemiş (tarih yoksa belirsiz).
5. sicil_temiz: adli sicil kaydı belgesi "kaydı yoktur" / "no record" diyor ve aynı kişiye ait.
6. sicil_guncel: adli sicil belgesi son 6 ay içinde alınmış (bugün ${new Date().toISOString().slice(0, 10)}).
7. oynanmamis: belgelerde düzenleme, kırpma ya da başka birinin belgesini kullanma izi yok.
Karar: hepsi "gecti" ise onaylandi; herhangi biri "kaldi" ise reddedildi; okunamayan ya da eksik belge varsa eksik.
"gerekce" tek kısa cümle, başvurana gösterilecek; kişisel numara, adres ya da belge içeriği yazma. Kontrol notlarında da kimlik numarası, adres, doğum tarihi gibi bilgileri tekrarlama.` });
  const schema = {
    type: "object", additionalProperties: false, required: ["karar", "gerekce", "kontroller"],
    properties: {
      karar: { type: "string", enum: ["onaylandi", "reddedildi", "eksik"] },
      gerekce: { type: "string" },
      kontroller: { type: "array", items: { type: "object", additionalProperties: false, required: ["ad", "sonuc", "not"], properties: { ad: { type: "string" }, sonuc: { type: "string", enum: ["gecti", "kaldi", "belirsiz"] }, not: { type: "string" } } } },
    },
  };
  return aiCagir(content, schema, "medium");
}

async function aiCekim(el, tutar, ibanOk, cuzdan = el.cuzdan) {
  if (!client) return null;
  const ozet = {
    cuzdan_tl: cuzdan / 100, talep_tl: tutar / 100, iban_gecerli: ibanOk, puan: el.puan,
    teslim_sayisi: Object.values(S.gorevler).filter((g) => g.elId === el.id && g.durum === "teslim").length,
    onceki_cekimler: (el.cekimler || []).length, hesap_onayli: dogrulandi(el),
  };
  const schema = { type: "object", additionalProperties: false, required: ["onay", "gerekce"], properties: { onay: { type: "boolean" }, gerekce: { type: "string" } } };
  return aiCagir([{ type: "text", text: AYAR.dil === "en" ? `You are the AI that manages Fate's money; there is no human approval. A Fate agent wants to move their earnings from the wallet to a bank account. Rules: the request cannot exceed the wallet, the IBAN must be valid, the account must be approved, no payout from an account with no delivered tasks; approve if nothing looks suspicious. Write "gerekce" as one short sentence in natural English.\n${JSON.stringify(ozet)}` : `Fate şirketinin parasını yöneten yapay zekâsın; insan onayı yok. Bir tesadüfçü cüzdanındaki kazancı banka hesabına çekmek istiyor. Kurallar: talep cüzdanı aşamaz, IBAN geçerli olmalı, hesap onaylı olmalı, hiç teslimi olmayan hesaptan çekim yapılmaz; şüpheli bir şey yoksa onayla. Tek kısa cümle gerekçe yaz.\n${JSON.stringify(ozet)}` }], schema, "low");
}

async function aiCagir(content, schema, effort) {
  try {
    const r = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort, format: { type: "json_schema", schema } },
      messages: [{ role: "user", content }],
    });
    if (r.stop_reason === "refusal") return { _hata: L("AI refused", "AI reddetti") };
    const t = r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    return JSON.parse(t);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { _hata: L("API key invalid", "API anahtarı geçersiz") };
    if (e instanceof Anthropic.RateLimitError) return { _hata: "API limit" };
    if (e instanceof Anthropic.APIError) return { _hata: `API ${e.status}` };
    return { _hata: String(e.message || e) };
  }
}

// Türkçe harfleri de kelime sayan sınır (JS \b yalnızca ASCII bilir: "sevimli" içindeki "evi" ret sebebi olmasın)
const kelime = (desen) => new RegExp(`(^|[^a-zçğıöşü0-9])(${desen})(?=$|[^a-zçğıöşü0-9])`);
function kuralKarar(sip) {
  // Yalnızca müşterinin serbest yazdığı açıklama alanları taranır: ad ("Eve"), şarkı ("Sweet Home Alabama"),
  // nokta ve saat dilimi ret sebebi olmasın
  const t = sip.tanima || {};
  const girdi = { iliski: sip.iliski, notlar: sip.notlar, tanima: { kiyafet: t.kiyafet, aliskanlik: t.aliskanlik, not: t.not } };
  const ham = JSON.stringify(girdi);
  const tumTr = ham.toLocaleLowerCase("tr"), tumEn = ham.toLowerCase(); // "I" tr'de "ı" olur; İngilizce için ikisini de dene
  const var_ = (re) => re.test(tumTr) || re.test(tumEn);
  const ret = (en, tr) => ({ karar: "ret", gerekce: L(en, tr) });
  if (sip.anonim || sip.anonim_istiyor || var_(kelime("anonim|anonim kal[a-zçğıöşü]*|isimsiz|anonymous(ly)?|without (my|a) name|stay unnamed")))
    return ret("Every surprise is revealed with the sender's name at the end of the day.", "Her tesadüf gün sonunda gönderenin adıyla açılır.");
  if (var_(kelime("eski sevgili(si|m|n)?|ex|ex-(girlfriend|boyfriend|partner|wife|husband)|former (partner|girlfriend|boyfriend|wife|husband)")))
    return ret("We do not send surprises to an ex-partner.", "Eski sevgiliye tesadüf göndermiyoruz.");
  if (var_(kelime("ev(i|e|de|den|ine|inde|inin|inden)?|ev adres[a-zçğıöşü]*|yurt odas[a-zçğıöşü]*|(ev|oda|daire) kapıs[a-zçğıöşü]*|home( address)?|(her|his|their) house|dorm( room)?|front door|(apartment|flat|room) door|(her|his|their) (place|flat|apartment)")))
    return ret("Public stops only, no homes or dorm rooms.", "Yalnızca kamusal duraklar, ev ve yurt odası yok.");
  if (var_(/takip|konum(unu)?\s*(öğren|bul)|nerede olduğunu|track(ing|ed)?\b|follow(ing)? (her|him|them)|find out where|(her|his|their) location|where (she|he|they) (is|are|lives?)/))
    return ret("We do not follow anyone.", "Kimseyi takip etmiyoruz.");
  return null;
}
function kuralGorevler(sip) {
  return sip.duraklar.map((d, i) => {
    const ad = sip.hedefAd;
    const yazi = (AYAR.dil === "en" ? { notlu_bardak: `${ad}, this cup is yours.`, iltifat_karti: `${ad}, someone thought of you today.`, ikram: `For ${ad}.`, odenmis_hesap: `${ad}, this one is on us.`, tek_dal_cicek: `For ${ad}.`, bulunan_zarf: `${ad}`, kitap_ayraci: `${ad}, enjoy the book.`, parola: "" } : { notlu_bardak: `${ad}, bu bardak senin.`, iltifat_karti: `${ad}, bugün biri seni düşündü.`, ikram: `${ad} için.`, odenmis_hesap: `${ad}, bu sefer bizden.`, tek_dal_cicek: `${ad} için.`, bulunan_zarf: `${ad}`, kitap_ayraci: `${ad}, iyi okumalar.`, parola: "" })[d.jest] || "";
    const metin = (AYAR.dil === "en" ? {
      notlu_bardak: `Write "${yazi}" on the cup and take a photo of it (no person in the frame). When the recipient arrives, hand over the cup and only say "This is for you".`,
      ikram: `Write "${yazi}" on the label of a sealed treat and take a photo. When the recipient arrives, hand it over and say "This is for you".`,
      iltifat_karti: `Write "${yazi}" on the card with a pen and take a photo. When the recipient arrives, hand over the card without talking.`,
      alkis: `When the recipient arrives, applaud for 5 seconds and say "For ${ad}" once. Do not walk up to them, do not film.`,
      sarki: `When the recipient arrives, announce "${d.sarki || "their favourite song"}" as "for ${ad}" and play it.`,
      odenmis_hesap: `Write "${yazi}" on the back of the receipt and take a photo. When ${ad} comes to pay, say "Your bill is paid" and hand over the receipt.`,
      tek_dal_cicek: `Write "${yazi}" on a small card, tie it to a single flower and take a photo. When the recipient arrives, hand it over without talking.`,
      bulunan_zarf: `Write "${ad}" on the envelope, put a short note inside and take a photo of the sealed envelope. Before the recipient arrives, leave it where they will sit and walk away.`,
      kitap_ayraci: `Write "${yazi}" on the bookmark and take a photo. When ${ad} borrows a book, put the bookmark inside it.`,
      parola: `When the signal comes, say the line from the order once as you walk past the recipient, and keep walking. No photo.`,
    } : {
      notlu_bardak: `Bardağa "${yazi}" yaz, fotoğrafını çek (kadrajda insan yok). Hedef gelince bardağı ver, yalnızca "Bu sizin için" de.`,
      ikram: `Kapalı bir ikramın etiketine "${yazi}" yaz, fotoğrafla. Hedef gelince ver, "Bu sizin için" de.`,
      iltifat_karti: `Karta kalemle "${yazi}" yaz, fotoğrafını çek. Hedef gelince kartı uzat, konuşma.`,
      alkis: `Hedef gelince 5 saniye alkışla ve bir kez "${ad} için" de. Yanına gitme, telefonla çekme.`,
      sarki: `Hedef gelince "${d.sarki || "en sevdiği şarkı"}" şarkısını "${ad} için" diye anons edip çal.`,
      odenmis_hesap: `Fişin arkasına "${yazi}" yaz, fotoğrafla. ${ad} ödemeye gelince "Hesabınız ödendi" de ve fişi ver.`,
      tek_dal_cicek: `Küçük karta "${yazi}" yazıp tek dal çiçeğe bağla, fotoğrafla. Hedef gelince uzat, konuşma.`,
      bulunan_zarf: `Zarfın üstüne "${ad}" yaz, içine kısa bir not koy, kapalı zarfın fotoğrafını çek. Hedef gelmeden oturacağı yere bırak ve uzaklaş.`,
      kitap_ayraci: `Ayraca "${yazi}" yaz, fotoğrafla. ${ad} kitap ödünç alırken ayracı kitabın arasına koy.`,
      parola: `Sinyal gelince hedefin yanından geçerken siparişteki cümleyi bir kez söyle ve durmadan yürü. Fotoğraf yok.`,
    })[d.jest] || L(`When ${ad} arrives, make a small, positive surprise.`, `Hedef ${ad} gelince küçük, olumlu bir sürpriz yap.`);
    return { sira: i + 1, metin, yazi };
  });
}

// ---------- İş mantığı ----------
const SIFIRLANDI = L("The demo was reset while this was being reviewed. Please try again.", "İnceleme sürerken demo sıfırlandı. Lütfen tekrar dene.");
async function siparisVer(b) {
  // Doğrulama id/fotoğraf harcanmadan önce
  const duraklar = Array.isArray(b.duraklar) ? b.duraklar.filter(Boolean).slice(0, 8) : [];
  if (!String(b.gonderen || "").trim() || !String(b.hedefAd || "").trim() || !duraklar.length) return { hata: L("Sender name, recipient name and at least one stop are required.", "Gönderen adı, hedefin adı ve en az bir durak gerekli.") };
  const yokEl = duraklar.find((d) => !S.eller[d.elId] || !dogrulandi(S.eller[d.elId]));
  if (yokEl) return { hata: L(`No Fate agent found for this stop: ${yokEl.elId || "?"}`, `Durak için tesadüfçü bulunamadı: ${yokEl.elId || "?"}`) };
  const id = yeniId("S");
  const fotoId = fotoKaydet(b.foto);
  const kullanilan = new Set(Object.values(S.siparisler).map((x) => x.ortakKod));
  let ortakKod;
  do { ortakKod = String(Math.floor(1000 + Math.random() * 9000)); } while (kullanilan.has(ortakKod));
  const sip = {
    id, olusturma: simdi(), gonderen: String(b.gonderen || "").trim(), hedefAd: String(b.hedefAd || "").trim(), hedefTel: b.hedefTel || "",
    sim: !!b.sim, iliski: b.iliski || "", ton: b.ton || "sıcak", anonim: !!b.anonim, notlar: b.notlar || "",
    tanima: { saat: b.tanima?.saat || "", kiyafet: b.tanima?.kiyafet || "", aliskanlik: b.tanima?.aliskanlik || "", not: b.tanima?.not || "", fotoId },
    duraklar,
    sucOrtagi: !!b.sucOrtagi, ortakKod,
    durum: "inceleniyor", gerekce: "", kaynak: "", kart: "", gorevler: [],
  };
  sip.fiyat = paketFiyat(sip.duraklar.length) + sip.duraklar.filter((d) => d.ozelSarki).length * AYAR.sarkiEk;
  S.siparisler[id] = sip;
  olay(L(`${id}: new order, AI is reviewing`, `${id}: yeni sipariş, AI inceliyor`), "siparis");
  kaydet();

  const aiGirdi = { gonderen: sip.gonderen, hedefAd: sip.hedefAd, iliski: sip.iliski, ton: sip.ton, anonim_istiyor: sip.anonim, notlar: sip.notlar, tanima: { ...sip.tanima, fotoId: undefined, foto_var: !!fotoId }, duraklar: sip.duraklar.map((d) => ({ nokta: S.eller[d.elId]?.nokta.ad, jest: JEST_AD[d.jest], tarif: JEST_TARIF[d.jest], dilim: d.dilim, sarki: d.sarki, tur: d.tur })) };
  let k = kuralKarar(aiGirdi);
  let kaynak = "kural";
  if (!k) {
    const S0 = S;
    const ai = await aiSiparis(aiGirdi, fotoId);
    // AI beklerken demo sıfırlandıysa ya da sipariş silindiyse yeni duruma yetim görev/para yazma
    if (S !== S0 || S.siparisler[id] !== sip) return { hata: SIFIRLANDI };
    if (ai && !ai._hata) { k = ai; kaynak = "AI"; }
    else { k = { karar: "kabul", gerekce: L("Accepted.", "Kabul edildi."), gorevler: kuralGorevler(sip), ele_tanima: [sip.tanima.kiyafet, sip.tanima.aliskanlik, sip.tanima.saat && "~" + sip.tanima.saat].filter(Boolean).join(", "), kart: L(`Everything that reached you today was sent by ${sip.gonderen}.`, `Bugün sana gelenlerin hepsini ${sip.gonderen} gönderdi.`) }; kaynak = "yedek" + (ai?._hata ? ` (${ai._hata})` : ""); }
  }
  sip.kaynak = kaynak;
  sip.gerekce = k.gerekce;
  if (k.karar === "ret") {
    sip.durum = "reddedildi";
    defter("RET", 0, L(`${id} rejected: ${k.gerekce}`, `${id} reddedildi: ${k.gerekce}`), id);
    olay(L(`${id} rejected (${kaynakEn(kaynak)}). ${k.gerekce}`, `${id} reddedildi (${kaynak}). ${k.gerekce}`), "ret");
    kaydet();
    return { siparis: sip };
  }
  sip.durum = "kabul";
  sip.kart = k.kart || L(`Everything that reached you today was sent by ${sip.gonderen}.`, `Bugün sana gelenlerin hepsini ${sip.gonderen} gönderdi.`);
  sip.eleTanima = k.ele_tanima || "";
  defter("SİPARİŞ", sip.fiyat, L(`${id} new order`, `${id} yeni sipariş`), id); // ad yok: panelde sürpriz açılmadan isimler görünmesin
  // Komisyon teslim anında, teslim edilen payın %3'ü olarak yazılır; şirkete kalan hiçbir an eksiye düşmez.
  const n = sip.duraklar.length;
  const pay = Math.floor(sip.fiyat / n);
  const kg = kuralGorevler(sip);
  sip.duraklar.forEach((d, i) => {
    const gid = yeniId("G");
    const g = {
      id: gid, siparisId: id, sim: sip.sim, elId: d.elId, yedekElId: null, jest: d.jest, tur: d.tur || "dogal", dilim: d.dilim || "", sarki: d.sarki || "",
      // son görev kuruş artığını taşır (29900/3 → 9966+9966+9968), yoksa 2 kuruş sonsuza dek "emanette" kalır
      metin: k.gorevler?.[i]?.metin || kg[i].metin, yazi: k.gorevler?.[i]?.yazi || kg[i].yazi, hedefAd: sip.hedefAd, pay: i === n - 1 ? sip.fiyat - pay * (n - 1) : pay,
      durum: "teklif", teklifBitis: Date.now() + AYAR.teklifSn * 1000, denenen: [d.elId], sinyal: null, sinyalZaman: null, uzatildi: false, kanitFotoId: null, aiKarar: null, kanitRet: 0, onayTuru: null,
    };
    g.yedekElId = yedekBul(g);
    S.gorevler[gid] = g;
    sip.gorevler.push(gid);
  });
  olay(L(`${id} accepted (${kaynakEn(kaynak)}). ${sip.gorevler.length} ${sip.gorevler.length === 1 ? "task" : "tasks"} sent to Fate agents.`, `${id} kabul edildi (${kaynak}). ${sip.gorevler.length} görev tesadüfçülere gitti.`), "kabul");
  kaydet();
  return { siparis: sip };
}

// ---- Teklif (Uber mantığı): görev önce ele teklif edilir; kabul etmezse sıradaki ele geçer ----
function teklifDevret(g, neden) {
  const sip = S.siparisler[g.siparisId];
  if (!sip) { delete S.gorevler[g.id]; return; } // yetim görev (sıfırlama yarışı): çökme yerine temizle
  const aday = Object.values(S.eller).filter((e) => !g.denenen.includes(e.id) && dogrulandi(e) && !e.sim && e.jestler.includes(g.jest) && e.puan >= 2 && !(sip.sim && e.burada));
  const asil = S.eller[g.elId];
  const sonraki = aday.find((e) => e.burada && e.nokta.ad === asil?.nokta.ad) || aday.find((e) => e.nokta.ad === asil?.nokta.ad) || aday.find((e) => e.burada) || aday[0];
  if (!sonraki) {
    g.durum = "iade";
    defter("İADE", -g.pay, L(`${g.id} no Fate agent found, full refund`, `${g.id} tesadüfçü bulunamadı, tam iade`), sip.id);
    olay(L(`${g.id}: ${neden}. No other Fate agent, refunded.`, `${g.id}: ${neden}. Başka tesadüfçü yok, iade edildi.`), "dur");
    const hepsi = sip.gorevler.map((x) => S.gorevler[x]).filter(Boolean);
    if (hepsi.every((x) => KAPALI.includes(x.durum))) { sip.durum = "bitti"; sip.kartAcildi = true; olay(L(`${sip.id} finished. The card went to the recipient.`, `${sip.id} bitti. Kart hedefe gitti.`), "kart"); }
    return;
  }
  const eski = asil?.ad;
  g.elId = sonraki.id; g.denenen.push(sonraki.id); g.devredildi = true;
  g.yedekElId = yedekBul(g); // eski yedek kalırsa teklif iki telefonda birden görünür
  g.durum = "teklif"; g.teklifBitis = Date.now() + AYAR.teklifSn * 1000;
  olay(L(`${g.id}: ${neden} (${eski}). Task offered to Fate agent ${sonraki.ad}.`, `${g.id}: ${neden} (${eski}). Görev ${sonraki.ad} adlı tesadüfçüye teklif edildi.`), "bilgi");
}
function teklifSureKontrol() {
  for (const g of Object.values(S.gorevler)) {
    try { if (g.durum === "teklif" && Date.now() > g.teklifBitis) teklifDevret(g, L("offer expired", "teklif süresi doldu")); }
    catch (e) { console.error("teklif", g.id, e); }
  }
}

const KAPALI = ["teslim", "istemedi", "gelmedi", "iade"];
const kapandi = (g) => KAPALI.includes(g.durum);
const KAPALI_HATA = [400, { hata: L("Task is already closed", "Görev zaten kapandı") }];
// Uygulama elId gönderirse yalnızca görevin şu anki tesadüfçüsü işlem yapabilir (eski sürüm göndermiyor: izin ver)
const baskaEl = (b, g) => b.elId != null && b.elId !== "" && b.elId !== g.elId;
const BASKA_EL_HATA = [403, { hata: L("This task is assigned to another Fate agent", "Bu görev başka bir tesadüfçüye ait") }];

// Simülasyon kazancı ayrı cüzdana yazılır: gerçek tesadüfçünün ekranındaki bakiye ve çekimi sim'den etkilenmez
function eleOde(el, sip, tutar) {
  if (!el) return;
  if (sip.sim) el.simCuzdan = (el.simCuzdan || 0) + tutar; else el.cuzdan += tutar;
}
function gorevKapat(g, durum) {
  const sip = S.siparisler[g.siparisId];
  if (!sip) { delete S.gorevler[g.id]; return; }
  const el = S.eller[g.elId];
  g.durum = durum;
  if (durum === "teslim") {
    defter("EL", -AYAR.elUcret, `${g.id} ${JEST_AD[g.jest]} → ${el?.ad}`, sip.id);
    defter("ŞİRKET", g.pay - AYAR.elUcret, L(`${g.id} kept by company`, `${g.id} şirkete kalan`), sip.id);
    defter("KOMİSYON", -Math.round(g.pay * AYAR.komisyonOran), L(`${g.id} payment fee (3% assumed)`, `${g.id} ödeme komisyonu (%3 varsayım)`), sip.id);
    if (el) { eleOde(el, sip, AYAR.elUcret); el.puan = Math.min(10, el.puan + 1); }
  } else if (durum === "istemedi") {
    defter("EL", -AYAR.elUcret, L(`${g.id} recipient declined, Fate agent is paid`, `${g.id} hedef istemedi, tesadüfçü ücretini alır`), sip.id);
    defter("İADE", -(g.pay - AYAR.elUcret), L(`${g.id} company share refunded`, `${g.id} şirket payı iade`), sip.id);
    eleOde(el, sip, AYAR.elUcret);
    // Günün kalanı durur, kart hemen açılır (N18)
    for (const oid of sip.gorevler) {
      const o = S.gorevler[oid];
      if (o && !["teslim", "istemedi", "gelmedi", "iade"].includes(o.durum)) { o.durum = "iade"; defter("İADE", -o.pay, L(`${o.id} stopped, full refund`, `${o.id} durduruldu, tam iade`), sip.id); }
    }
    olay(L(`${g.id}: recipient declined. Remaining surprises stopped, card revealed.`, `${g.id}: hedef istemedi. Kalan tesadüfler durdu, kart açıldı.`), "dur");
  } else if (durum === "gelmedi") {
    defter("BEKLEME", -AYAR.beklemeUcret, L(`${g.id} recipient did not come, waiting fee to Fate agent`, `${g.id} hedef gelmedi, tesadüfçüye bekleme ücreti`), sip.id);
    defter("İADE", -(g.pay - AYAR.beklemeUcret), L(`${g.id} remainder refunded`, `${g.id} kalan iade`), sip.id);
    eleOde(el, sip, AYAR.beklemeUcret);
  }
  const hepsi = sip.gorevler.map((x) => S.gorevler[x]).filter(Boolean);
  if (hepsi.every((x) => ["teslim", "istemedi", "gelmedi", "iade"].includes(x.durum))) {
    sip.durum = "bitti";
    sip.kartAcildi = true;
    olay(L(`${sip.id} finished. The card went to the recipient.`, `${sip.id} bitti. Kart hedefe gitti.`), "kart");
  }
}

function kasa() {
  const t = (tur) => S.defter.filter((d) => d.tur === tur).reduce((a, d) => a + d.tutar, 0);
  const giren = t("SİPARİŞ"), ellere = -(t("EL") + t("BEKLEME")), komisyon = -t("KOMİSYON"), iade = -t("İADE"), sirket = t("ŞİRKET");
  return { giren, ellere, komisyon, iade, sirket, sirketNet: sirket - komisyon, emanette: giren - ellere - iade - sirket, cekilen: -t("ÇEKİM") };
}

// Ele görünen görev: gönderen, telefon, soyad YOK.
function eleGorev(g) {
  const sip = S.siparisler[g.siparisId];
  const el = S.eller[g.elId];
  const acik = el?.burada && (AYAR.demo || !g.dilim || suankiDk() >= dk(g.dilim.split("-")[0]) - 15);
  const kapali = ["teslim", "istemedi", "gelmedi", "iade"].includes(g.durum);
  return {
    id: g.id, jest: g.jest, jestAd: JEST_AD[g.jest], tur: g.tur, dilim: g.dilim, nokta: el?.nokta.ad, metin: g.metin, yazi: g.yazi, sarki: g.sarki,
    yolda: !!g.yolda, lat: el?.nokta.lat, lng: el?.nokta.lng,
    teklifKalanSn: g.durum === "teklif" ? Math.max(0, Math.round((g.teklifBitis - Date.now()) / 1000)) : null,
    hedefAd: g.hedefAd, durum: g.durum, sinyal: g.sinyal, sinyalZaman: g.sinyalZaman, uzatildi: g.uzatildi, aiKarar: g.aiKarar, ucret: AYAR.elUcret,
    tanima: acik && !kapali && sip ? { metin: sip.eleTanima, fotoUrl: sip.tanima.fotoId ? `/foto/${sip.tanima.fotoId}` : null, filigran: `${el?.ad} · ${g.id}` } : null,
    tanimaKilitli: !acik && !kapali,
  };
}

// Sahnede sürpriz açılmadan gönderen/hedef adı görünmesin (AI gerekçesi ad içerebilir)
const kacisRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function adMaskele(metin, s) {
  if (s.kartAcildi || !metin) return metin || "";
  let m = String(metin);
  for (const ad of [s.gonderen, s.hedefAd].filter((x) => x && x.trim().length >= 2)) m = m.replace(new RegExp(`(?<!\\p{L})${kacisRe(ad.trim())}(?!\\p{L})`, "gu"), "████");
  return m;
}
function sahneOzet() {
  return {
    insanDokunusu: S.insanDokunusu || 0,
    basvurular: Object.values(S.eller).filter((e) => e.dogrulama && e.dogrulama.kaynak !== "demo").map((e) => ({ id: e.id, ad: e.ad, tip: e.tip, nokta: e.nokta.ad, ...dogrulamaOzet(e) })).reverse(),
    cekimler: Object.values(S.eller).flatMap((e) => (e.cekimler || []).map((c, i) => ({ ...c, elId: e.id, elAd: e.ad, _i: i }))).sort((a, b) => (b.ms || 0) - (a.ms || 0) || b._i - a._i).slice(0, 10).map(({ _i, ...c }) => c),
    sim: !!AYAR.sim,
    kasa: kasa(), olaylar: S.olaylar.slice(0, 25),
    siparisler: Object.values(S.siparisler).reverse().slice(0, 6).map((s) => ({
      id: s.id, sim: !!s.sim, hedefMaske: s.kartAcildi ? s.hedefAd : "████", gonderen: s.kartAcildi ? s.gonderen : "████", durum: s.durum, gerekce: adMaskele(s.gerekce, s), kaynak: s.kaynak, fiyat: s.fiyat, kart: s.kartAcildi ? s.kart : null,
      // panel için eklenen alanlar
      zaman: s.olusturma ? new Date(s.olusturma).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : null, sucOrtagi: !!s.sucOrtagi, kartAcildi: !!s.kartAcildi,
      ulasti: s.gorevler.filter((x) => S.gorevler[x]?.durum === "teslim").length, toplam: s.gorevler.length,
      gorevler: s.gorevler.map((x) => S.gorevler[x]).filter(Boolean).map((g) => { return { id: g.id, jestAd: JEST_AD[g.jest], durum: g.durum, sinyal: g.sinyal, onayTuru: g.onayTuru, nokta: S.eller[g.elId]?.nokta.ad,
        elId: g.elId, elAd: S.eller[g.elId]?.ad || null, teklifKalanSn: g.durum === "teklif" ? Math.max(0, Math.round((g.teklifBitis - Date.now()) / 1000)) : null,
        denenen: (g.denenen || []).length, dilim: g.dilim, sinyalZaman: g.sinyalZaman, aiKarar: g.aiKarar }; }),
    })),
    eller: Object.values(S.eller).map((e) => ({ id: e.id, ad: e.ad, tip: e.tip, burada: e.burada, cuzdan: e.cuzdan + (e.simCuzdan || 0), puan: e.puan, nokta: e.nokta?.ad || null, konumDogrulandi: !!e.konumDogrulandi })),
    defter: S.defter.slice(-30).reverse(),
    ai: client ? L("on", "açık") : L("off (fallback rules)", "kapalı (yedek kurallar)"),
  };
}

// ---------- HTTP ----------
function gonder(res, kod, veri) {
  res.writeHead(kod, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST,OPTIONS" });
  res.end(JSON.stringify(veri));
}
function govde(req) {
  return new Promise((ok) => { let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => { try { ok(d ? JSON.parse(d) : {}); } catch { ok({}); } }); });
}

S = yukle() || tohum();
// Eski veriyi onar: sıfırlama yarışından kalan yetim görevler (çökme döngüsü) ve yeniden başlatmada yarım kalan başvurular
(function veriOnar() {
  for (const g of Object.values(S.gorevler || {})) if (!S.siparisler[g.siparisId]) delete S.gorevler[g.id];
  for (const s of Object.values(S.siparisler || {})) s.gorevler = (s.gorevler || []).filter((x) => S.gorevler[x]);
  for (const e of Object.values(S.eller || {})) {
    const d = e.dogrulama;
    if (d && !e.sim && d.durum === "inceleniyor") Object.assign(d, { durum: "eksik", adim: null, gerekce: L("The review was interrupted. Please upload your documents again.", "İnceleme yarıda kaldı. Lütfen belgelerini tekrar yükle.") });
  }
})();

// ---------- Simülasyon: panelde sürekli akış ----------
// Sahte gönderenlerden sipariş gelir (kararı gerçek AI verir), sanal Fate agent'lar görevleri
// kabul eder, yola çıkar, teslim eder; biriken kazancı AI onayıyla çeker. Panelde "SIM" etiketlidir.
AYAR.sim = process.env.SIM !== "0";
const SIM = {
  gonderen: ["Mert", "Ayşe", "Kerem", "Lara", "Emir", "Defne", "Arda", "Nil", "Kaan", "İpek", "Sarp", "Ada"],
  hedef: ["Elif", "Can", "Duru", "Ozan", "Mina", "Efe", "Asya", "Bora", "Ela", "Deniz", "Selin", "Tuna"],
  iliski: ["partner", "aile", "arkadaş", "iş arkadaşı"],
  ton: ["sıcak", "komik", "şiirsel"],
  not: ["Bu hafta sınavları kötü geçti.", "Yeni işine başladı.", "Doğum günü yarın.", "Uzak mesafe ilişkisi, bugün kampüste.", "Kedisinin adı Pamuk.", "Sabahları hep geç kalır.", "İlk konserini verdi.", "Taşınma haftası, çok yorgun.", "Mezuniyet projesini teslim etti.", "Her gün aynı simidi alır."],
  kiyafet: ["sarı atkı", "kırmızı bere", "yeşil mont", "siyah gözlük", "mavi çanta", "çizgili kazak"],
  sarki: ["Duman - Bu Akşam", "Sezen Aksu - Firuze", "Barış Manço - Gülpembe", "MFÖ - Ele Güne Karşı"],
  aiSurer: false, sonSiparis: 0, sonCekim: 0, sonBasvuru: 0,
  aday: ["Melis", "Burak", "Yağmur", "Onur", "Cansu", "Ege", "Su", "Doruk", "Pelin", "Umut", "Irmak", "Alp"],
  tip: ["barista", "gezen", "müzisyen", "çiçekçi", "kütüphane", "kantin", "gezen"],
};
const sec = (a) => a[Math.floor(Math.random() * a.length)];
const CEKIM_SURER = new Set(); // AI onayı beklenen çekimler (aynı cüzdandan eşzamanlı ikinci çekim olmasın)
async function simSiparis() {
  // "Buradayım" diyen (sahnede telefonu açık) tesadüfçüye sim görevi gitmez
  const onayli = Object.values(S.eller).filter((e) => dogrulandi(e) && !e.sim && !e.burada);
  if (!onayli.length) return;
  const n = Math.random() < 0.5 ? 1 : Math.random() < 0.6 ? 2 : 3;
  const sucOrtagi = Math.random() < 0.5;
  const duraklar = [];
  for (let i = 0; i < n; i++) {
    const el = sec(onayli);
    const uygun = el.jestler.filter((j) => sucOrtagi || !["alkis", "sarki", "parola"].includes(j));
    if (!uygun.length) continue;
    const jest = sec(uygun);
    // Dilimler 09:00-21:00 içinde kalsın: akşam geç saatte simülasyon yarın gündüze plan yapar (gece kuralı reddetmesin)
    let saat = new Date(Date.now() + (10 + i * 15) * 60000);
    const bitis = new Date(saat.getTime() + 20 * 60000);
    if (saat.getHours() < 9 || bitis.getHours() >= 21 || (bitis.getHours() === 20 && bitis.getMinutes() > 40)) {
      saat = new Date(); saat.setDate(saat.getDate() + 1); saat.setHours(11 + i * 2, 0, 0, 0);
    }
    const hh = (d) => String(d.getHours()).padStart(2, "0") + ":" + String(Math.floor(d.getMinutes() / 20) * 20).padStart(2, "0");
    duraklar.push({ elId: el.id, jest, tur: ["alkis", "sarki", "parola"].includes(jest) ? "ortak" : "dogal", dilim: hh(saat) + "-" + hh(new Date(saat.getTime() + 20 * 60000)), sarki: jest === "sarki" ? sec(SIM.sarki) : undefined });
  }
  if (!duraklar.length) return;
  await siparisVer({
    sim: true, gonderen: sec(SIM.gonderen), hedefAd: sec(SIM.hedef), iliski: sec(SIM.iliski), ton: sec(SIM.ton), sucOrtagi,
    notlar: sec(SIM.not), tanima: { kiyafet: sec(SIM.kiyafet), saat: duraklar[0].dilim.split("-")[0] }, duraklar,
    anonim: Math.random() < 0.08, // ara sıra AI'ın reddettiği bir sipariş
  });
}
function simGorevAdimi() {
  const simdiMs = Date.now();
  for (const g of Object.values(S.gorevler)) {
    const sip = S.siparisler[g.siparisId];
    if (!sip?.sim || kapandi(g)) continue;
    g.simSonraki ||= simdiMs + 4000 + Math.random() * 6000;
    if (simdiMs < g.simSonraki) continue;
    g.simSonraki = simdiMs + 5000 + Math.random() * 9000;
    const zar = Math.random();
    if (g.durum === "teklif") {
      if (zar < 0.15) teklifDevret(g, L("Fate agent declined", "tesadüfçü reddetti"));
      else { g.durum = "atandi"; olay(L(`${g.id}: ${S.eller[g.elId]?.ad} accepted the task`, `${g.id}: ${S.eller[g.elId]?.ad} görevi kabul etti`), "kabul"); }
    } else if (g.durum === "atandi" && !g.yolda) {
      g.yolda = true; olay(L(`${g.id}: ${S.eller[g.elId]?.ad} is heading to the spot`, `${g.id}: ${S.eller[g.elId]?.ad} noktaya gidiyor`));
    } else if (g.durum === "atandi") {
      g.durum = "hedef_geliyor"; g.sinyal = g.tur === "ortak" ? L("Accomplice: recipient arriving, ~2 min", "Suç ortağı: hedef geliyor, ~2 dk") : L("Fate agent spotted the recipient", "Tesadüfçü hedefi gördü"); g.sinyalZaman = saat();
      olay(`${g.id}: ${g.sinyal}`, "sinyal");
    } else if (g.durum === "hedef_geliyor") {
      if (zar < 0.05) { gorevKapat(g, "istemedi"); olay(L(`${g.id}: recipient declined. Remaining surprises stopped.`, `${g.id}: hedef istemedi. Kalan sürprizler durdu.`), "dur"); }
      else if (zar < 0.1) { gorevKapat(g, "gelmedi"); olay(L(`${g.id}: recipient did not come, waiting fee paid`, `${g.id}: hedef gelmedi, bekleme ücreti ödendi`), "dur"); }
      else { g.durum = "onaylandi"; g.onayTuru = L("simulated proof", "simülasyon kanıtı"); olay(L(`${g.id}: proof checked`, `${g.id}: kanıt kontrol edildi`), "kabul"); }
    } else if (g.durum === "onaylandi") {
      gorevKapat(g, "teslim"); olay(L(`${g.id}: delivered`, `${g.id}: teslim edildi`), "kabul");
    }
  }
}
async function simCekim() {
  // Yalnızca simülasyon kazancı çekilir; gerçek cüzdana dokunulmaz
  const zengin = Object.values(S.eller).filter((e) => dogrulandi(e) && (e.simCuzdan || 0) >= 10000 && !CEKIM_SURER.has("sim:" + e.id));
  if (!zengin.length) return;
  const el = sec(zengin);
  const tutar = el.simCuzdan;
  const S0 = S;
  CEKIM_SURER.add("sim:" + el.id);
  let ai;
  try { ai = await aiCekim(el, tutar, true, el.simCuzdan); } finally { CEKIM_SURER.delete("sim:" + el.id); }
  if (S !== S0 || S.eller[el.id] !== el || tutar > (el.simCuzdan || 0)) return;
  const onay = ai && !ai._hata ? ai.onay : true;
  const gerekce = ai && !ai._hata ? ai.gerekce : L("Within the rules.", "Kurallara uygun.");
  const kayit = { z: saat(), ms: Date.now(), tutar, iban: "TR33 **** 1326", onay, gerekce, kaynak: ai && !ai._hata ? "AI" : L("rule", "kural"), sim: true };
  el.cekimler = [...(el.cekimler || []), kayit];
  if (onay) { el.simCuzdan -= tutar; defter("ÇEKİM", -tutar, L(`${el.id} ${el.ad} wallet to bank (sim)`, `${el.id} ${el.ad} cüzdandan bankaya (sim)`), null); }
  olay(L(`${el.id}: withdrawal ${onay ? "approved" : "declined"} (${kayit.kaynak}), ${(tutar / 100).toFixed(2)} TL. ${gerekce}`, `${el.id}: para çekme ${onay ? "onaylandı" : "reddedildi"} (${kayit.kaynak}), ${(tutar / 100).toLocaleString("tr-TR")} TL. ${gerekce}`), onay ? "kabul" : "ret");
}
// Simülasyon başvuruları: belge yok, AI çağrılmaz; adımlar ve karar simüle edilir, panelde SIM etiketlidir.
const ADIMLAR = ["yuklendi", "sifreleniyor", "kimlik_taraniyor", "sicil_taraniyor", "karar"];
const KONTROL_ADLARI = ["kimlik_okunur", "ad_eslesiyor", "yas_18", "kimlik_gecerli", "sicil_temiz", "sicil_guncel", "oynanmamis"];
function simBasvuruBaslat() {
  const id = yeniId("E");
  const tip = sec(SIM.tip);
  const jest = { barista: ["notlu_bardak", "odenmis_hesap"], kantin: ["notlu_bardak", "iltifat_karti"], müzisyen: ["sarki"], çiçekçi: ["tek_dal_cicek"], kütüphane: ["kitap_ayraci"], gezen: ["iltifat_karti", "alkis", "bulunan_zarf"] }[tip];
  S.eller[id] = { id, ad: sec(SIM.aday), tip, sim: true, nokta: { ad: L("Campus", "Kampüs"), lat: 41.0306 + (Math.random() - 0.5) * 0.002, lng: 29.2598 + (Math.random() - 0.5) * 0.002 }, jestler: jest, takvim: "", repertuvar: [], puan: 3, cuzdan: 0, burada: false, konumDogrulandi: false, cekimler: [],
    dogrulama: { durum: "inceleniyor", adim: "yuklendi", sim: true, zaman: saat(), simSonraki: Date.now() + 3000, belgeler: [{ tur: L("ID card", "kimlik"), ozet: crypto.randomBytes(8).toString("hex") }, { tur: L("criminal record certificate", "adli sicil kaydı"), ozet: crypto.randomBytes(8).toString("hex") }] } };
  olay(L(`${id}: ${S.eller[id].ad} applied to become a Fate agent (${({ kantin: "canteen", "müzisyen": "musician", "çiçekçi": "florist", "kütüphane": "librarian", gezen: "walker" })[tip] || tip}). Documents uploaded, encrypting. (sim)`, `${id}: ${S.eller[id].ad} tesadüfçü olmak için başvurdu (${tip}). Belgeler yüklendi, şifreleniyor. (sim)`), "siparis");
  // Eski simülasyon başvurularını temizle (en fazla 8 kalsın)
  const simler = Object.values(S.eller).filter((e) => e.sim);
  for (const e of simler.slice(0, Math.max(0, simler.length - 8))) delete S.eller[e.id];
}
function simBasvuruAdimi() {
  const simdiMs = Date.now();
  for (const e of Object.values(S.eller)) {
    const d = e.dogrulama;
    if (!e.sim || !d || d.durum !== "inceleniyor" || simdiMs < (d.simSonraki || 0)) continue;
    d.simSonraki = simdiMs + 3000 + Math.random() * 3000;
    const i = ADIMLAR.indexOf(d.adim);
    d.adim = ADIMLAR[Math.min(i + 1, ADIMLAR.length - 1)];
    if (d.adim !== "karar") continue;
    const zar = Math.random();
    const kontroller = KONTROL_ADLARI.map((ad) => ({ ad, sonuc: "gecti", not: "" }));
    if (zar < 0.12) { kontroller[5] = { ad: "sicil_guncel", sonuc: "kaldi", not: L("Certificate is older than 6 months.", "Belge 6 aydan eski.") }; d.durum = "reddedildi"; d.gerekce = L("The criminal record certificate is older than 6 months. Upload a new one.", "Adli sicil belgesi 6 aydan eski. Yenisini yükle."); }
    else if (zar < 0.22) { kontroller[0] = { ad: "kimlik_okunur", sonuc: "belirsiz", not: L("ID photo is blurry.", "Kimlik fotoğrafı bulanık.") }; d.durum = "eksik"; d.gerekce = L("The ID photo is not readable. Take a sharper photo.", "Kimlik fotoğrafı okunmuyor. Daha net çek."); }
    else { d.durum = "onaylandi"; d.gerekce = L("All checks passed.", "Tüm kontroller geçti."); }
    d.kontroller = kontroller; d.kaynak = "sim"; d.zaman = saat();
    olay(L(`${e.id}: ${e.ad} ${d.durum === "onaylandi" ? "approved, now a Fate agent" : d.durum === "eksik" ? "needs a new document" : "rejected"}. ${d.gerekce} (sim)`, `${e.id}: ${e.ad} ${d.durum === "onaylandi" ? "onaylandı, artık tesadüfçü" : d.durum === "eksik" ? "yeni belge yüklemeli" : "reddedildi"}. ${d.gerekce} (sim)`), d.durum === "onaylandi" ? "kabul" : "ret");
  }
}

setInterval(async () => {
  if (!AYAR.sim) return;
  try {
    simGorevAdimi();
    const simdiMs = Date.now();
    const acikSim = Object.values(S.siparisler).filter((x) => x.sim && x.durum === "kabul").length;
    if (!SIM.aiSurer && acikSim < 4 && simdiMs - SIM.sonSiparis > 25000 + Math.random() * 20000) {
      SIM.aiSurer = true; SIM.sonSiparis = simdiMs;
      simSiparis().catch(() => {}).finally(() => { SIM.aiSurer = false; kaydet(); });
    }
    if (simdiMs - SIM.sonBasvuru > 35000 + Math.random() * 25000) { SIM.sonBasvuru = simdiMs; simBasvuruBaslat(); }
    simBasvuruAdimi();
    if (!SIM.aiSurer && simdiMs - SIM.sonCekim > 90000) {
      SIM.sonCekim = simdiMs; SIM.aiSurer = true;
      simCekim().catch(() => {}).finally(() => { SIM.aiSurer = false; kaydet(); });
    }
    kaydet();
  } catch (e) { console.error("sim", e); }
}, 2000);
// Eski veride yeni sürprizler ve yeni tesadüfçüler yoksa ekle (siparişleri silmeden)
(function tohumGuncelle() {
  const ekle = { "Barış": ["odenmis_hesap"], "Selin": ["odenmis_hesap"], "Ahmet Usta": ["odenmis_hesap"], "Ece": ["bulunan_zarf", "parola"], "Can": ["bulunan_zarf", "parola", "tek_dal_cicek"] };
  for (const e of Object.values(S.eller)) for (const j of ekle[e.ad] || []) if (!e.jestler.includes(j)) e.jestler.push(j);
  const yeni = [["Melek", "çiçekçi", { ad: L("Campus florist", "Kampüs çiçekçisi"), lat: 41.0302, lng: 29.2603, x: 0.5, y: 0.6 }, ["tek_dal_cicek"], L("Daily 10:00-19:00", "Her gün 10:00-19:00")], ["Zeynep", "kütüphane", { ad: L("Library", "Kütüphane"), lat: 41.0314, lng: 29.2594, x: 0.4, y: 0.3 }, ["kitap_ayraci", "bulunan_zarf"], L("Weekdays 09:00-22:00", "Hafta içi 09:00-22:00")]];
  for (const [ad, tip, nokta, jestler, takvim] of yeni) {
    if (Object.values(S.eller).some((e) => e.ad === ad)) continue;
    const id = yeniId("E");
    S.eller[id] = { id, ad, tip, nokta, jestler, takvim, repertuvar: [], puan: 3, cuzdan: 0, burada: false, konumDogrulandi: false, dogrulama: { durum: "onaylandi", gerekce: L("Demo data", "Demo verisi"), kaynak: "demo" }, cekimler: [] };
  }
  kaydet();
})();

const rotalar = [
  ["POST", /^\/api\/sim$/, (b) => { AYAR.sim = b.acik !== false; olay(L(`Simulation ${AYAR.sim ? "on" : "off"}`, `Simülasyon ${AYAR.sim ? "açık" : "kapalı"}`)); return { sim: AYAR.sim }; }],
  ["POST", /^\/api\/el\/(E\d+)\/basvuru$/, async (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: L("Fate agent not found", "Tesadüfçü bulunamadı") }];
    if (dogrulandi(el) && el.dogrulama) return [400, { hata: L("Your account is already approved", "Hesabın zaten onaylı") }];
    // AI çağrısı en fazla ~50 sn sürer; daha eski "inceleniyor" kaydı takılmış sayılır, yeniden yüklemeye izin ver
    if (el.dogrulama?.durum === "inceleniyor" && Date.now() - (el.dogrulama.zamanMs || 0) < 60000) return [409, { hata: L("Your application is being reviewed", "Başvurun inceleniyor") }];
    if (!b.riza) return [400, { hata: L("You need to consent to your documents being processed", "Belgelerinin işlenmesine onay vermelisin") }];
    if (!b.kimlik || !b.sicil) return [400, { hata: L("ID card and criminal record certificate are required", "Kimlik ve adli sicil belgesi gerekli") }];
    const belgeler = [belgeKaydet(b.kimlik, L("ID card", "kimlik")), belgeKaydet(b.sicil, L("criminal record certificate", "adli sicil kaydı")), b.selfie ? belgeKaydet(b.selfie, L("face photo", "yüz fotoğrafı")) : null].filter(Boolean);
    if (belgeler.length < 2) { belgeler.forEach((x) => belgeSil(x.id)); return [400, { hata: L("Could not read the document, take the photo again", "Belge okunamadı, tekrar çek") }]; }
    const beyan = { ad_soyad: String(b.adSoyad || el.ad).slice(0, 60), dogum_yili: b.dogumYili || null };
    el.dogrulama = { durum: "inceleniyor", adim: "ai_inceliyor", zaman: saat(), zamanMs: Date.now(), belgeler: belgeler.map((x) => ({ tur: x.tur, ozet: x.ozet })) };
    olay(L(`${el.id}: ${el.ad} uploaded documents (encrypted). AI is reviewing.`, `${el.id}: ${el.ad} belgelerini yükledi (şifreli). AI inceliyor.`), "siparis");
    kaydet();
    const S0 = S;
    let ai;
    try { ai = await aiBasvuru(el, belgeler, beyan); }
    finally { belgeler.forEach((x) => belgeSil(x.id)); } // karar sonrası belgeler silinir, yalnızca özet (hash) kalır
    if (S !== S0 || S.eller[el.id] !== el) return [409, { hata: SIFIRLANDI }];
    if (!ai || ai._hata) {
      // Kuyruk işleyicisi yok: "inceleniyor"da bırakmak başvuruyu sonsuza dek kilitler. Yeniden yüklenebilir duruma al.
      el.dogrulama = { ...el.dogrulama, durum: "eksik", adim: null, gerekce: L("The AI could not review your documents right now. Please upload them again.", "AI belgelerini şu an inceleyemedi. Lütfen tekrar yükle."), kaynak: ai?._hata ? L(`AI error: ${ai._hata}`, `AI hata: ${ai._hata}`) : L("AI off", "AI kapalı") };
      olay(L(`${el.id}: application not reviewed (${el.dogrulama.kaynak}). No human approval; the applicant can upload again.`, `${el.id}: başvuru incelenemedi (${el.dogrulama.kaynak}). İnsan onayı yok; başvuran tekrar yükleyebilir.`), "dur");
      return { dogrulama: dogrulamaOzet(el) };
    }
    el.dogrulama = { durum: ai.karar, gerekce: ai.gerekce, kontroller: ai.kontroller, kaynak: "AI", zaman: saat(), belgeler: el.dogrulama.belgeler };
    olay(L(`${el.id}: ${el.ad} ${ai.karar === "onaylandi" ? "approved, now a Fate agent" : ai.karar === "eksik" ? "documents missing, needs to upload again" : "rejected"} (AI). ${ai.gerekce}`, `${el.id}: ${el.ad} ${ai.karar === "onaylandi" ? "onaylandı, artık tesadüfçü" : ai.karar === "eksik" ? "belge eksik, tekrar yüklemeli" : "reddedildi"} (AI). ${ai.gerekce}`), ai.karar === "onaylandi" ? "kabul" : "ret");
    return { dogrulama: dogrulamaOzet(el) };
  }],
  ["POST", /^\/api\/el\/(E\d+)\/cekim$/, async (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: L("Fate agent not found", "Tesadüfçü bulunamadı") }];
    const tutar = Math.round(Number(b.tutar || el.cuzdan));
    const ibanOk = ibanGecerli(b.iban);
    if (!ibanOk) return [400, { hata: L("IBAN is invalid", "IBAN geçersiz") }];
    if (!(tutar > 0) || tutar > el.cuzdan) return [400, { hata: L("Amount exceeds the wallet", "Tutar cüzdanı aşıyor") }];
    if (CEKIM_SURER.has(el.id)) return [409, { hata: L("A payout is already being reviewed", "Bir para çekme zaten inceleniyor") }];
    const S0 = S;
    CEKIM_SURER.add(el.id);
    let ai;
    try { ai = await aiCekim(el, tutar, ibanOk); } finally { CEKIM_SURER.delete(el.id); }
    if (S !== S0 || S.eller[el.id] !== el) return [409, { hata: SIFIRLANDI }];
    if (tutar > el.cuzdan) return [400, { hata: L("Amount exceeds the wallet", "Tutar cüzdanı aşıyor") }];
    let onay, gerekce, kaynak;
    if (ai && !ai._hata) { onay = ai.onay; gerekce = ai.gerekce; kaynak = "AI"; }
    else { const teslim = Object.values(S.gorevler).some((g) => g.elId === el.id && g.durum === "teslim"); onay = dogrulandi(el) && teslim; gerekce = onay ? L("Meets the rules.", "Kurallara uygun.") : L("No delivered tasks yet.", "Henüz teslim edilmiş görev yok."); kaynak = "kural"; }
    const iban = String(b.iban).replace(/\s+/g, "").toUpperCase();
    const kayit = { z: saat(), ms: Date.now(), tutar, iban: iban.slice(0, 4) + " **** " + iban.slice(-4), onay, gerekce, kaynak };
    el.cekimler = [...(el.cekimler || []), kayit];
    if (onay) { el.cuzdan -= tutar; defter("ÇEKİM", -tutar, L(`${el.id} ${el.ad} wallet to bank (${kayit.iban})`, `${el.id} ${el.ad} cüzdandan bankaya (${kayit.iban})`), null); }
    olay(L(`${el.id}: payout ${onay ? "approved" : "rejected"} (${kaynakEn(kaynak)}), ${(tutar / 100).toLocaleString("en-US")} TL. ${gerekce}`, `${el.id}: para çekme ${onay ? "onaylandı" : "reddedildi"} (${kaynak}), ${(tutar / 100).toLocaleString("tr-TR")} TL. ${gerekce}`), onay ? "kabul" : "ret");
    return { cekim: kayit, cuzdan: el.cuzdan };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/kabul$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: L("Task not found", "Görev yok") }];
    if (g.durum !== "teklif" || baskaEl(b, g)) return [400, { hata: L("This offer is no longer valid", "Bu teklif artık geçerli değil") }];
    g.durum = "atandi";
    olay(L(`${g.id}: ${S.eller[g.elId]?.ad} accepted the task`, `${g.id}: ${S.eller[g.elId]?.ad} görevi kabul etti`), "kabul");
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/yolda$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: L("Task not found", "Görev yok") }];
    if (kapandi(g)) return KAPALI_HATA;
    if (baskaEl(b, g)) return BASKA_EL_HATA;
    if (g.durum === "teklif") return [400, { hata: L("Accept the offer first", "Önce teklifi kabul et") }];
    g.yolda = b.yolda !== false;
    olay(L(`${g.id}: ${S.eller[g.elId]?.ad} ${g.yolda ? "is on the way to the location" : "is no longer going"}`, `${g.id}: ${S.eller[g.elId]?.ad} ${g.yolda ? "noktaya gidiyor" : "gitmekten vazgeçti"}`), "bilgi");
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/reddet$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: L("Task not found", "Görev yok") }];
    if (g.durum !== "teklif" || baskaEl(b, g)) return [400, { hata: L("This offer is no longer valid", "Bu teklif artık geçerli değil") }];
    teklifDevret(g, L("Fate agent declined", "tesadüfçü reddetti"));
    return { ok: true };
  }],
  ["GET", /^\/api\/saglik$/, () => ({ ok: true, ai: !!client, model: MODEL })],
  ["GET", /^\/api\/noktalar$/, () => ({ noktalar: noktalar(), jestAd: JEST_AD, fiyatlar: { 1: paketFiyat(1), 3: paketFiyat(3) }, sarkiEk: AYAR.sarkiEk })],
  ["GET", /^\/api\/sahne$/, () => sahneOzet()],
  ["GET", /^\/api\/eller$/, () => ({ eller: Object.values(S.eller).filter((e) => !e.sim).map((e) => ({ id: e.id, ad: e.ad, tip: e.tip, nokta: e.nokta.ad })) })],
  ["POST", /^\/api\/el\/kayit$/, (b) => {
    const id = yeniId("E");
    const n = b.nokta || {};
    // Haritadan pinlenen konum: aynı adlı ama uzak bir nokta varsa ad çakışmasın
    if (n.lat != null && n.lng != null) {
      const ad0 = String(n.ad || L("Selected location", "Seçilen konum")).slice(0, 40);
      let ad1 = ad0, k = 2;
      while (Object.values(S.eller).some((e) => e.nokta.ad === ad1 && mesafeM(e.nokta, n) > 150)) ad1 = `${ad0} ${k++}`;
      n.ad = ad1;
    }
    S.eller[id] = { id, ad: String(b.ad || L("Fate agent", "Tesadüfçü")).slice(0, 30), tip: b.tip || "gezen", nokta: { ad: n.ad || L("Hackathon hall", "Hackathon salonu"), lat: n.lat ?? 41.0309, lng: n.lng ?? 29.2596, x: n.x ?? Math.random() * 0.8 + 0.1, y: n.y ?? Math.random() * 0.8 + 0.1 }, jestler: b.jestler?.length ? b.jestler : ["iltifat_karti", "alkis"], takvim: b.takvim || "", repertuvar: b.repertuvar || [], puan: 3, cuzdan: 0, burada: false, konumDogrulandi: false , dogrulama: { durum: "belge_bekliyor" }, cekimler: [] };
    olay(L(`New Fate agent application: ${S.eller[id].ad} (${TIP_AD[S.eller[id].tip] || S.eller[id].tip}, ${S.eller[id].nokta.ad}). Waiting for ID card and criminal record certificate.`, `Yeni tesadüfçü başvurusu: ${S.eller[id].ad} (${S.eller[id].tip}, ${S.eller[id].nokta.ad}). Kimlik ve adli sicil bekleniyor.`));
    return { el: S.eller[id] };
  }],
  ["GET", /^\/api\/el\/(E\d+)$/, (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: L("Fate agent not found", "Tesadüfçü bulunamadı") }];
    // Yalnızca bu tesadüfçüye atanmış gerçek görevler (yedek teklifi görmez; simülasyon görevleri telefona düşmez)
    const gorevler = Object.values(S.gorevler).filter((g) => g.elId === el.id && S.siparisler[g.siparisId] && !S.siparisler[g.siparisId].sim).map(eleGorev).reverse();
    return { el: { id: el.id, ad: el.ad, tip: el.tip, dogrulama: dogrulamaOzet(el), cekimler: (el.cekimler || []).filter((c) => !c.sim).slice(-10).reverse(), lat: el.nokta.lat, lng: el.nokta.lng, nokta: el.nokta.ad, burada: el.burada, konumDogrulandi: el.konumDogrulandi, cuzdan: el.cuzdan, puan: el.puan, takvim: el.takvim, jestler: el.jestler, repertuvar: el.repertuvar }, gorevler };
  }],
  ["POST", /^\/api\/el\/(E\d+)\/burada$/, (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: L("Fate agent not found", "Tesadüfçü bulunamadı") }];
    if (!dogrulandi(el) && b.burada !== false) return [403, { hata: L("Your account is not approved yet. Upload your ID card and criminal record certificate first.", "Hesabın henüz onaylanmadı. Önce kimlik ve adli sicil belgeni yükle.") }];
    el.burada = b.burada !== false;
    // Konum her "Buradayım"da yeniden doğrulanır; konumsuz ya da ayrılınca eski doğrulama kalmaz
    if (el.burada && b.lat != null && el.nokta.lat != null) { el.mesafe = Math.round(mesafeM({ lat: Number(b.lat), lng: Number(b.lng) }, el.nokta)); el.konumDogrulandi = el.mesafe < 200; }
    else { el.mesafe = null; el.konumDogrulandi = false; }
    olay(L(`${el.ad} ${el.burada ? "is here" : "left"}${el.konumDogrulandi ? " (location verified)" : b.lat != null ? ` (${el.mesafe} m from the location)` : ""}`, `${el.ad} ${el.burada ? "buradayım dedi" : "ayrıldı"}${el.konumDogrulandi ? " (konum doğrulandı)" : b.lat != null ? ` (noktaya ${el.mesafe} m)` : ""}`));
    return { el: { burada: el.burada, konumDogrulandi: el.konumDogrulandi, mesafe: el.mesafe } };
  }],
  ["POST", /^\/api\/siparis$/, async (b) => { const r = await siparisVer(b); return r.hata ? [400, r] : r; }],
  ["GET", /^\/api\/siparis\/(S\d+)$/, (b, m) => {
    const s = S.siparisler[m[1]];
    if (!s) return [404, { hata: L("Order not found", "Sipariş yok") }];
    // Müşteri canlı konum ya da fotoğraf görmez, yalnızca "2/3 ulaştı".
    const g = s.gorevler.map((x) => S.gorevler[x]).filter(Boolean);
    return { siparis: { id: s.id, durum: s.durum, gerekce: s.gerekce, kaynak: s.kaynak, fiyat: s.fiyat, ortakKod: s.ortakKod, sucOrtagi: s.sucOrtagi, kart: s.kart, kartAcildi: !!s.kartAcildi, hedefAd: s.hedefAd, ulasti: g.filter((x) => x.durum === "teslim").length, toplam: g.length, gorevler: g.map((x) => ({ id: x.id, jestAd: JEST_AD[x.jest], durum: x.durum, yolda: !!x.yolda, uzatildi: x.uzatildi, lat: S.eller[x.elId]?.nokta.lat, lng: S.eller[x.elId]?.nokta.lng, dilim: x.dilim, nokta: S.eller[x.elId]?.nokta.ad })) } };
  }],
  // Suç ortağı: kodla girer, hedefin geldiğini bildirir. Konum yok, tek seferlik olay.
  ["GET", /^\/api\/ortak\/(\d{4})$/, (b, m) => {
    const s = Object.values(S.siparisler).find((x) => x.ortakKod === m[1] && x.durum !== "reddedildi");
    if (!s) return [404, { hata: L("Code not found", "Kod bulunamadı") }];
    return { siparis: { id: s.id, hedefAd: s.hedefAd, durum: s.durum, gorevler: s.gorevler.map((x) => S.gorevler[x]).filter(Boolean).map((g) => ({ id: g.id, jestAd: JEST_AD[g.jest], nokta: S.eller[g.elId]?.nokta.ad, dilim: g.dilim, durum: g.durum, sinyal: g.sinyal, uzatildi: g.uzatildi })) } };
  }],
  ["POST", /^\/api\/ortak\/(\d{4})\/sinyal$/, (b, m) => {
    const s = Object.values(S.siparisler).find((x) => x.ortakKod === m[1] && x.durum !== "reddedildi");
    const g = s && S.gorevler[b.gorevId];
    if (!g || g.siparisId !== s.id) return [404, { hata: L("Task not found", "Görev yok") }];
    if (kapandi(g)) return KAPALI_HATA;
    const SINYAL = L({ geliyoruz: "Recipient on the way, about 2 min", geldik: "Recipient arrived", gecik: "Running 15 min late", gelmiyoruz: "Not coming today", bu_o: "Accomplice confirmed: that is them" }, { geliyoruz: "Hedef geliyor, ~2 dk", geldik: "Hedef geldi", gecik: "15 dk gecikecek", gelmiyoruz: "Bugün gelmiyor", bu_o: "Suç ortağı onayladı: bu o" });
    if (!SINYAL[b.sinyal]) return [400, { hata: L("Invalid signal", "Geçersiz sinyal") }];
    // Kanıt incelenirken ya da onaylandıktan sonra "gelmiyor" görevi kapatıp ikinci ödemeye yol açıyordu
    if (b.sinyal === "gelmiyoruz" && !["teklif", "atandi", "el_burada", "hedef_geliyor", "kanit_ret"].includes(g.durum)) return [400, { hata: L("The surprise is already under way at this stop", "Bu durakta sürpriz zaten yapıldı") }];
    if (b.sinyal === "gecik") { if (g.uzatildi) return [400, { hata: L("Delay can be used only once", "Gecikme yalnızca bir kez") }]; g.uzatildi = true; }
    g.sinyal = SINYAL[b.sinyal]; g.sinyalZaman = saat();
    if (b.sinyal === "geliyoruz" || b.sinyal === "geldik") g.durum = g.durum === "atandi" || g.durum === "el_burada" ? "hedef_geliyor" : g.durum;
    if (b.sinyal === "gelmiyoruz") gorevKapat(g, "gelmedi");
    olay(`${g.id}: ${g.sinyal} (${L("accomplice", "suç ortağı")})`, "sinyal");
    return { ok: true, gorev: eleGorev(g) };
  }],
  // Operatör / zincir: el kendi ekranında da "hedef geldi" diyebilir (doğal tanıma)
  ["POST", /^\/api\/gorev\/(G\d+)\/kanit$/, async (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: L("Task not found", "Görev yok") }];
    if (kapandi(g)) return KAPALI_HATA;
    if (baskaEl(b, g)) return BASKA_EL_HATA;
    if (g.durum === "kanit_inceleniyor") return [409, { hata: L("The AI is already checking a proof photo", "AI zaten bir kanıt fotoğrafına bakıyor") }];
    if (g.durum === "teklif") return [400, { hata: L("Accept the offer first", "Önce teklifi kabul et") }];
    if (!b.foto) return [400, { hata: L("Proof photo is required", "Kanıt fotoğrafı gerekli") }];
    g.kanitFotoId = fotoKaydet(b.foto);
    g.durum = "kanit_inceleniyor";
    olay(L(`${g.id}: proof photo received, AI is checking`, `${g.id}: kanıt fotoğrafı geldi, AI bakıyor`));
    const S0 = S;
    const ai = await aiKanit(g, g.kanitFotoId);
    if (S !== S0 || S.gorevler[g.id] !== g) return [409, { hata: SIFIRLANDI }];
    // İnceleme sürerken görev kapandıysa (ortak "gelmiyor", kardeş durakta "istemedi", operatör) geç gelen sonuç onu yeniden açmasın
    if (g.durum !== "kanit_inceleniyor") return { gorev: eleGorev(g) };
    if (!ai || ai._hata) { g.durum = "elle_onay_bekliyor"; g.aiKarar = L(`No AI${ai?._hata ? ` (${ai._hata})` : ""}: waiting for operator approval`, `AI yok${ai?._hata ? ` (${ai._hata})` : ""}: operatör onayı bekleniyor`); olay(`${g.id}: ${g.aiKarar}`); return { gorev: eleGorev(g) }; }
    g.aiKarar = ai.neden;
    if (ai.onay) { g.durum = "onaylandi"; g.onayTuru = L("AI approval", "AI onayı"); olay(L(`${g.id}: AI approved the proof. ${ai.neden}`, `${g.id}: AI kanıtı onayladı. ${ai.neden}`), "kabul"); }
    else {
      g.kanitRet++;
      if (g.kanitRet >= 2 && g.yedekElId) { g.devredildi = true; const eski = g.elId; g.elId = g.yedekElId; g.yedekElId = null; g.durum = "atandi"; g.kanitRet = 0; olay(L(`${g.id}: rejected twice, task moved to backup Fate agent (${S.eller[eski]?.ad} → ${S.eller[g.elId]?.ad})`, `${g.id}: iki ret, görev yedek tesadüfçüye geçti (${S.eller[eski]?.ad} → ${S.eller[g.elId]?.ad})`), "ret"); }
      else { g.durum = "kanit_ret"; olay(L(`${g.id}: AI rejected the proof. ${ai.neden}`, `${g.id}: AI kanıtı reddetti. ${ai.neden}`), "ret"); }
    }
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/durum$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: L("Task not found", "Görev yok") }];
    if (kapandi(g)) return KAPALI_HATA;  // çift "teslim" ele iki kez ödüyor, defteri bozuyordu
    if (baskaEl(b, g)) return BASKA_EL_HATA;
    const d = b.durum;
    if (d === "teslim" && g.durum !== "onaylandi") return [400, { hata: L("The proof has not been approved yet", "Kanıt henüz onaylanmadı") }];
    if (g.durum === "kanit_inceleniyor" && ["hedef_geldi", "yaptim"].includes(d)) return [409, { hata: L("The AI is checking the proof photo", "AI kanıt fotoğrafına bakıyor") }];
    if (d === "hedef_geldi") { g.durum = "hedef_geliyor"; g.sinyal = L("Fate agent saw the recipient", "Tesadüfçü hedefi gördü"); g.sinyalZaman = saat(); olay(L(`${g.id}: Fate agent recognised the recipient (natural recognition)`, `${g.id}: tesadüfçü hedefi tanıdı (doğal tanıma)`), "sinyal"); }
    else if (d === "yaptim") { g.durum = "onaylandi"; g.onayTuru = L("witness approval (operator)", "tanık onayı (operatör)"); olay(L(`${g.id}: Fate agent reported done, witness approval`, `${g.id}: tesadüfçü yaptım dedi, tanık onayı`)); }
    else if (d === "elle_onay") { S.insanDokunusu = (S.insanDokunusu || 0) + 1; g.durum = "onaylandi"; g.onayTuru = L("manual approval (operator)", "manuel onay (operatör)"); olay(L(`${g.id}: operator approved manually`, `${g.id}: operatör manuel onayladı`)); }
    else if (["teslim", "istemedi", "gelmedi"].includes(d)) {
      if (b.operator) S.insanDokunusu = (S.insanDokunusu || 0) + 1;
      gorevKapat(g, d);
      olay(`${g.id}: ${L({ teslim: "delivered", istemedi: "recipient declined", gelmedi: "recipient did not come, waiting fee" }, { teslim: "teslim edildi", istemedi: "hedef istemedi", gelmedi: "hedef gelmedi, bekleme ücreti" })[d]}`, d === "teslim" ? "kabul" : "dur");
      // Zincir: sonraki durağın eline "çıktı, sana geliyor"
      if (d === "teslim") {
        const sip = S.siparisler[g.siparisId];
        const sira = sip.gorevler.indexOf(g.id);
        const sonraki = S.gorevler[sip.gorevler[sira + 1]];
        if (sonraki && ["atandi", "el_burada"].includes(sonraki.durum)) { sonraki.sinyal = L("Chain: recipient left the previous stop, heading to you", "Zincir: hedef önceki duraktan çıktı, sana geliyor"); sonraki.sinyalZaman = saat(); olay(L(`${sonraki.id}: chain notice sent`, `${sonraki.id}: zincir bildirimi gitti`), "sinyal"); }
      }
    } else return [400, { hata: L("Invalid status", "Geçersiz durum") }];
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/sifirla$/, () => { for (const f of fs.readdirSync(FOTO_DIR)) fs.unlinkSync(path.join(FOTO_DIR, f)); tohum(); return { ok: true }; }],
];

// Tek bir hatalı istek ya da arka plan hatası süreci düşürmesin (Node 24 işlenmemiş reddi süreç sonu sayar)
process.on("unhandledRejection", (e) => console.error("unhandledRejection", e));
process.on("uncaughtException", (e) => console.error("uncaughtException", e));

http.createServer((req, res) => {
  istek(req, res).catch((e) => {
    console.error(e);
    try { if (!res.headersSent) gonder(res, 500, { hata: String(e?.message || e) }); else res.end(); } catch {}
  });
}).on("error", (e) => { console.error(e); process.exit(1); }) // port doluysa sessizce ayakta kalma
  .listen(PORT, "0.0.0.0", () => {
  const ipler = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address);
  console.log(L(`Fate server: http://localhost:${PORT}  network: ${ipler.map((i) => `http://${i}:${PORT}`).join("  ")}  (language: en)`, `Tesadüf sunucusu: http://localhost:${PORT}  ·  ağ: ${ipler.map((i) => `http://${i}:${PORT}`).join("  ")}  (dil: tr)`));
  console.log(`AI: ${client ? MODEL : L("OFF, no ANTHROPIC_API_KEY or server/.anahtar, fallback rules running", "KAPALI — ANTHROPIC_API_KEY ya da server/.anahtar yok, yedek kurallar çalışıyor")}`);
});

async function istek(req, res) {
  if (req.method === "OPTIONS") return gonder(res, 204, {});
  let url;
  try { url = new URL(req.url, "http://x"); } catch { return gonder(res, 400, { hata: L("Bad URL", "Geçersiz adres") }); }
  if (url.pathname === "/panel" || url.pathname.startsWith("/panel/")) {
    const ad = url.pathname === "/panel" || url.pathname === "/panel/" ? "index.html" : path.basename(url.pathname);
    const p = path.join(HERE, "panel", ad);
    if (!fs.existsSync(p)) return gonder(res, 404, { hata: L("panel file not found", "panel yok") });
    const tip = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" }[path.extname(p)] || "application/octet-stream";
    res.writeHead(200, { "content-type": tip });
    return fs.createReadStream(p).on("error", () => res.end()).pipe(res);
  }
  const fm = url.pathname.match(/^\/foto\/([\w-]+)$/);
  if (fm) {
    const p = path.join(FOTO_DIR, fm[1] + ".jpg");
    if (!fs.existsSync(p)) return gonder(res, 404, { hata: L("not found", "yok") });
    res.writeHead(200, { "content-type": "image/jpeg", "access-control-allow-origin": "*" });
    return fs.createReadStream(p).on("error", () => res.end()).pipe(res);
  }
  try { teklifSureKontrol(); } catch (e) { console.error("teklifSureKontrol", e); }
  for (const [yontem, re, fn] of rotalar) {
    const m = url.pathname.match(re);
    if (m && req.method === yontem) {
      try {
        const b = yontem === "POST" ? await govde(req) : {};
        const r = await fn(b, m);
        if (yontem === "POST") kaydet();
        return Array.isArray(r) ? gonder(res, r[0], r[1]) : gonder(res, 200, r);
      } catch (e) { console.error(e); return gonder(res, 500, { hata: String(e.message || e) }); }
    }
  }
  gonder(res, 404, { hata: L("Route not found", "Rota yok") });
}
