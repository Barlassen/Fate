# Tesadüf A.Ş. — API sözleşmesi

Sunucu: `server/server.js` (port 3000). Ekranlar sunucuya **doğrudan fetch atmaz**, `src/api.js` fonksiyonlarını kullanır. Tutarlar **kuruş** (tam sayı); ekranda `tl(kurus)` ile yazılır.

## Kavramlar
- **El**: tesadüfü yapan insan. `tip`: barista | kantin | müzisyen | gezen. Sabit bir `nokta`sı, `takvim`i (metin), `jestler`i, müzisyense `repertuvar`ı var.
- **Jest**: `notlu_bardak` | `ikram` | `iltifat_karti` | `alkis` | `sarki` (görünen adları `noktalar().jestAd` içinde).
- **Jest türü (`tur`)**: `dogal` (hedef kendini doğal yoldan tanıtır; el tanıma bilgisiyle bekler) | `ortak` (suç ortağı "geliyoruz" tuşuyla tetikler). Suç ortağı yoksa yalnızca `dogal` satılır.
- **Dilim**: `"19:00-19:20"` gibi 20 dakikalık aralık. Dakika seçilmez; tam anı sinyal belirler.
- **Gizlilik**: müşteri elin adını/konumunu görmez; el gönderenin adını/telefonunu görmez. Tanıma bilgisi (tarif + fotoğraf) ele yalnızca "Buradayım" dedikten sonra açılır, görev kapanınca kapanır, üstüne filigran basılır.

## Fonksiyonlar (`src/api.js`)

### Genel
- `noktalar()` → `{ noktalar: [{ ad, x, y, lat, lng, eller: [{ id, tip, jestler[], takvim, repertuvar[], puan, burada }] }], jestAd: {notlu_bardak:"Notlu bardak",…}, fiyatlar: {1:9900, 3:29900}, sarkiEk: 5000 }`
  - `x`,`y` 0-1 arası: kampüs haritasında pinin konumu (sol-üst 0,0).
- `sahne()` → `{ kasa: { giren, ellere, komisyon, iade, sirket, sirketNet, emanette }, olaylar: [{ z, metin, tur }], siparisler: [{ id, hedefMaske, gonderen, durum, gerekce, kaynak, fiyat, kart, gorevler: [{ id, jestAd, durum, sinyal, onayTuru, nokta }] }], eller: [{ id, ad, tip, burada, cuzdan, puan }], defter: [{ z, tur, tutar, aciklama }], ai }`
  - `olaylar[].tur`: bilgi | siparis | ret | kabul | sinyal | dur | kart
- `saglik()` → `{ ok, ai: bool, model }`, `sifirla()`

### Gönderen
- `siparisVer(s)` — `s`:
  ```js
  {
    gonderen: "Oktay",            // zorunlu, kartta açılır
    hedefAd: "Elif",              // zorunlu, yalnızca ilk ad
    hedefTel: "555...",           // gün sonu kartı buraya (demo: gösterilmez)
    iliski: "partner|aile|arkadaş|iş arkadaşı|diğer",
    ton: "sıcak|komik|şiirsel",
    anonim: false,                // true → AI reddeder (sahnedeki ret anı)
    notlar: "serbest metin",      // AI ayıklar, ele birebir gitmez
    sucOrtagi: true,              // suç ortağı var mı
    tanima: { saat: "19:10", kiyafet: "sarı atkı", aliskanlik: "latte söyler", not: "utangaç" },
    foto: "<base64 jpeg>",        // isteğe bağlı, hedefin fotoğrafı
    duraklar: [                   // 1-8 durak; 1 durak 99 TL, 3 durak 299 TL, diğer 99×n
      { elId: "E1", jest: "notlu_bardak", tur: "dogal", dilim: "19:00-19:20" },
      { elId: "E4", jest: "sarki", tur: "ortak", dilim: "19:30-19:50", sarki: "Duman - Bu Akşam", ozelSarki: false }
    ]
  }
  ```
  → `{ siparis: { id, durum: "kabul"|"reddedildi", gerekce, kaynak: "AI"|"kural"|"yedek…", fiyat, ortakKod: "2422", kart, gorevler: ["G1",…] } }` (AI 5-20 sn sürebilir; bekleme göster). Hatada `Error("Gönderen adı…")` fırlatır.
- `siparisDurum(id)` → `{ siparis: { id, durum: "kabul"|"reddedildi"|"bitti", gerekce, kaynak, fiyat, ortakKod, sucOrtagi, kart, kartAcildi, hedefAd, ulasti, toplam, gorevler: [{ id, jestAd, durum, dilim, nokta }] } }`

### El
- `elListesi()` → `{ eller: [{ id, ad, tip, nokta }] }` (giriş için "ben kimim" seçimi)
- `elKayit({ ad, tip, nokta: { ad }, jestler: [...], takvim: "Cmt 14-18", repertuvar: [...] })` → `{ el }`
- `elGetir(id)` → `{ el: { id, ad, tip, nokta, burada, konumDogrulandi, cuzdan, puan, takvim, jestler, repertuvar }, gorevler: [Gorev] }`
  - `Gorev`: `{ id, jest, jestAd, tur, dilim, nokta, metin, yazi, sarki, hedefAd, durum, sinyal, sinyalZaman, uzatildi, aiKarar, ucret, tanima: null | { metin, fotoUrl, filigran }, tanimaKilitli }`
  - `durum`: atandi → (hedef_geliyor) → kanit_inceleniyor → onaylandi | kanit_ret | elle_onay_bekliyor → teslim | istemedi | gelmedi | iade
  - `sinyal` dolu ve yeni ise: **"Hedef geliyor, dikkat!"** bandı + `titret()`.
  - `fotoUrl` göreli: `fotoUrl(g.tanima.fotoUrl)` ile tam adres yap.
- `buradayim(id, {lat,lng} | null, burada=true)` → `{ el: { burada, konumDogrulandi, mesafe } }` (konumu `expo-location` ile al; izin yoksa null gönder)
- `kanitGonder(gorevId, base64)` → `{ gorev }` (AI kontrolü 5-15 sn)
- `gorevDurum(gorevId, durum)` — `hedef_geldi` (doğal tanımada el hedefi gördü) | `yaptim` (alkış/şarkı: fotoğrafsız, tanık onayı) | `teslim` | `istemedi` | `gelmedi` | `elle_onay` (operatör) → `{ gorev }`

### Suç ortağı
- `ortakGetir(kod)` → `{ siparis: { id, hedefAd, durum, gorevler: [{ id, jestAd, nokta, dilim, durum, sinyal, uzatildi }] } }`
- `ortakSinyal(kod, gorevId, sinyal)` — `geliyoruz` | `geldik` | `gecik` (+15 dk, bir kez) | `gelmiyoruz` | `bu_o` → `{ ok, gorev }`

## Ortak UI (`src/ui.js`)
`R` (renkler), `Ekran({baslik, alt, sag})`, `Kart({renk})`, `B` (kalın), `Y({soluk})`, `Btn({title, onPress, tur: ana|yesil|kirmizi|mavi|acik, yukleniyor, disabled})`, `Girdi({etiket, ...TextInput})`, `Cip({title, secili, onPress})`, `Hata({metin})`, `Bant({metin, renk})`, `titret()`, `fotoCek({kamera}) → {uri, base64} | null`.
Veri çekme: `usePoll(() => elGetir(id), 2000, [id])` → `{ veri, hata, yenile }`.

## Teklif akışı (Uber mantığı) — yeni
- Sipariş kabul edilince her görev önce ele **teklif** edilir: `durum: "teklif"`, `teklifKalanSn` (60 sn'den geri sayar).
- El kabul ederse `durum: "atandi"`, reddederse ya da süre dolarsa görev sıradaki uygun ele teklif edilir; kimse kalmazsa `iade`.
- Rotalar: `POST /api/gorev/:id/kabul`, `POST /api/gorev/:id/reddet`. `src/api.js` fonksiyonları: `teklifKabul(gorevId)`, `teklifReddet(gorevId)`.
- Gönderen tarafında `teklif` = "El aranıyor", `atandi` = "El bulundu".

## Yönetim paneli — yeni
- Sahne ekranı uygulamadan çıktı. Ekibin kendi paneli sunucudan servis edilir: `http://<laptop>:3000/panel` (dosyalar `server/panel/`). Veri: `GET /api/sahne`.

## Tesadüfçü doğrulama ve ödeme (AI yönetir, insan onayı yok) — yeni
- `elKayit(...)` ile açılan hesap `dogrulama.durum = "belge_bekliyor"` başlar. Onaylanmamış tesadüfçü haritada görünmez, teklif almaz, "Buradayım" diyemez (403).
- `elGetir(id).el.dogrulama` → `{ durum: "belge_bekliyor"|"inceleniyor"|"onaylandi"|"reddedildi"|"eksik", gerekce, kaynak, kontroller: [{ad, sonuc: "gecti"|"kaldi"|"belirsiz", not}], zaman }`
- `basvuruGonder(elId, { kimlik: base64, sicil: base64, selfie?: base64, riza: true, adSoyad, dogumYili? })` → `POST /api/el/:id/basvuru` → `{ dogrulama }` (AI 10-20 sn). Belgeler diskte AES-256-GCM ile şifreli durur, karar verilince silinir; yalnızca SHA-256 özeti kalır. "reddedildi"/"eksik" ise yeniden yüklenebilir.
- `cekimYap(elId, { iban, tutar })` (kuruş; boşsa tüm cüzdan) → `POST /api/el/:id/cekim` → `{ cekim: { z, tutar, iban (maskeli), onay, gerekce, kaynak: "AI"|"kural" }, cuzdan }`. IBAN TR + mod-97 kontrolü; AI onaylarsa defterde ÇEKİM satırı (sanki para). `elGetir(id).el.cekimler` son 10 talep.
- `sahne()` yeni alanlar: `insanDokunusu` (operatörün manuel onay/teslim sayısı), `basvurular[]`, `cekimler[]`, `kasa.cekilen`. Panelden yapılan teslim isteği `{ durum: "teslim", operator: true }` gönderir.
