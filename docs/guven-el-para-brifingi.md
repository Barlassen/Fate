# Tesadüf A.Ş. (I2): Güven, El Seçimi ve Para Sistemi

> **Not (19:20):** Bu brifing kod görülmeden yazıldı. Gerçek alan ve uç nokta adları için `API.md` ve `server/server.js` geçerlidir; uygulanacak işler `prompts/` altındadır.
### Agent brifingi · 27.11.2026 · sürüm 1

**Bu belge ne:** Müşteri güveni, ellerin bulunması, seçilmesi ve ödenmesi, para girişi ve yapay zekânın parayı nasıl kontrol ettiği için ortak referans. Ürün tasarımı, bu gecenin MVP'si ve sahne cümleleri tek yerde toplandı.

**Bu belge ne değil:** Bir kapsam kararı değil. Mevcut kararlar geçerliliğini koruyor: N27 (kapsam), N31/N37 (Rota kararları), N29/N33/N35 (teknik plan), N43 (kod). Bu belge onlarla çelişirse onlar kazanır ve çelişki Rota'ya bildirilir.

**Önemli:** N43'ü (asıl kod notu) görmedim. Alan ve fonksiyon adları N29'a göre yazıldı. Kodda farklıysa **mevcut adları koruyun**, paralel alan açmayın.

## Etiketler

| Etiket | Anlamı |
|---|---|
| `[MVP]` | Bu gece kodlanır |
| `[MVP-ops]` | Zaman kalırsa kodlanır, Rota onayı gerekir |
| `[TASARIM]` | Sunumda ve soru-cevapta anlatılır, kodlanmaz. Sahnede "çalışıyor" denmez. |
| `[VARSAYIM]` | Doğrulanmadı (rakam, yasal durum, sağlayıcı) |
| `[AÇIK]` | Karar bekliyor |

## Kim neyi okusun

| Agent | Bölümler |
|---|---|
| Rota | §0, §9 (MVP öncelikleri), §11 (açık kararlar) |
| Mimar / kodu yazan kişi | §6, §7, §8, §9, Ek A |
| Kasa | §4, §5, §6, §7 |
| Atlas, Terazi (el yönetimi, puan) | §3, §5 |
| Mira (güvenlik, gizlilik) | §2, §3.5, §6.3 |
| Sahne | §10 |

## 30 saniyelik özet

1. **Yapay zekâ karar verir, defter izin verir.** Model hiçbir zaman tutar belirlemez. Ödemeyi tek bir kod kapısı onaylar.
2. **Müşteri yalnızca gerçekleşen jestin parasını öder.** Para emanette bekler, gelir jest onaylanınca yazılır, yapılmayan jestin payı otomatik iade edilir.
3. **Eller bir görevle işe alınır** (30 saniyelik deneme). Her görev için filtre, skor ve asıl+yedek ataması yapılır. Puanı düşen ele sessizce görev gitmez.
4. **Ellere kanıt onaylanınca ödeme yapılır.** Para zaten emanette olduğu için ödeme garantidir.
5. **Bu gece eklenecek en önemli kodlar:** tek ödeme kapısı, sipariş tavanı, iptal+iade, defter denge kontrolü ve sahnede "Defter dengede ✓" satırı (Ek A).

---

## 0. Tek ilke

> **Yapay zekâ karar verir, defter izin verir.**

- **Yapay zekânın kararları:** siparişin kabulü ya da reddi, senaryo, hangi görevin hangi ele gideceği, kanıtın geçip geçmediği, kimin işe alınacağı.
- **Kodun (defter ve kurallar) kararı:** kime ne kadar ödenebileceği. Yapay zekâ bu kuralları değiştiremez ya da atlayamaz.
- **Sonuç:** Yapay zekâ kasada olmayan parayı harcayamaz, kanıtı olmayan işe ödeme yapamaz ve tutar belirleyemez.

Bu, case kâğıdındaki "$0 to start. The company spends only what it earns." kuralının koddaki karşılığı.

## 1. Sözlük

| Terim | Anlamı |
|---|---|
| Gönderen / müşteri | Tesadüfü satın alan kişi. Kart sahibinin adı gönderen adıdır, anonim sipariş yoktur. |
| Hedef | Tesadüfleri yaşayacak kişi. Bir şeyden haberi yoktur, gün sonunda kart alır. |
| El | Yapay zekânın görev verdiği yabancı (barista, öğrenci, müzisyen) |
| Jest / tesadüf | Bir elin yaptığı tek bir küçük ve olumlu iş |
| Durak | Gönderenin belirttiği sabit ve kamusal nokta + saat aralığı |
| Emanet | Müşteriden alınmış ama henüz gelir yazılmamış para |
| Pay | Bir jestin sipariş tutarındaki payı = paketTutar / jest sayısı (kalan kuruş son jeste) |
| Defter | Her para hareketinin kaydı. Yalnızca ekleme yapılır, düzeltme ters kayıtla yapılır. |

---

## 2. Müşteri güveni: Tesadüf Garantisi

### 2.1 Vaat
> **"Sadece gerçekleşen tesadüfün parasını ödersin."**

### 2.2 Garanti kuralları

| # | Kural | Durum |
|---|---|---|
| G1 | Ödeme peşin alınır ama emanette durur. | `[MVP]` (sanki para) |
| G2 | Şirket geliri yalnızca kanıtı onaylanan jest başına yazılır. | `[MVP]` (N29 onay işlemi) |
| G3 | Yapılamayan jestin payı otomatik olarak müşteriye iade edilir (299 TL'lik pakette yaklaşık 100 TL). | `[MVP]` (Ek A, iptal uç noktası) |
| G4 | Hedef "istemiyorum" derse kalan jestler durur ve payları iade edilir. O ana kadar jesti yapan el tam ücretini alır, şirket o jestteki kendi payını iade eder (Mira T2). | `[TASARIM]` |
| G5 | Anonim sipariş yok. Kart sahibinin adı gönderen adıdır. | `[MVP]` (canlı red) |

### 2.3 Kaliteyi garanti eden mekanizmalar

| Mekanizma | Neden kaliteyi korur | Durum |
|---|---|---|
| Standart jest menüsü (bardak notu, kart, alkış, şarkı) | Elin yaratıcılığına değil talimata uymasına güveniliyor. Basit iş tutarlı kalite demek. | `[MVP]` (3 malzemelik envanter) |
| Her jeste asıl + yedek el | Bir el gelmezse diğeri yapar. Ücreti yalnızca yapan alır. | `[MVP]` |
| İçinde insan olmayan kanıt fotoğrafı | İş gerçekten yapıldı mı, kontrol ediliyor. | `[MVP]` |
| Yapay zekânın ön denetimi | Mesaj ve talimat gönderilmeden önce ton, uzunluk ve güvenlik açısından kontrol ediliyor. | `[MVP]` (P1 red kuralları) |
| Puan sistemi ve sessiz eleme | Kötü eller zamanla sistemden çıkıyor. | `[TASARIM]` |

### 2.4 Müşterinin gördükleri
- Canlı ilerleme ("1/3 tamamlandı") ve kanıt fotoğrafı. `[TASARIM]` (MVP'de bunu /sahne ekranı gösteriyor)
- Yapay zekânın karar günlüğü ("Görevi El-1'e verdim çünkü durakta sabit ve puanı en yüksek"). `[TASARIM]` (MVP'de olay akışı)
- Risksiz deneme: 99 TL'lik "Tek Tesadüf". `[VARSAYIM]` (fiyat)

### 2.5 Elin güveni
> **"Senin paran, sen daha görevi almadan emanette."** Ödeme, kanıt onaylandığı anda yapılır; müşterinin sonradan ödemesine bağlı değildir.

---

## 3. Eller: bulma, seçme, eşleştirme, puan (case'teki 3. soru: "How it hires people")

**Bu gecenin MVP'si:** 5 tohum el ve envanterde sabit asıl/yedek ataması (N29). El toplama, deneme görevi ve puan sistemi kapsam dışı (N27). Bu bölümün geri kalanı `[TASARIM]`. Sahnede "tasarımı hazır" denir, "çalışıyor" denmez.

### 3.1 El türleri

| Tür | Kim | Neden önemli | Nasıl bulunur |
|---|---|---|---|
| Sabit el | Barista, kantinci, çiçekçi, resepsiyonist | Her gün aynı yerde. Hedefin kendini adıyla tanıttığı anlarda (sipariş, rezervasyon) orada. Tanıma sorununu çözüyor. | Mekân ortaklığı: çalışan görev başına para alır, mekâna müşteri gelir |
| Gezen el | Öğrenci, serbest zamanı olan | Esnek, kalabalık ve yedek el olarak işe yarar | QR, yapay zekânın yazdığı DM'ler, arkadaşını getirme |
| Yetenekli el | Sokak müzisyeni, çizer | Pahalı ve "wow" görevler | Yapay zekâ bulur, doğrudan teklif yapar |

### 3.2 Kanallar
1. Mekân ortaklığı (sabit eller için)
2. Kafe ve kampüs QR'ları: "30 saniyede para kazan"
3. Yapay zekânın yazdığı DM'ler
4. Arkadaşını getirme
5. **Hedeften ele döngü:** Gün sonu kartında ikinci bir buton: *"Bugün sana 3 yabancı iyilik yaptı. Sen de birinin tesadüfü ol."* Tesadüf alan herkes potansiyel bir gönderen **ve** potansiyel bir el oluyor.

### 3.3 Talebe göre işe alım (yoğunluk riskinin cevabı)
Yapay zekâ her yerde el toplamaya çalışmaz. Satılan ya da sık istenen duraklarda toplar.

**Kapsam kuralı (belgede mevcut):** Bir durakta o saat için en az 2 kayıtlı el yoksa o tesadüf satılmaz. Durak-saat başına satış tavanı = kayıtlı el ÷ 2 (Mira).

**Önerilen alternatif `[AÇIK]`:** Satmamak yerine *"Bu durak için 48 saat içinde el arıyorum"* denir. Para emanette bekler, yapay zekâ o durağa hedefli ilan açar (QR, DM, mekân teklifi). El bulunursa sipariş kesinleşir, bulunmazsa tam iade yapılır. Böylece her sipariş ağın büyüyeceği noktayı gösterir. Karar Terazi ve Rota'da.

### 3.4 Huni ve deneme görevi
```
QR / DM / mekân teklifi
  → Kayıt: ad, telefon (doğrulamalı), müsait durak ve saatler, 18+ onayı
  → 30 sn deneme görevi: kâğıda "TESADÜF + kendine özel 3 haneli kod" yaz, fotoğrafla
  → Yapay zekâ değerlendirmesi (4 ölçüt, aşağıda)
  → Geçerse havuza (puan 3); kalırsa bir kez daha dener, ikinci kalışta alınmaz
  → İlk gerçek görev: basit, ucuz, hep yedekli
```

**Deneme görevinin 4 ölçütü:** süre, metnin birebir doğruluğu, kadrajda insan olmaması, talimata fazladan bir şey eklenmemesi.

**Neden böyle:** İşe alım görüşmesi bir görev. Bu işte en önemli beceri talimata harfiyen uymak ve fazladan bir şey eklememek. Deneme görevi tam olarak bunu ölçüyor.

### 3.5 Güvenlik ve gizlilik (ellerle ilgili)
- **El yalnızca şunları görür:** hedefin ilk adı, durak, ±20 dakikalık aralık, tek bir **yer** ipucu (masa, koltuk). **Dış görünüş tarifi verilmez.** Gönderen, soyad, telefon ve diğer duraklar ele kapalıdır. (Ek B'de `hedefTarif` ile ilgili çelişkiye bakın.)
- Telefon doğrulaması zorunlu. 5 puan ve üstü (yüz yüze, emek isteyen görevler) için kimlik doğrulaması. `[VARSAYIM]` (eşik)
- Hedef "istemedim" dediyse o el o hedefe bir daha atanmaz.
- İlk görevler hep ucuz ve yedekli. Güven puanla kazanılır.

### 3.6 Eşleştirme algoritması (her görev için yapay zekânın verdiği karar)

**Adım 1, filtre.** Aşağıdakilerden biri geçerliyse el seçilemez:
- O durak ve saat aralığında müsait değil
- Puanı 2'nin altında
- Görev türü için yetkisi yok (emek isteyen görev için puan 5 ve üstü gerekir)
- Aynı hedefe daha önce gitmiş
- Günlük görev tavanı dolmuş (3)

**Adım 2, sıralama:**
```
skor = 3 × (sabit nokta mı ? 1 : 0)
     + puan
     + kabul oranı        (0–1)
     + yanıt hızı puanı   (0–1)
     − bugünkü görev sayısı × 0,5   (iş dengeli dağılsın)
```
Ağırlıklar `[VARSAYIM]`, ölçülmedi.

**Adım 3, atama:** En yüksek skor asıl, ikinci yüksek skor yedek. Asıl el zamanında "Buradayım" demezse görev yedeğe geçer. Kimse kabul etmezse jest sonraki durağa kayar ya da iade edilir (G3).

**Karar günlüğü:** Her atama tek satırlık bir gerekçeyle kaydedilir. Örnek: *"El-1 seçildi: durakta sabit, puan 4, bugün 0 görev. Yedek El-4."*

### 3.7 Puan ve kariyer basamakları

| Basamak | Puan | Görevler | Ücret `[VARSAYIM]` |
|---|---|---|---|
| Yeni el | 3 (başlangıç) | Basit jestler | 50 TL |
| Güvenilir el | 5+ | Emek isteyen (çizim, şarkı), kimlik doğrulamalı | 60–100 TL |
| Usta el | 8+ | "Tam gün" senaryolarında baş rol, yedek koordinatörlüğü | Görev başına + prim |
| Elenmiş | < 2 | Görev gelmez (sessiz eleme) | — |

**Puan kuralları:** Onaylanan görev +1. Kaçırılan görev ya da iki kez reddedilen kanıt −1. Müşteri puanı ve kanıt kalitesi sıralamayı etkiler.

### 3.8 Yapay zekânın bu alandaki kararları (sahnede sayılabilir)
1. Nereye el ilanı açılacağı (talep haritasına göre)
2. İlan ve DM metinleri, hangi kanalın kullanılacağı
3. Deneme görevinden geçenler ve kalanlar
4. Her görevin asıl ve yedek eli
5. Puan güncelleme ve sessiz eleme
6. Ödeme zamanı (kanıt onaylandığında). **Tutar değil, zaman.** Tutar kuraldan gelir.

---

## 4. Para girişi (case'teki 4. soru: "How it gets paid")

### 4.1 Gelir kalemleri `[VARSAYIM]` (fiyatlar ve tekrar sıklığı test edilmedi)

| Kalem | Fiyat | Tekrar varsayımı |
|---|---|---|
| Tek Tesadüf | 99 TL | Deneme ve kampanya |
| 3'lü paket | 299 TL | Bireysel müşteri, yılda ~2 sipariş |
| Tam gün (8 tesadüf) | 999 TL | Özel günler |
| "Şanslı Yıl" aboneliği | 149 TL/ay | 12 ay |
| Marka paketi | Çalışan başı 199 TL/ay (en az 10 kişi) | Her ay. Tekrar eden gelirin asıl kaynağı (Mira: 10 kişilik bir marka ≈ 61 bireysel müşteri). |
| İleride: mekân ortaklığı | Durak olma ücreti ya da müşteri getirme komisyonu | — |

### 4.2 Para akışı
```
Müşteri kartla öder (ör. 299 TL)
  → Ödeme sağlayıcısı parayı emanette tutar
  → Yapay zekâ senaryoyu yazar, görevleri dağıtır
  → Her onaylanan jestte o jestin payı bölünür:
       el_odeme  → elin bakiyesi (50 TL)
       komisyon  → ödeme sağlayıcısı (%3)
       gelir     → şirket
  → Yapılamayan jest → o jestin payı müşteriye iade
  → Emanette hiçbir zaman eksi bakiye olmaz → sermaye gerekmez
```

### 4.3 Birim ekonomi (kuruş, vergi öncesi, komisyon %3 `[VARSAYIM]`)

**299 TL'lik paket (29.900 kuruş, 3 jest):**

| Jest | Pay | El | Komisyon (payın %3'ü, yuvarlanmış) | Şirket |
|---|---|---|---|---|
| 1 | 9.966 | 5.000 | 299 | 4.667 |
| 2 | 9.966 | 5.000 | 299 | 4.667 |
| 3 | 9.968 | 5.000 | 299 | 4.669 |
| **Toplam** | **29.900** | **15.000** | **897** | **14.003** (%46,8) |

**99 TL'lik Tek Tesadüf (9.900 kuruş):** el 5.000 + komisyon 297 + şirket 4.603 (%46,5).

KDV (%20) ve gelir vergisi hesaba katılmadı, oranlar teyit edilmedi. Sahnede **"vergi öncesi, varsayım"** denir.

### 4.4 Gerçek dünya altyapısı `[VARSAYIM]` (hiçbiri doğrulanmadı)
- **Şirket parayı kendi hesabında tutmamalı.** Başkasının parasını emanette tutmak birçok ülkede ödeme kuruluşu lisansı gerektirebilir. Bu yüzden emanet ve bölme işi **pazar yeri modelini destekleyen bir ödeme sağlayıcısına** bırakılır.
- **Aday sağlayıcılar:** Şirket bir Delaware LLC olduğu için Stripe Connect. Türkiye'deki müşteriler ve eller için iyzico'nun pazar yeri çözümü gibi yerel bir seçenek. İkisinin de Türkiye kapsamı ve bireylere ödeme koşulları **doğrulanmadı**.
- **Bu gece:** "sanki para". Yalnızca ekrandaki defter var, gerçek ödeme yok.

---

## 5. Ellere ödeme

### 5.1 Temel kurallar
- **Ne zaman:** Kanıt onaylandığı anda. `[MVP]`
- **Nereye:** Elin uygulama içi bakiyesine (`el.cuzdan`). `[MVP]`
- **Çekim:** Haftalık ya da belli bir eşiği geçince IBAN'a. `[TASARIM]`
- **Harcama:** Bakiye tesadüf almak için de kullanılabilir (el müşteri olur). `[TASARIM]`
- **Tutar:** Yalnızca config'teki görev türü ücretinden gelir. Modelin çıktısında tutar alanı yoktur. `[MVP]`

### 5.2 Ücretler `[VARSAYIM]`
| Görev türü | Ücret |
|---|---|
| Basit jest (bardak, kart, alkış) | 50 TL (`elUcret: 5000`) |
| Emek isteyen jest (çizim, şarkı) | 60–100 TL |

### 5.3 Özel durumlar

| Durum | Ele ödeme | Müşteriye | Puan | Durum etiketi |
|---|---|---|---|---|
| Asıl el gelmedi, yedek yaptı | Yalnızca yedeğe | — | Asıl −1 | `[MVP]` (ödeme), puan `[TASARIM]` |
| Kanıt reddedildi | Yok, el yeniden dener | — | — | `[MVP]` |
| Kanıt iki kez reddedildi | Yok, görev yedeğe | — | −1 | `[TASARIM]` |
| Jest hiç yapılamadı | Yok | O jestin payı iade | Kaçıran −1 | `[MVP]` (iade), puan `[TASARIM]` |
| Hedef "istemedim" dedi | El tam ücret alır | Şirket o jestteki kendi payını + kalan jestlerin paylarını iade eder | Etkilenmez | `[TASARIM]` |
| Fotoğraf daha önce kullanılmış | Yok | — | İşaretlenir | `[MVP-ops]` |

### 5.4 Açık konu `[AÇIK]`
Bireylere yapılan küçük görev ödemelerinin **vergi ve sigorta statüsü çözülmedi**. Sahnede sorulursa dürüstçe "çözülmedi" denir.

---

## 6. Para kontrolü: yapay zekâ parayı nasıl yönetir, neden kötüye kullanamaz

### 6.1 Değişmezler (koddaki sabit kurallar)

| # | Değişmez | Durum |
|---|---|---|
| D1 | **Tek ödeme kapısı.** Deftere `el_odeme`, `komisyon`, `gelir` ya da `iade` yazan her yol `odemeIzni()` fonksiyonundan geçer. | `[MVP]` |
| D2 | **Model tutar belirleyemez.** Tüm tutarlar config'ten gelir. Model çıktısında tutar alanı varsa yok sayılır. | `[MVP]` |
| D3 | **Kanıt olmadan ödeme yok.** `el_odeme` yalnızca bir tesadüf `onaylandi` durumuna geçerken yazılabilir. Onay kaynağı (model, elle, tanık) kaydedilir. | `[MVP]` (N29) |
| D4 | **Tek seferlik.** Aynı tesadüf için ikinci `el_odeme` ya da ikinci `iade` yazılamaz. | `[MVP]` (N29) |
| D5 | **Sipariş tavanı.** Bir siparişten çıkanların toplamı (el + komisyon + gelir + iade) o siparişin tutarını aşamaz. | `[MVP]` (Ek A) |
| D6 | **Günlük el tavanı.** Bir el günde en fazla 3 ödeme alabilir. | `[MVP-ops]` (Ek A) |
| D7 | **Defter yalnızca eklemeyle büyür.** Silme yok, düzeltme ters kayıtla yapılır. | `[MVP]` |
| D8 | **Denge bozulursa ödemeler durur.** §6.2'deki denetimlerden biri bozulursa `odemeIzni()` her şeyi reddeder ve olay yazılır. | `[MVP]` (Ek A) |

### 6.2 Defter denge kontrolü (`dengeKontrol()`)
Not: "Dört sayacın toplamı = giren" kontrolü tek başına yetmez, çünkü emanet zaten farktan hesaplanıyor (her zaman tutar). Gerçek denetimler şunlar:
1. Her sipariş için: çıkanlar ≤ giren. Tüm tesadüfleri kapanmış (`onaylandi` ya da `iptal`) siparişte: çıkanlar = giren.
2. Her `onaylandi` tesadüfte tam bir `el_odeme`, bir `komisyon` ve bir `gelir` satırı var ve toplamları o tesadüfün payına eşit.
3. Her `iptal` tesadüfte tam bir `iade` satırı var ve tutarı o tesadüfün payına eşit.
4. Tüm ellerin cüzdan toplamı = tüm `el_odeme` satırlarının toplamı.
5. Emanet ≥ 0.

### 6.3 Dolandırıcılık denetimleri

| Denetim | Ne yakalar | Durum |
|---|---|---|
| Fotoğraf parmak izi (sha256) | Aynı kanıt fotoğrafının tekrar kullanılması | `[MVP-ops]` |
| Elin kendi konumu (elin izniyle, "Buradayım" anında) | Durağa gitmeden "buradayım" demek. **Hedefin değil, elin konumu**, "takip yok" kuralı bozulmuyor. | `[TASARIM]` |
| Şüpheli örüntüler | Aynı müşteri ile aynı elin sürekli eşleşmesi, hep aynı saniyede gelen kanıtlar. O elin ödemesi beklemeye alınır. | `[TASARIM]` |
| Gece mutabakatı | Defter ile ödeme sağlayıcısının kayıtları karşılaştırılır. Fark varsa yeni ödemeler durur. | `[TASARIM]` |

### 6.4 Tek ödeme kapısının mantığı (sözde kod)
```
odemeIzni(tesadif, tur):
  siparis = tesadif.siparis
  if denge bozuk:                         return RED("defter dengesiz, ödemeler durduruldu")
  if siparis.durum == 'reddedildi':       return RED("sipariş reddedilmiş")
  if tur in (el_odeme, komisyon, gelir):
     if tesadif.durum not in (kabul, kanit_inceleniyor): return RED("onaylanacak durumda değil")
     if bu tesadüfe ait el_odeme zaten var:              return RED("zaten ödendi")
     if elin bugünkü ödeme sayısı >= gunlukElTavan:      return RED("günlük el tavanı")
  if tur == iade:
     if tesadif.durum == 'onaylandi' or bu tesadüfe ait iade zaten var: return RED("iade edilemez")
  if siparişten çıkanlar + bu işlemin tutarı > siparis.tutar:          return RED("sipariş tavanı aşılıyor")
  return IZIN
```
Reddedilen işlemde deftere **hiçbir satır yazılmaz**, durum değişmez ve olay akışına kırmızı satır düşer: `Ödeme reddedildi: <gerekçe>`.

---

## 7. Bu gece: veri modeli ve hesap (N29 ile uyumlu)

### 7.1 N29 modeline eklenenler
- `tesadif.durum` listesine **`iptal`** eklenir (yapılamayan jest).
- `tesadif.fotoOzet` (sha256), isteğe bağlı.
- `config.gunlukElTavan: 3`.
- `GET /api/durum` içindeki `kasa`: `{ emanet, eller, komisyon, sirket, iade, denge: { tamam, hatalar } }`.
- `defter.tur` listesinde `iade` zaten var (N29). Onu yazan uç nokta yoktu, Ek A'da ekleniyor.

### 7.2 Alan adı çakışması `[AÇIK]`
N29'da `onayKaynak: model | elle | tanik`, N33 ve N35'te `onay_turu: ai | yedek | elle | tanik` geçiyor. **Kodda hangisi varsa o kullanılır.** İkinci alan açılmaz (N35 notu). `yedek` değeri yalnızca N33/N35 sürümünde var.

### 7.3 Kasa formülleri
```
giren    = Σ siparis_odeme
eller    = Σ el_odeme
komisyon = Σ komisyon
sirket   = Σ gelir
iade     = Σ iade
emanet   = giren − eller − komisyon − sirket − iade      (≥ 0 olmak zorunda)
```

### 7.4 Örnek senaryo (kabul testlerinde beklenen değerler)

| Senaryo | Emanet | Eller | Komisyon | Şirket | İade | Denge |
|---|---|---|---|---|---|---|
| Sipariş kabul, hiçbir jest onaylanmadı | 29.900 | 0 | 0 | 0 | 0 | ✓ |
| Üç jest de onaylandı | 0 | 15.000 | 897 | 14.003 | 0 | ✓ |
| Jest 1 iptal, 2 ve 3 onaylandı | 0 | 10.000 | 598 | 9.336 | 9.966 | ✓ |
| Anonim sipariş reddedildi | 0 | 0 | 0 | 0 | 0 | ✓ (0 TL'lik red satırı) |

---

## 8. Kabul testleri (kodu yazan kişi curl ile çalıştırıp çıktıyı gösterir)

1. **Normal akış:** sipariş → aktif → başlat → üç jest kabul + elle onay. Kasa: eller 15.000, komisyon 897, şirket 14.003, emanet 0, denge ✓.
2. **Çift onay:** Aynı tesadüfe ikinci kez elle onay. Defter satır sayısı değişmez.
3. **İptal + iade:** Yeni sipariş, jest 1 iptal edilir → 9.966 iade. Kalan ikisi onaylanınca sipariş `tamam`, denge ✓ (§7.4'teki 3. satır).
4. **İptal sonrası onay:** İptal edilmiş tesadüfe onay denenir → reddedilir, defter değişmez.
5. **Fotoğraf tekrarı** `[MVP-ops]`: Aynı fotoğraf iki farklı tesadüfe yüklenir → ikincisi model çağrısı yapılmadan reddedilir.
6. **Tavan denemesi** `[MVP-ops]`: `/api/demo/tavan-dene` → "sipariş tavanı aşılıyor", defter değişmez.
7. **Anonim sipariş:** 0 TL'lik red satırı, denge ✓.
8. **Günlük tavan** `[MVP-ops]`: Aynı ele 4. ödeme denenir → "günlük el tavanı". **Dikkat:** sayaç yalnızca mevcut defterde sayar, Sıfırla sayacı da sıfırlar. Sahne öncesi Sıfırla zorunlu (N34 kontrol listesinde zaten var). Sıfırlanmadan yapılan provalar gerçek demoda El-1'in ödemesini engelleyebilir.

---

## 9. MVP öncelik sırası (öneri, Rota onayı gerekir)

| Öncelik | İş | Neden | Dosya |
|---|---|---|---|
| P-1 | Tek ödeme kapısı + sipariş tavanı + tek seferlik (D1–D5) | "Yapay zekâ parayı kötüye kullanamaz" iddiasının koddaki kanıtı | server / store |
| P-1 | İptal + iade uç noktası ve /op butonu | N32'deki "yedek de gelmedi → iade" aksilik cümlesi şu an kodda karşılıksız | server / store, op.html |
| P-1 | Model çıktısında tutar yok (D2) | Tek satırlık prompt eki | ai/senaryo.js |
| P-2 | `dengeKontrol()` + /sahne'de "Defter dengede ✓" satırı | Sahnede para güvenini 2 saniyede gösterir | server, sahne.html |
| P-3 | Fotoğraf parmak izi | Dolandırıcılığa karşı tek gerçek denetim | server |
| P-3 | `/api/demo/tavan-dene` + /op butonu | Soru-cevapta kuralı canlı göstermek için | server, op.html |
| P-3 | Günlük el tavanı | Sahne değeri düşük, prova riski var (§8.8) | server |

**Kesme kuralı:** 20:40 kod dondurmasında P-2 ve P-3'ten bitmeyen kesilir. P-1'deki iade uç noktası bitmezse N32'deki iade aksilik cümlesi **söylenmez**.

---

## 10. Sahne ve jüri (Sahne agent'ı için)

### 10.1 Söylenebilecek cümleler (yalnızca ekranda karşılığı varsa)
- **Kasa anında** ("Defter dengede ✓" satırı ekrandaysa):
  > "Kasaya bakın: 299 lira girdi, 150'si ellere, kalan şirkette. Altındaki satır: defter dengede. Yapay zekâ parayı harcayabilir, ama yalnızca kanıtı gelmiş bir iş için ve yalnızca kasada olan parayla. Kural koddadır, yapay zekâ değiştiremez."
- **Kısa sürüm** (süre yetmezse):
  > "Yapay zekâ karar verir, defter izin verir."
- **İade** (iptal uç noktası çalışıyorsa, N32 aksilik cümlesi): "İki el de yok. Bu jest iptal edildi, müşteriye 100 lira iade yazıldı; kasaya bakın."
- **Tavan denemesi** (yalnızca soru-cevapta, uç nokta çalışıyorsa): "Operatörümüz şimdi bilerek fazladan bir ödeme deniyor." → kırmızı satır. "(Operatör denemesi)" etiketi ekranda görünür.

### 10.2 Söylenmeyecekler
- "Gerçek para / gerçek ödeme aldık"
- "Lisanslıyız", "Stripe / iyzico ile entegreyiz"
- "Ellerin vergi durumu çözüldü"
- "Dolandırıcılığı önlüyoruz" (bu gece en fazla fotoğraf tekrarı denetimi var)
- "Puan sistemi / el toplama / deneme görevi çalışıyor" (hepsi `[TASARIM]`)
- Operatörün ya da tanığın onayladığı bir şey için "AI onayladı"
- Fiyatları ve tekrar sıklığını kesin veri gibi söylemek

### 10.3 Jüri soruları: kısa cevaplar
| Soru | Cevap |
|---|---|
| "Müşteri size neden güvensin?" | "Sadece gerçekleşen tesadüfün parasını ödersin. Para emanette bekler, yapılmayan her jest otomatik iade edilir." |
| "İnsanları nasıl işe alıyorsunuz?" | "CV yok; işe alım görüşmesi 30 saniyelik bir görev. Her iş için yapay zekâ durak, puan ve müsaitliğe göre bir asıl ve bir yedek el seçer. Puanı düşene görev gitmez. Bu gece 5 el önceden kayıtlı; toplama akışı tasarımda." |
| "Para nasıl giriyor?" | "Müşteri peşin öder, para emanette durur, her jest onaylanınca bölünür. Sermaye gerekmez. Asıl tekrar gelir markalardan; rakamlar varsayım." |
| "Yapay zekâya para verirseniz ne olur?" | "Yapay zekâ karar verir, defter izin verir. Model tutar yazamaz; ödeme yalnızca onaylı jest için ve siparişin emanetteki tutarı kadar yapılabilir." |
| "Lisans ve vergi?" | "Çözülmedi. Plan: emaneti biz değil, pazar yeri modeli olan bir ödeme sağlayıcısı tutar. Ellerin vergi statüsü açık bir soru." |

---

## 11. Açık kararlar ve varsayımlar

### Açık kararlar
| # | Konu | Kim karar verir |
|---|---|---|
| A1 | Kapsam kuralı: "el yoksa satılmaz" mı, yoksa "48 saat ara, emanette tut" mu (§3.3) | Terazi, Rota |
| A2 | Ek A'nın P-1/P-2/P-3 kısımlarından hangisinin bu geceye gireceği (§9) | Rota |
| A3 | `onayKaynak` ile `onay_turu` arasındaki alan adı çakışması. N43'teki gerçek adlar. | Mimar |
| A4 | Ödeme sağlayıcısı seçimi | Kasa (doğrulama gerekiyor) |
| A5 | Ellerin vergi ve sigorta statüsü | Açık |
| A6 | Emek isteyen jest ücretleri, kimlik doğrulama eşiği | Terazi |
| A7 | `hedefTarif` alanının "yer ipucu"na çevrilmesi (Ek B) | Rota, Mira |

### Varsayımlar (hiçbiri doğrulanmadı)
Fiyatlar · %3 komisyon · %20 KDV · tekrar sıklıkları · mekânların ortaklığı kabul etmesi · deneme görevi geçme oranı · eşleştirme ağırlıkları · sağlayıcıların Türkiye kapsamı.

---

## Ek A: Claude Code yamaları (kopyala-yapıştır)

Hiçbiri çalıştırılıp denenmedi. P0 (N43) çalışıyorsa ayrı prompt olarak yapıştırın. Kodda farklı alan adları varsa **mevcut adları koruyun**.

### Ek-PARA (sunucu + /op paneli)
```
EK-PARA: para kuralları. Bu depoda sunucu çalışıyor. Mevcut alan ve fonksiyon adlarını KORU; aşağıdaki adlar örnektir, kodda karşılığı varsa onu kullan, paralel alan açma. Yalnızca sunucu dosyalarına (server.js, store.js) ve public/op.html'e dokun; siparis.html, el.html, sahne.html'e dokunma.

İlke: model kararı verir, kod izin verir. Modelin hiçbir çıktısı tutar belirleyemez; tüm tutarlar config'ten gelir.

1) Tek ödeme kapısı. Deftere el_odeme, komisyon, gelir ya da iade yazan her yol tek bir fonksiyondan geçsin: odemeIzni(tesadif, tur, tutar) -> { izin: bool, gerekce }. Mevcut onay işlemi ve yeni iptal işlemi bu fonksiyonu çağırsın. İzin şartları:
   a) Defter denge kontrolü (madde 3) tamam olmalı.
   b) Tesadüfün siparişi 'reddedildi' olmamalı.
   c) el_odeme / komisyon / gelir için: tesadüf durumu 'kabul' ya da 'kanit_inceleniyor' olmalı ve bu tesadüf için daha önce el_odeme satırı olmamalı.
   d) iade için: tesadüf 'onaylandi' olmamalı ve daha önce iadesi olmamalı.
   e) Sipariş tavanı: bu siparişten bugüne kadar çıkan (el_odeme + komisyon + gelir + iade) + bu işlemin tutarı <= siparişin tutarı.
   f) Günlük el tavanı (yalnızca el_odeme için): bu elin mevcut defterdeki el_odeme sayısı < config.gunlukElTavan.
   İzin yoksa deftere HİÇBİR satır yazılmaz, durum değişmez, olay akışına "Ödeme reddedildi: <gerekce>" satırı yazılır. Onay işlemindeki üç satır (el_odeme, komisyon, gelir) ya hep birlikte yazılır ya hiç yazılmaz.

2) İptal ve iade. POST /api/tesadif/:id/iptal: tesadüf onaylanmamışsa durumunu 'iptal' yap ('iptal'i durum listesine ekle), o tesadüfün payı kadar 'iade' satırı yaz (pay hesabı onaydakiyle aynı: paketTutar/3, kalan kuruş son tesadüfe), olay yaz: "Jest yapılamadı, <TL> TL müşteriye iade edildi." Siparişin tüm tesadüfleri 'onaylandi' ya da 'iptal' ise sipariş 'tamam'. Zamanlayıcı 'iptal' tesadüfü bir daha ele göndermesin. public/op.html'de her açık tesadüfe confirm() soran "İptal + iade" düğmesi ekle.

3) Defter denge kontrolü. dengeKontrol() -> { tamam: bool, hatalar: [string] }. Denetimler:
   - Her sipariş için çıkanlar (el_odeme + komisyon + gelir + iade) <= giren (siparis_odeme). Tüm tesadüfleri 'onaylandi' ya da 'iptal' olan siparişte çıkanlar == giren.
   - Her 'onaylandi' tesadüfte tam bir el_odeme, bir komisyon, bir gelir satırı var ve toplamları o tesadüfün payına eşit.
   - Her 'iptal' tesadüfte tam bir iade satırı var ve tutarı o tesadüfün payına eşit.
   - Tüm ellerin cüzdan toplamı == tüm el_odeme satırlarının toplamı.
   - emanet >= 0.
   GET /api/durum yanıtındaki kasa nesnesine iade toplamını ve denge: { tamam, hatalar } alanını ekle. emanet = giren - eller - komisyon - sirket - iade. Kontrol her para işleminden sonra çalışsın; tamam değilse olay yaz ve sonraki tüm ödemeler madde 1a gereği reddedilsin.

4) Kanıt fotoğrafı tekrarı. Yüklenen her fotoğrafın sha256 özetini tesadüfe kaydet. Aynı özet daha önce herhangi bir tesadüfte kullanıldıysa model çağrısı yapmadan kanıtı reddet; gerekçe "Bu fotoğraf daha önce kullanıldı." Durum 'kabul'a döner, el yeniden çeker.

5) Gösterim için tavan denemesi. POST /api/demo/tavan-dene { siparisId }: o siparişin ilk tesadüfü için 5000 kuruşluk ek bir el_odeme'yi odemeIzni'den geçirmeyi dener. Beklenen sonuç red; deftere satır yazılmaz, olay: "Ödeme reddedildi: <gerekce> (operatör denemesi)". public/op.html'de confirm() soran "Tavanı dene" düğmesi.

config'e ekle: gunlukElTavan: 3. Sıfırla bu sayaçları da sıfırlar (defter boşaldığı için kendiliğinden).

Doğrulama (curl ile, her adımın çıktısını göster):
 a) Normal akış: sipariş, aktif, başlat, üç tesadüfü kabul + elle onay. Kasa: eller 15000, komisyon 897, sirket 14003, emanet 0, iade 0, denge tamam.
 b) Aynı tesadüfe ikinci elle onay: defter satır sayısı değişmez.
 c) Sıfırla, yeni sipariş, ilk tesadüfü iptal et: iade 9966. Kalan ikisi onaylanınca sipariş tamam; kasa: eller 10000, komisyon 598, sirket 9336, iade 9966, emanet 0, denge tamam.
 d) İptal edilmiş tesadüfe elle onay: reddedilir, defter değişmez.
 e) Aynı fotoğrafı iki farklı tesadüfe yükle: ikincisi reddedilir.
 f) tavan-dene: reddedilir, defter satır sayısı değişmez.
 g) Anonim sipariş: 0 tutarlı red satırı, denge tamam.
```

### Ek-P1-PARA (ai/senaryo.js, tek satır)
```
Modelin döndürdüğü JSON'da tutar, ücret ya da fiyat alanı olmaz; prompt'ta bunu açıkça yaz ve yanıtta böyle bir alan gelirse yok say. Tutarlar yalnızca config'ten gelir.
```

### Ek-P3-PARA (yalnızca public/sahne.html)
```
Ek (para). Yalnızca public/sahne.html'e dokun.
- Dört sayacın altına tek satır: kasa.denge.tamam ise "Defter dengede ✓", değilse kırmızı "Defter dengesiz ✗ · ödemeler durdu". Punto en az 28px.
- kasa.iade > 0 ise sayaçların yanında beşinci, daha küçük bir sayaç: "Müşteriye iade".
- Tesadüf kartında durum 'iptal' ise: "yapılamadı · <TL> TL iade".
- Olay akışında "Ödeme reddedildi" ile başlayan satırlar kırmızı olsun.
- Kasa başlığının yanında küçük "sanki para" etiketi her zaman görünsün. Hiçbir yerde "gerçek ödeme" yazmasın.
```

---

## Ek B: Bağlantılı öneriler (bu belgenin konusu dışında, kısaca)

**B1. `hedefTarif` → "yer ipucu"** `[AÇIK]` (Rota, Mira)
"Anahtar sorular" bölümü "dış görünüş tarifi verilmez" diyor, ama N29'daki `hedefTarif` örneği "3. sıra, yeşil kazak". Jüri bu çelişkiyi yakalayabilir.
- **Öneri:** Alan adı aynı kalsın, form etiketi "Yer ipucu (masa, koltuk, durak; görünüş yazılmaz)" olsun. Sahne örneği: "Salon, 3. sıra, 5. koltuk".
- P1'deki red listesine eklenebilir: *"Kıyafet ya da fiziksel tarif içeren siparişi reddet, yer ipucu iste."* Sahnede ikinci bir akıllı red anı olabilir.

**B2. Uzak mesafe siparişlerinde "kimlik çapası"** `[TASARIM]`
El kimseyi aramaz. Tanıma şu dört yoldan biriyle olur: (1) hedefin adına rezervasyon ya da önceden ödenmiş sipariş, (2) hedefin rutini (adıyla sipariş verdiği kafe), (3) ticari bir bırakma noktası (resepsiyon), (4) gönderenin görüntülü arama sırasında "Şimdi: X kafe, 4 numaralı masa" demesi. Bunlardan biri yoksa yapay zekâ siparişi almaz.
Jüri cümlesi: *"Çiçek göndermek için adres yeter. Tesadüf göndermek için onu tanımak gerekir."*
