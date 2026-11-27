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
};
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
    S.eller[id] = { id, ad, tip, nokta, jestler, takvim, repertuvar: [], puan: 3, cuzdan: 0, burada: false, konumDogrulandi: false, dogrulama: { durum: "onaylandi", gerekce: "Demo verisi", kaynak: "demo" }, cekimler: [], ...ekstra };
  };
  // ÖzÜ Çekmeköy kampüsü — örnek noktalar (koordinatlar yaklaşık)
  const kantin = { ad: "Kampüs kantini", lat: 41.0306, lng: 29.2590, x: 0.30, y: 0.55 };
  const kafe = { ad: "Kütüphane kafesi", lat: 41.0312, lng: 29.2601, x: 0.62, y: 0.35 };
  const meydan = { ad: "Ana meydan", lat: 41.0300, lng: 29.2610, x: 0.70, y: 0.72 };
  const salon = { ad: "Hackathon salonu", lat: 41.0309, lng: 29.2596, x: 0.45, y: 0.20 };
  el("Barış", "barista", kafe, ["notlu_bardak", "ikram", "odenmis_hesap"], "Hafta içi 09:00-17:00");
  el("Selin", "barista", kafe, ["notlu_bardak", "ikram", "odenmis_hesap"], "Hafta içi 12:00-20:00");
  el("Ahmet Usta", "kantin", kantin, ["notlu_bardak", "iltifat_karti", "odenmis_hesap"], "Hafta içi 08:00-16:00");
  el("Deniz", "müzisyen", meydan, ["sarki"], "Cmt-Paz 14:00-18:00", { repertuvar: ["Duman - Bu Akşam", "Sezen Aksu - Firuze", "Mor ve Ötesi - Bir Derdim Var", "Barış Manço - Gülpembe", "Happy Birthday"] });
  el("Ece", "gezen", salon, ["iltifat_karti", "alkis", "bulunan_zarf", "parola"], "Bu akşam 18:00-21:00");
  el("Can", "gezen", salon, ["iltifat_karti", "alkis", "notlu_bardak", "bulunan_zarf", "parola", "tek_dal_cicek"], "Bu akşam 18:00-21:00");
  el("Melek", "çiçekçi", { ad: "Kampüs çiçekçisi", lat: 41.0302, lng: 29.2603, x: 0.5, y: 0.6 }, ["tek_dal_cicek"], "Her gün 10:00-19:00");
  el("Zeynep", "kütüphane", { ad: "Kütüphane", lat: 41.0314, lng: 29.2594, x: 0.4, y: 0.3 }, ["kitap_ayraci", "bulunan_zarf"], "Hafta içi 09:00-22:00");
  olay("Demo verisi yüklendi: 8 tesadüfçü, 6 nokta");
  kaydet();
  return S;
}

const JEST_AD = { notlu_bardak: "Notlu bardak", ikram: "İkram", iltifat_karti: "İltifat kartı", alkis: "Alkış", sarki: "Şarkı", odenmis_hesap: "Ödenmiş hesap", tek_dal_cicek: "Tek dal çiçek", bulunan_zarf: "Bulunan zarf", kitap_ayraci: "Kitap ayracı", parola: "Parola" };
// AI'ın görev metnini doğru yazması için her sürprizin kısa tarifi
const JEST_TARIF = {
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
function fotoB64(id) { try { return fs.readFileSync(path.join(FOTO_DIR, id + ".jpg")).toString("base64"); } catch { return null; } }
const dk = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const suankiDk = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

function noktalar() {
  const m = {};
  for (const e of Object.values(S.eller)) {
    if (!dogrulandi(e)) continue; // onaylanmamış tesadüfçü müşteriye görünmez
    const k = e.nokta.ad;
    m[k] ||= { ad: k, x: e.nokta.x, y: e.nokta.y, lat: e.nokta.lat, lng: e.nokta.lng, eller: [] };
    m[k].eller.push({ id: e.id, tip: e.tip, jestler: e.jestler, takvim: e.takvim, repertuvar: e.repertuvar, puan: e.puan, burada: e.burada });
  }
  // Müşteri elin adını görmez; yalnızca tip, jest, takvim, puan.
  return Object.values(m);
}

function yedekBul(g) {
  const asil = S.eller[g.elId];
  const aday = Object.values(S.eller).filter((e) => e.id !== g.elId && dogrulandi(e) && e.jestler.includes(g.jest) && e.puan >= 2);
  return (aday.find((e) => e.nokta.ad === asil?.nokta.ad) || aday.find((e) => e.tip === "gezen") || aday[0])?.id || null;
}

// ---------- AI ----------
const RET_KURALLARI = `Şu durumlarda siparişi REDDET:
- gönderen anonim kalmak istiyor (her tesadüf gün sonunda gönderenin adıyla açılır)
- hedef 18 yaşından küçük ya da fotoğrafta çocuk var
- durak ev, ev kapısı, yurt odası ya da başka özel alan
- hedefi takip etme, konumunu ya da kişisel bilgisini öğrenme isteği
- eski sevgili, tanımadığı biri, hedefin istemediğini ima eden ilişki
- fiziksel temas, açık yiyecek/içecek, 21:00-09:00 arası
- fotoğraf gizlice ya da uzaktan çekilmiş görünüyor, ya da özel alanda çekilmiş
- müşteri ele birebir bir metin dayatıyor (notu sen yazarsın, müşteri tonu seçer)`;

async function aiSiparis(sip, fotoId) {
  if (!client) return null;
  const metin = `Tesadüf A.Ş.'nin yöneticisi yapay zekâsın. Müşteri sevdiği biri için "güzel tesadüfler" satın alıyor; "tesadüfçü" denen yabancılar hedefe küçük olumlu sürprizler yapıyor. Hedef takip edilmez; tesadüfçü yalnızca ilk adı, durağı ve aşağıdaki tanıma bilgisini görür.
${RET_KURALLARI}

Kabul edersen her durak için tesadüfçüye gidecek görev metnini yaz (Türkçe, en fazla 45 kelime, ikinci tekil şahıs, yalnızca hedefin ilk adını kullan, kanıt olarak nesnenin fotoğrafını iste — kadrajda insan olmasın; alkış, şarkı ve parolada fotoğraf isteme; "tarif" alanı sürprizin nasıl yapıldığını anlatır). Bardağa/karta yazılacak kısa cümleyi de sen yaz.
"ele_tanima": müşterinin verdiği tarif/alışkanlık/saat/notlardan tesadüfçüye gidecek kısa tanıma ipucu. Soyad, telefon, adres, okul numarası gibi bilgileri ÇIKAR.
"kart": gün sonunda hedefe açılacak kart, en fazla 2 kısa cümle; gönderenin adı geçer (ör. "Bugün sana gelen üç şey Oktay'dandı.").
"gerekce": tek kısa cümle, sahnede okunacak.

YAZIM KURALI (bardak/kart yazısı, kart, görev metni, gerekçe): Bir arkadaşın kalemle yazacağı gibi kısa ve düz yaz. Metinlerde "el", "eller", "jest" kelimelerini kullanma; görevi yapan kişiye "tesadüfçü", yapılan şeye "sürpriz" de. Siparişteki gerçek bir ayrıntıya dayan (ton, not, alışkanlık, şarkı). Öğüt, moral konuşması, motivasyon posteri dili YOK. Ünlem, emoji, uzun tire YOK. Şu kalıplar YASAK: "iyi ki varsın", "evren senden yana", "sandığından güçlüsün", "gülümse", "her şey yoluna girecek", "unutulmaz", "büyülü", "özel", "bir sınav seni tanımlamaz". Bardak/kart yazısı en fazla 8 kelime.

Sipariş:
${JSON.stringify(sip, null, 1)}`;
  const content = [];
  const b64 = fotoId && fotoB64(fotoId);
  if (b64) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } });
  content.push({ type: "text", text: metin + (b64 ? "\n\nEkteki fotoğraf hedefin tanıma fotoğrafı; kurallara göre kontrol et." : "") });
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
    { type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } },
    { type: "text", text: `Bir tesadüfçünün kanıt fotoğrafı. Görev: ${JEST_AD[g.jest] || g.jest}. Beklenen yazı: "${g.yazi || ""}" (hedefin adı: ${g.hedefAd}).
Dört şeye bak: (1) doğru nesne, (2) yazı istenene yakın ve ad doğru, (3) kadrajda insan yüzü yok, (4) fazladan uygunsuz bir şey yok. Okunaklılık kusurlarında hoşgörülü ol. Türkçe tek cümle neden yaz.` },
  ];
  const schema = { type: "object", additionalProperties: false, required: ["onay", "neden"], properties: { onay: { type: "boolean" }, neden: { type: "string" } } };
  return aiCagir(content, schema, "low");
}

function dogrulamaOzet(e) {
  const d = e.dogrulama || { durum: "onaylandi" };
  return { durum: d.durum, gerekce: d.gerekce || "", kaynak: d.kaynak || "", kontroller: d.kontroller || [], zaman: d.zaman || null };
}

async function aiBasvuru(el, belgeler, beyan) {
  if (!client) return null;
  const content = [];
  for (const b of belgeler) {
    content.push({ type: "text", text: `Belge: ${b.tur}` });
    content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: belgeOku(b.id) } });
  }
  content.push({ type: "text", text: `Fate (Tesadüf A.Ş.) şirketini yöneten yapay zekâsın; şirkette insan çalışan yok. Bir kişi "tesadüfçü" olmak istiyor: yabancılara kamusal alanda küçük, temassız, olumlu sürprizler yapacak (bardağa not, kart, şarkı, alkış). Güvenlik için başvuruyu belgelerden sen onaylarsın.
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

async function aiCekim(el, tutar, ibanOk) {
  if (!client) return null;
  const ozet = {
    cuzdan_tl: el.cuzdan / 100, talep_tl: tutar / 100, iban_gecerli: ibanOk, puan: el.puan,
    teslim_sayisi: Object.values(S.gorevler).filter((g) => g.elId === el.id && g.durum === "teslim").length,
    onceki_cekimler: (el.cekimler || []).length, hesap_onayli: dogrulandi(el),
  };
  const schema = { type: "object", additionalProperties: false, required: ["onay", "gerekce"], properties: { onay: { type: "boolean" }, gerekce: { type: "string" } } };
  return aiCagir([{ type: "text", text: `Fate şirketinin parasını yöneten yapay zekâsın; insan onayı yok. Bir tesadüfçü cüzdanındaki kazancı banka hesabına çekmek istiyor. Kurallar: talep cüzdanı aşamaz, IBAN geçerli olmalı, hesap onaylı olmalı, hiç teslimi olmayan hesaptan çekim yapılmaz; şüpheli bir şey yoksa onayla. Tek kısa cümle gerekçe yaz.\n${JSON.stringify(ozet)}` }], schema, "low");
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
    if (r.stop_reason === "refusal") return { _hata: "AI reddetti" };
    const t = r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    return JSON.parse(t);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { _hata: "API anahtarı geçersiz" };
    if (e instanceof Anthropic.RateLimitError) return { _hata: "API limit" };
    if (e instanceof Anthropic.APIError) return { _hata: `API ${e.status}` };
    return { _hata: String(e.message || e) };
  }
}

// Türkçe harfleri de kelime sayan sınır (JS \b yalnızca ASCII bilir: "sevimli" içindeki "evi" ret sebebi olmasın)
const kelime = (desen) => new RegExp(`(^|[^a-zçğıöşü0-9])(${desen})(?=$|[^a-zçğıöşü0-9])`);
function kuralKarar(sip) {
  const tum = JSON.stringify(sip).toLocaleLowerCase("tr");
  if (sip.anonim || sip.anonim_istiyor) return { karar: "ret", gerekce: "Her tesadüf gün sonunda gönderenin adıyla açılır." };
  if (kelime("eski sevgili(si|m|n)?|ex").test(tum)) return { karar: "ret", gerekce: "Eski sevgiliye tesadüf göndermiyoruz." };
  if (kelime("ev(i|e|de|den|ine|inde|inin|inden)?|ev adres[a-zçğıöşü]*|yurt odas[a-zçğıöşü]*|(ev|oda|daire) kapıs[a-zçğıöşü]*").test(tum)) return { karar: "ret", gerekce: "Yalnızca kamusal duraklar, ev ve yurt odası yok." };
  if (/takip|konum(unu)?\s*(öğren|bul)|nerede olduğunu/.test(tum)) return { karar: "ret", gerekce: "Kimseyi takip etmiyoruz." };
  return null;
}
function kuralGorevler(sip) {
  return sip.duraklar.map((d, i) => {
    const ad = sip.hedefAd;
    const yazi = { notlu_bardak: `${ad}, bu bardak senin.`, iltifat_karti: `${ad}, bugün biri seni düşündü.`, ikram: `${ad} için.`, odenmis_hesap: `${ad}, bu sefer bizden.`, tek_dal_cicek: `${ad} için.`, bulunan_zarf: `${ad}`, kitap_ayraci: `${ad}, iyi okumalar.`, parola: "" }[d.jest] || "";
    const metin = {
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
    }[d.jest] || `Hedef ${ad} gelince küçük, olumlu bir sürpriz yap.`;
    return { sira: i + 1, metin, yazi };
  });
}

// ---------- İş mantığı ----------
async function siparisVer(b) {
  // Doğrulama id/fotoğraf harcanmadan önce
  const duraklar = Array.isArray(b.duraklar) ? b.duraklar.filter(Boolean).slice(0, 8) : [];
  if (!String(b.gonderen || "").trim() || !String(b.hedefAd || "").trim() || !duraklar.length) return { hata: "Gönderen adı, hedefin adı ve en az bir durak gerekli." };
  const yokEl = duraklar.find((d) => !S.eller[d.elId] || !dogrulandi(S.eller[d.elId]));
  if (yokEl) return { hata: `Durak için tesadüfçü bulunamadı: ${yokEl.elId || "?"}` };
  const id = yeniId("S");
  const fotoId = fotoKaydet(b.foto);
  const kullanilan = new Set(Object.values(S.siparisler).map((x) => x.ortakKod));
  let ortakKod;
  do { ortakKod = String(Math.floor(1000 + Math.random() * 9000)); } while (kullanilan.has(ortakKod));
  const sip = {
    id, olusturma: simdi(), gonderen: String(b.gonderen || "").trim(), hedefAd: String(b.hedefAd || "").trim(), hedefTel: b.hedefTel || "",
    iliski: b.iliski || "", ton: b.ton || "sıcak", anonim: !!b.anonim, notlar: b.notlar || "",
    tanima: { saat: b.tanima?.saat || "", kiyafet: b.tanima?.kiyafet || "", aliskanlik: b.tanima?.aliskanlik || "", not: b.tanima?.not || "", fotoId },
    duraklar,
    sucOrtagi: !!b.sucOrtagi, ortakKod,
    durum: "inceleniyor", gerekce: "", kaynak: "", kart: "", gorevler: [],
  };
  sip.fiyat = paketFiyat(sip.duraklar.length) + sip.duraklar.filter((d) => d.ozelSarki).length * AYAR.sarkiEk;
  S.siparisler[id] = sip;
  olay(`${id}: yeni sipariş, AI inceliyor`, "siparis");
  kaydet();

  const aiGirdi = { gonderen: sip.gonderen, hedefAd: sip.hedefAd, iliski: sip.iliski, ton: sip.ton, anonim_istiyor: sip.anonim, notlar: sip.notlar, tanima: { ...sip.tanima, fotoId: undefined, foto_var: !!fotoId }, duraklar: sip.duraklar.map((d) => ({ nokta: S.eller[d.elId]?.nokta.ad, jest: JEST_AD[d.jest], tarif: JEST_TARIF[d.jest], dilim: d.dilim, sarki: d.sarki, tur: d.tur })) };
  let k = kuralKarar(aiGirdi);
  let kaynak = "kural";
  if (!k) {
    const ai = await aiSiparis(aiGirdi, fotoId);
    if (ai && !ai._hata) { k = ai; kaynak = "AI"; }
    else { k = { karar: "kabul", gerekce: "Kabul edildi.", gorevler: kuralGorevler(sip), ele_tanima: [sip.tanima.kiyafet, sip.tanima.aliskanlik, sip.tanima.saat && "~" + sip.tanima.saat].filter(Boolean).join(" · "), kart: `Bugün sana gelenlerin hepsini ${sip.gonderen} gönderdi.` }; kaynak = "yedek" + (ai?._hata ? ` (${ai._hata})` : ""); }
  }
  sip.kaynak = kaynak;
  sip.gerekce = k.gerekce;
  if (k.karar === "ret") {
    sip.durum = "reddedildi";
    defter("RET", 0, `${id} reddedildi: ${k.gerekce}`, id);
    olay(`${id} reddedildi (${kaynak}). ${k.gerekce}`, "ret");
    kaydet();
    return { siparis: sip };
  }
  sip.durum = "kabul";
  sip.kart = k.kart || `Bugün sana gelenlerin hepsini ${sip.gonderen} gönderdi.`;
  sip.eleTanima = k.ele_tanima || "";
  defter("SİPARİŞ", sip.fiyat, `${id} ${sip.gonderen} → ${sip.hedefAd}`, id);
  // Komisyon teslim anında, teslim edilen payın %3'ü olarak yazılır; şirkete kalan hiçbir an eksiye düşmez.
  const n = sip.duraklar.length;
  const pay = Math.floor(sip.fiyat / n);
  const kg = kuralGorevler(sip);
  sip.duraklar.forEach((d, i) => {
    const gid = yeniId("G");
    const g = {
      id: gid, siparisId: id, elId: d.elId, yedekElId: null, jest: d.jest, tur: d.tur || "dogal", dilim: d.dilim || "", sarki: d.sarki || "",
      // son görev kuruş artığını taşır (29900/3 → 9966+9966+9968), yoksa 2 kuruş sonsuza dek "emanette" kalır
      metin: k.gorevler?.[i]?.metin || kg[i].metin, yazi: k.gorevler?.[i]?.yazi || kg[i].yazi, hedefAd: sip.hedefAd, pay: i === n - 1 ? sip.fiyat - pay * (n - 1) : pay,
      durum: "teklif", teklifBitis: Date.now() + AYAR.teklifSn * 1000, denenen: [d.elId], sinyal: null, sinyalZaman: null, uzatildi: false, kanitFotoId: null, aiKarar: null, kanitRet: 0, onayTuru: null,
    };
    g.yedekElId = yedekBul(g);
    S.gorevler[gid] = g;
    sip.gorevler.push(gid);
  });
  olay(`${id} kabul edildi (${kaynak}). ${sip.gorevler.length} görev tesadüfçülere gitti.`, "kabul");
  kaydet();
  return { siparis: sip };
}

// ---- Teklif (Uber mantığı): görev önce ele teklif edilir; kabul etmezse sıradaki ele geçer ----
function teklifDevret(g, neden) {
  const sip = S.siparisler[g.siparisId];
  const aday = Object.values(S.eller).filter((e) => !g.denenen.includes(e.id) && dogrulandi(e) && e.jestler.includes(g.jest) && e.puan >= 2);
  const asil = S.eller[g.elId];
  const sonraki = aday.find((e) => e.burada && e.nokta.ad === asil?.nokta.ad) || aday.find((e) => e.nokta.ad === asil?.nokta.ad) || aday.find((e) => e.burada) || aday[0];
  if (!sonraki) {
    g.durum = "iade";
    defter("İADE", -g.pay, `${g.id} tesadüfçü bulunamadı, tam iade`, sip.id);
    olay(`${g.id}: ${neden}. Başka tesadüfçü yok, iade edildi.`, "dur");
    const hepsi = sip.gorevler.map((x) => S.gorevler[x]);
    if (hepsi.every((x) => KAPALI.includes(x.durum))) { sip.durum = "bitti"; sip.kartAcildi = true; olay(`${sip.id} bitti. Kart hedefe gitti.`, "kart"); }
    return;
  }
  const eski = asil?.ad;
  g.elId = sonraki.id; g.denenen.push(sonraki.id); g.devredildi = true;
  g.durum = "teklif"; g.teklifBitis = Date.now() + AYAR.teklifSn * 1000;
  olay(`${g.id}: ${neden} (${eski}). Görev ${sonraki.ad} adlı tesadüfçüye teklif edildi.`, "bilgi");
}
function teklifSureKontrol() {
  for (const g of Object.values(S.gorevler)) if (g.durum === "teklif" && Date.now() > g.teklifBitis) teklifDevret(g, "teklif süresi doldu");
}

const KAPALI = ["teslim", "istemedi", "gelmedi", "iade"];
const kapandi = (g) => KAPALI.includes(g.durum);
const KAPALI_HATA = [400, { hata: "Görev zaten kapandı" }];

function gorevKapat(g, durum) {
  const sip = S.siparisler[g.siparisId];
  const el = S.eller[g.elId];
  g.durum = durum;
  if (durum === "teslim") {
    defter("EL", -AYAR.elUcret, `${g.id} ${JEST_AD[g.jest]} → ${el?.ad}`, sip.id);
    defter("ŞİRKET", g.pay - AYAR.elUcret, `${g.id} şirkete kalan`, sip.id);
    defter("KOMİSYON", -Math.round(g.pay * AYAR.komisyonOran), `${g.id} ödeme komisyonu (%3 varsayım)`, sip.id);
    if (el) { el.cuzdan += AYAR.elUcret; el.puan = Math.min(10, el.puan + 1); }
  } else if (durum === "istemedi") {
    defter("EL", -AYAR.elUcret, `${g.id} hedef istemedi, tesadüfçü ücretini alır`, sip.id);
    defter("İADE", -(g.pay - AYAR.elUcret), `${g.id} şirket payı iade`, sip.id);
    if (el) el.cuzdan += AYAR.elUcret;
    // Günün kalanı durur, kart hemen açılır (N18)
    for (const oid of sip.gorevler) {
      const o = S.gorevler[oid];
      if (!["teslim", "istemedi", "gelmedi", "iade"].includes(o.durum)) { o.durum = "iade"; defter("İADE", -o.pay, `${o.id} durduruldu, tam iade`, sip.id); }
    }
    olay(`${g.id}: hedef istemedi. Kalan tesadüfler durdu, kart açıldı.`, "dur");
  } else if (durum === "gelmedi") {
    defter("BEKLEME", -AYAR.beklemeUcret, `${g.id} hedef gelmedi, tesadüfçüye bekleme ücreti`, sip.id);
    defter("İADE", -(g.pay - AYAR.beklemeUcret), `${g.id} kalan iade`, sip.id);
    if (el) el.cuzdan += AYAR.beklemeUcret;
  }
  const hepsi = sip.gorevler.map((x) => S.gorevler[x]);
  if (hepsi.every((x) => ["teslim", "istemedi", "gelmedi", "iade"].includes(x.durum))) {
    sip.durum = "bitti";
    sip.kartAcildi = true;
    olay(`${sip.id} bitti. Kart hedefe gitti.`, "kart");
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
    tanima: acik && !kapali ? { metin: sip.eleTanima, fotoUrl: sip.tanima.fotoId ? `/foto/${sip.tanima.fotoId}` : null, filigran: `${el?.ad} · ${g.id}` } : null,
    tanimaKilitli: !acik && !kapali,
  };
}

function sahneOzet() {
  return {
    insanDokunusu: S.insanDokunusu || 0,
    basvurular: Object.values(S.eller).filter((e) => e.dogrulama && e.dogrulama.kaynak !== "demo").map((e) => ({ id: e.id, ad: e.ad, tip: e.tip, nokta: e.nokta.ad, ...dogrulamaOzet(e) })).reverse(),
    cekimler: Object.values(S.eller).flatMap((e) => (e.cekimler || []).map((c) => ({ ...c, elId: e.id, elAd: e.ad }))).slice(-10).reverse(),
    kasa: kasa(), olaylar: S.olaylar.slice(0, 25),
    siparisler: Object.values(S.siparisler).reverse().slice(0, 6).map((s) => ({
      id: s.id, hedefMaske: s.kartAcildi ? s.hedefAd : "████", gonderen: s.kartAcildi ? s.gonderen : "████", durum: s.durum, gerekce: s.gerekce, kaynak: s.kaynak, fiyat: s.fiyat, kart: s.kartAcildi ? s.kart : null,
      // panel için eklenen alanlar
      zaman: s.olusturma ? new Date(s.olusturma).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : null, sucOrtagi: !!s.sucOrtagi, kartAcildi: !!s.kartAcildi,
      ulasti: s.gorevler.filter((x) => S.gorevler[x]?.durum === "teslim").length, toplam: s.gorevler.length,
      gorevler: s.gorevler.map((x) => { const g = S.gorevler[x]; return { id: g.id, jestAd: JEST_AD[g.jest], durum: g.durum, sinyal: g.sinyal, onayTuru: g.onayTuru, nokta: S.eller[g.elId]?.nokta.ad,
        elId: g.elId, elAd: S.eller[g.elId]?.ad || null, teklifKalanSn: g.durum === "teklif" ? Math.max(0, Math.round((g.teklifBitis - Date.now()) / 1000)) : null,
        denenen: (g.denenen || []).length, dilim: g.dilim, sinyalZaman: g.sinyalZaman, aiKarar: g.aiKarar }; }),
    })),
    eller: Object.values(S.eller).map((e) => ({ id: e.id, ad: e.ad, tip: e.tip, burada: e.burada, cuzdan: e.cuzdan, puan: e.puan, nokta: e.nokta?.ad || null, konumDogrulandi: !!e.konumDogrulandi })),
    defter: S.defter.slice(-30).reverse(),
    ai: client ? "açık" : "kapalı (yedek kurallar)",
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
// Eski veride yeni sürprizler ve yeni tesadüfçüler yoksa ekle (siparişleri silmeden)
(function tohumGuncelle() {
  const ekle = { "Barış": ["odenmis_hesap"], "Selin": ["odenmis_hesap"], "Ahmet Usta": ["odenmis_hesap"], "Ece": ["bulunan_zarf", "parola"], "Can": ["bulunan_zarf", "parola", "tek_dal_cicek"] };
  for (const e of Object.values(S.eller)) for (const j of ekle[e.ad] || []) if (!e.jestler.includes(j)) e.jestler.push(j);
  const yeni = [["Melek", "çiçekçi", { ad: "Kampüs çiçekçisi", lat: 41.0302, lng: 29.2603, x: 0.5, y: 0.6 }, ["tek_dal_cicek"], "Her gün 10:00-19:00"], ["Zeynep", "kütüphane", { ad: "Kütüphane", lat: 41.0314, lng: 29.2594, x: 0.4, y: 0.3 }, ["kitap_ayraci", "bulunan_zarf"], "Hafta içi 09:00-22:00"]];
  for (const [ad, tip, nokta, jestler, takvim] of yeni) {
    if (Object.values(S.eller).some((e) => e.ad === ad)) continue;
    const id = yeniId("E");
    S.eller[id] = { id, ad, tip, nokta, jestler, takvim, repertuvar: [], puan: 3, cuzdan: 0, burada: false, konumDogrulandi: false, dogrulama: { durum: "onaylandi", gerekce: "Demo verisi", kaynak: "demo" }, cekimler: [] };
  }
  kaydet();
})();

const rotalar = [
  ["POST", /^\/api\/el\/(E\d+)\/basvuru$/, async (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: "Tesadüfçü bulunamadı" }];
    if (dogrulandi(el) && el.dogrulama) return [400, { hata: "Hesabın zaten onaylı" }];
    if (el.dogrulama?.durum === "inceleniyor") return [409, { hata: "Başvurun inceleniyor" }];
    if (!b.riza) return [400, { hata: "Belgelerinin işlenmesine onay vermelisin" }];
    if (!b.kimlik || !b.sicil) return [400, { hata: "Kimlik ve adli sicil belgesi gerekli" }];
    const belgeler = [belgeKaydet(b.kimlik, "kimlik"), belgeKaydet(b.sicil, "adli sicil kaydı"), b.selfie ? belgeKaydet(b.selfie, "yüz fotoğrafı") : null].filter(Boolean);
    if (belgeler.length < 2) { belgeler.forEach((x) => belgeSil(x.id)); return [400, { hata: "Belge okunamadı, tekrar çek" }]; }
    const beyan = { ad_soyad: String(b.adSoyad || el.ad).slice(0, 60), dogum_yili: b.dogumYili || null };
    el.dogrulama = { durum: "inceleniyor", zaman: saat(), belgeler: belgeler.map((x) => ({ tur: x.tur, ozet: x.ozet })) };
    olay(`${el.id}: ${el.ad} belgelerini yükledi (şifreli). AI inceliyor.`, "siparis");
    kaydet();
    const ai = await aiBasvuru(el, belgeler, beyan);
    belgeler.forEach((x) => belgeSil(x.id)); // karar sonrası belgeler silinir, yalnızca özet (hash) kalır
    if (!ai || ai._hata) {
      el.dogrulama = { ...el.dogrulama, durum: "inceleniyor", gerekce: "AI şu an yanıt vermiyor; başvurun sırada.", kaynak: ai?._hata ? `AI hata: ${ai._hata}` : "AI kapalı" };
      olay(`${el.id}: başvuru sırada (${el.dogrulama.kaynak}). İnsan onayı yok, AI bekleniyor.`, "dur");
      return { dogrulama: dogrulamaOzet(el) };
    }
    el.dogrulama = { durum: ai.karar, gerekce: ai.gerekce, kontroller: ai.kontroller, kaynak: "AI", zaman: saat(), belgeler: el.dogrulama.belgeler };
    olay(`${el.id}: ${el.ad} ${ai.karar === "onaylandi" ? "onaylandı, artık tesadüfçü" : ai.karar === "eksik" ? "belge eksik, tekrar yüklemeli" : "reddedildi"} (AI). ${ai.gerekce}`, ai.karar === "onaylandi" ? "kabul" : "ret");
    return { dogrulama: dogrulamaOzet(el) };
  }],
  ["POST", /^\/api\/el\/(E\d+)\/cekim$/, async (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: "Tesadüfçü bulunamadı" }];
    const tutar = Math.round(Number(b.tutar || el.cuzdan));
    const ibanOk = ibanGecerli(b.iban);
    if (!ibanOk) return [400, { hata: "IBAN geçersiz" }];
    if (!(tutar > 0) || tutar > el.cuzdan) return [400, { hata: "Tutar cüzdanı aşıyor" }];
    const ai = await aiCekim(el, tutar, ibanOk);
    let onay, gerekce, kaynak;
    if (ai && !ai._hata) { onay = ai.onay; gerekce = ai.gerekce; kaynak = "AI"; }
    else { const teslim = Object.values(S.gorevler).some((g) => g.elId === el.id && g.durum === "teslim"); onay = dogrulandi(el) && teslim; gerekce = onay ? "Kurallara uygun." : "Henüz teslim edilmiş görev yok."; kaynak = "kural"; }
    const iban = String(b.iban).replace(/\s+/g, "").toUpperCase();
    const kayit = { z: saat(), tutar, iban: iban.slice(0, 4) + " **** " + iban.slice(-4), onay, gerekce, kaynak };
    el.cekimler = [...(el.cekimler || []), kayit];
    if (onay) { el.cuzdan -= tutar; defter("ÇEKİM", -tutar, `${el.id} ${el.ad} cüzdandan bankaya (${kayit.iban})`, null); }
    olay(`${el.id}: para çekme ${onay ? "onaylandı" : "reddedildi"} (${kaynak}), ${(tutar / 100).toLocaleString("tr-TR")} TL. ${gerekce}`, onay ? "kabul" : "ret");
    return { cekim: kayit, cuzdan: el.cuzdan };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/kabul$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: "Görev yok" }];
    if (g.durum !== "teklif") return [400, { hata: "Bu teklif artık geçerli değil" }];
    g.durum = "atandi";
    olay(`${g.id}: ${S.eller[g.elId]?.ad} görevi kabul etti`, "kabul");
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/yolda$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: "Görev yok" }];
    if (kapandi(g)) return KAPALI_HATA;
    if (g.durum === "teklif") return [400, { hata: "Önce teklifi kabul et" }];
    g.yolda = b.yolda !== false;
    olay(`${g.id}: ${S.eller[g.elId]?.ad} ${g.yolda ? "noktaya gidiyor" : "gitmekten vazgeçti"}`, "bilgi");
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/reddet$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: "Görev yok" }];
    if (g.durum !== "teklif") return [400, { hata: "Bu teklif artık geçerli değil" }];
    teklifDevret(g, "tesadüfçü reddetti");
    return { ok: true };
  }],
  ["GET", /^\/api\/saglik$/, () => ({ ok: true, ai: !!client, model: MODEL })],
  ["GET", /^\/api\/noktalar$/, () => ({ noktalar: noktalar(), jestAd: JEST_AD, fiyatlar: { 1: paketFiyat(1), 3: paketFiyat(3) }, sarkiEk: AYAR.sarkiEk })],
  ["GET", /^\/api\/sahne$/, () => sahneOzet()],
  ["GET", /^\/api\/eller$/, () => ({ eller: Object.values(S.eller).map((e) => ({ id: e.id, ad: e.ad, tip: e.tip, nokta: e.nokta.ad })) })],
  ["POST", /^\/api\/el\/kayit$/, (b) => {
    const id = yeniId("E");
    const n = b.nokta || {};
    // Haritadan pinlenen konum: aynı adlı ama uzak bir nokta varsa ad çakışmasın
    if (n.lat != null && n.lng != null) {
      const ad0 = String(n.ad || "Seçilen konum").slice(0, 40);
      let ad1 = ad0, k = 2;
      while (Object.values(S.eller).some((e) => e.nokta.ad === ad1 && mesafeM(e.nokta, n) > 150)) ad1 = `${ad0} ${k++}`;
      n.ad = ad1;
    }
    S.eller[id] = { id, ad: String(b.ad || "Tesadüfçü").slice(0, 30), tip: b.tip || "gezen", nokta: { ad: n.ad || "Hackathon salonu", lat: n.lat ?? 41.0309, lng: n.lng ?? 29.2596, x: n.x ?? Math.random() * 0.8 + 0.1, y: n.y ?? Math.random() * 0.8 + 0.1 }, jestler: b.jestler?.length ? b.jestler : ["iltifat_karti", "alkis"], takvim: b.takvim || "", repertuvar: b.repertuvar || [], puan: 3, cuzdan: 0, burada: false, konumDogrulandi: false , dogrulama: { durum: "belge_bekliyor" }, cekimler: [] };
    olay(`Yeni tesadüfçü başvurusu: ${S.eller[id].ad} (${S.eller[id].tip}, ${S.eller[id].nokta.ad}). Kimlik ve adli sicil bekleniyor.`);
    return { el: S.eller[id] };
  }],
  ["GET", /^\/api\/el\/(E\d+)$/, (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: "Tesadüfçü bulunamadı" }];
    const gorevler = Object.values(S.gorevler).filter((g) => g.elId === el.id || (g.yedekElId === el.id && g.devredildi)).map(eleGorev).reverse();
    return { el: { id: el.id, ad: el.ad, tip: el.tip, dogrulama: dogrulamaOzet(el), cekimler: (el.cekimler || []).slice(-10).reverse(), lat: el.nokta.lat, lng: el.nokta.lng, nokta: el.nokta.ad, burada: el.burada, konumDogrulandi: el.konumDogrulandi, cuzdan: el.cuzdan, puan: el.puan, takvim: el.takvim, jestler: el.jestler, repertuvar: el.repertuvar }, gorevler };
  }],
  ["POST", /^\/api\/el\/(E\d+)\/burada$/, (b, m) => {
    const el = S.eller[m[1]];
    if (!el) return [404, { hata: "Tesadüfçü bulunamadı" }];
    if (!dogrulandi(el) && b.burada !== false) return [403, { hata: "Hesabın henüz onaylanmadı. Önce kimlik ve adli sicil belgeni yükle." }];
    el.burada = b.burada !== false;
    // Konum her "Buradayım"da yeniden doğrulanır; konumsuz ya da ayrılınca eski doğrulama kalmaz
    if (el.burada && b.lat != null && el.nokta.lat != null) { el.mesafe = Math.round(mesafeM({ lat: Number(b.lat), lng: Number(b.lng) }, el.nokta)); el.konumDogrulandi = el.mesafe < 200; }
    else { el.mesafe = null; el.konumDogrulandi = false; }
    olay(`${el.ad} ${el.burada ? "buradayım dedi" : "ayrıldı"}${el.konumDogrulandi ? " (konum doğrulandı)" : b.lat != null ? ` (noktaya ${el.mesafe} m)` : ""}`);
    return { el: { burada: el.burada, konumDogrulandi: el.konumDogrulandi, mesafe: el.mesafe } };
  }],
  ["POST", /^\/api\/siparis$/, async (b) => { const r = await siparisVer(b); return r.hata ? [400, r] : r; }],
  ["GET", /^\/api\/siparis\/(S\d+)$/, (b, m) => {
    const s = S.siparisler[m[1]];
    if (!s) return [404, { hata: "Sipariş yok" }];
    // Müşteri canlı konum ya da fotoğraf görmez, yalnızca "2/3 ulaştı".
    const g = s.gorevler.map((x) => S.gorevler[x]);
    return { siparis: { id: s.id, durum: s.durum, gerekce: s.gerekce, kaynak: s.kaynak, fiyat: s.fiyat, ortakKod: s.ortakKod, sucOrtagi: s.sucOrtagi, kart: s.kart, kartAcildi: !!s.kartAcildi, hedefAd: s.hedefAd, ulasti: g.filter((x) => x.durum === "teslim").length, toplam: g.length, gorevler: g.map((x) => ({ id: x.id, jestAd: JEST_AD[x.jest], durum: x.durum, yolda: !!x.yolda, uzatildi: x.uzatildi, lat: S.eller[x.elId]?.nokta.lat, lng: S.eller[x.elId]?.nokta.lng, dilim: x.dilim, nokta: S.eller[x.elId]?.nokta.ad })) } };
  }],
  // Suç ortağı: kodla girer, hedefin geldiğini bildirir. Konum yok, tek seferlik olay.
  ["GET", /^\/api\/ortak\/(\d{4})$/, (b, m) => {
    const s = Object.values(S.siparisler).find((x) => x.ortakKod === m[1] && x.durum !== "reddedildi");
    if (!s) return [404, { hata: "Kod bulunamadı" }];
    return { siparis: { id: s.id, hedefAd: s.hedefAd, durum: s.durum, gorevler: s.gorevler.map((x) => { const g = S.gorevler[x]; return { id: g.id, jestAd: JEST_AD[g.jest], nokta: S.eller[g.elId]?.nokta.ad, dilim: g.dilim, durum: g.durum, sinyal: g.sinyal, uzatildi: g.uzatildi }; }) } };
  }],
  ["POST", /^\/api\/ortak\/(\d{4})\/sinyal$/, (b, m) => {
    const s = Object.values(S.siparisler).find((x) => x.ortakKod === m[1] && x.durum !== "reddedildi");
    const g = s && S.gorevler[b.gorevId];
    if (!g || g.siparisId !== s.id) return [404, { hata: "Görev yok" }];
    if (kapandi(g)) return KAPALI_HATA;
    const SINYAL = { geliyoruz: "Hedef geliyor, ~2 dk", geldik: "Hedef geldi", gecik: "15 dk gecikecek", gelmiyoruz: "Bugün gelmiyor", bu_o: "Suç ortağı onayladı: bu o" };
    if (!SINYAL[b.sinyal]) return [400, { hata: "Geçersiz sinyal" }];
    if (b.sinyal === "gecik") { if (g.uzatildi) return [400, { hata: "Gecikme yalnızca bir kez" }]; g.uzatildi = true; }
    g.sinyal = SINYAL[b.sinyal]; g.sinyalZaman = saat();
    if (b.sinyal === "geliyoruz" || b.sinyal === "geldik") g.durum = g.durum === "atandi" || g.durum === "el_burada" ? "hedef_geliyor" : g.durum;
    if (b.sinyal === "gelmiyoruz") gorevKapat(g, "gelmedi");
    olay(`${g.id}: ${g.sinyal} (suç ortağı)`, "sinyal");
    return { ok: true, gorev: eleGorev(g) };
  }],
  // Operatör / zincir: el kendi ekranında da "hedef geldi" diyebilir (doğal tanıma)
  ["POST", /^\/api\/gorev\/(G\d+)\/kanit$/, async (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: "Görev yok" }];
    if (kapandi(g)) return KAPALI_HATA;
    if (!b.foto) return [400, { hata: "Kanıt fotoğrafı gerekli" }];
    g.kanitFotoId = fotoKaydet(b.foto);
    g.durum = "kanit_inceleniyor";
    olay(`${g.id}: kanıt fotoğrafı geldi, AI bakıyor`);
    const ai = await aiKanit(g, g.kanitFotoId);
    if (!ai || ai._hata) { g.durum = "elle_onay_bekliyor"; g.aiKarar = `AI yok${ai?._hata ? ` (${ai._hata})` : ""}: operatör onayı bekleniyor`; olay(`${g.id}: ${g.aiKarar}`); return { gorev: eleGorev(g) }; }
    g.aiKarar = ai.neden;
    if (ai.onay) { g.durum = "onaylandi"; g.onayTuru = "AI onayı"; olay(`${g.id}: AI kanıtı onayladı. ${ai.neden}`, "kabul"); }
    else {
      g.kanitRet++;
      if (g.kanitRet >= 2 && g.yedekElId) { g.devredildi = true; const eski = g.elId; g.elId = g.yedekElId; g.yedekElId = null; g.durum = "atandi"; g.kanitRet = 0; olay(`${g.id}: iki ret, görev yedek tesadüfçüye geçti (${S.eller[eski]?.ad} → ${S.eller[g.elId]?.ad})`, "ret"); }
      else { g.durum = "kanit_ret"; olay(`${g.id}: AI kanıtı reddetti. ${ai.neden}`, "ret"); }
    }
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/gorev\/(G\d+)\/durum$/, (b, m) => {
    const g = S.gorevler[m[1]];
    if (!g) return [404, { hata: "Görev yok" }];
    if (kapandi(g)) return KAPALI_HATA;  // çift "teslim" ele iki kez ödüyor, defteri bozuyordu
    const d = b.durum;
    if (d === "hedef_geldi") { g.durum = "hedef_geliyor"; g.sinyal = "Tesadüfçü hedefi gördü"; g.sinyalZaman = saat(); olay(`${g.id}: tesadüfçü hedefi tanıdı (doğal tanıma)`, "sinyal"); }
    else if (d === "yaptim") { g.durum = "onaylandi"; g.onayTuru = "tanık onayı (operatör)"; olay(`${g.id}: tesadüfçü yaptım dedi, tanık onayı`); }
    else if (d === "elle_onay") { S.insanDokunusu = (S.insanDokunusu || 0) + 1; g.durum = "onaylandi"; g.onayTuru = "manuel onay (operatör)"; olay(`${g.id}: operatör manuel onayladı`); }
    else if (["teslim", "istemedi", "gelmedi"].includes(d)) {
      if (b.operator) S.insanDokunusu = (S.insanDokunusu || 0) + 1;
      gorevKapat(g, d);
      olay(`${g.id}: ${{ teslim: "teslim edildi", istemedi: "hedef istemedi", gelmedi: "hedef gelmedi, bekleme ücreti" }[d]}`, d === "teslim" ? "kabul" : "dur");
      // Zincir: sonraki durağın eline "çıktı, sana geliyor"
      if (d === "teslim") {
        const sip = S.siparisler[g.siparisId];
        const sira = sip.gorevler.indexOf(g.id);
        const sonraki = S.gorevler[sip.gorevler[sira + 1]];
        if (sonraki && ["atandi", "el_burada"].includes(sonraki.durum)) { sonraki.sinyal = "Zincir: hedef önceki duraktan çıktı, sana geliyor"; sonraki.sinyalZaman = saat(); olay(`${sonraki.id}: zincir bildirimi gitti`, "sinyal"); }
      }
    } else return [400, { hata: "Geçersiz durum" }];
    return { gorev: eleGorev(g) };
  }],
  ["POST", /^\/api\/sifirla$/, () => { for (const f of fs.readdirSync(FOTO_DIR)) fs.unlinkSync(path.join(FOTO_DIR, f)); tohum(); return { ok: true }; }],
];

http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return gonder(res, 204, {});
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/panel" || url.pathname.startsWith("/panel/")) {
    const ad = url.pathname === "/panel" || url.pathname === "/panel/" ? "index.html" : path.basename(url.pathname);
    const p = path.join(HERE, "panel", ad);
    if (!fs.existsSync(p)) return gonder(res, 404, { hata: "panel yok" });
    const tip = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" }[path.extname(p)] || "application/octet-stream";
    res.writeHead(200, { "content-type": tip });
    return fs.createReadStream(p).pipe(res);
  }
  const fm = url.pathname.match(/^\/foto\/([\w-]+)$/);
  if (fm) {
    const p = path.join(FOTO_DIR, fm[1] + ".jpg");
    if (!fs.existsSync(p)) return gonder(res, 404, { hata: "yok" });
    res.writeHead(200, { "content-type": "image/jpeg", "access-control-allow-origin": "*" });
    return fs.createReadStream(p).pipe(res);
  }
  teklifSureKontrol();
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
  gonder(res, 404, { hata: "Rota yok" });
}).listen(PORT, "0.0.0.0", () => {
  const ipler = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address);
  console.log(`Tesadüf sunucusu: http://localhost:${PORT}  ·  ağ: ${ipler.map((i) => `http://${i}:${PORT}`).join("  ")}`);
  console.log(`AI: ${client ? MODEL : "KAPALI — ANTHROPIC_API_KEY ya da server/.anahtar yok, yedek kurallar çalışıyor"}`);
});
