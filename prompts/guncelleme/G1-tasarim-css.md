# G1: Ortak tasarım dosyası (public/tasarim.css)

> **Dokunduğu dosyalar:** yalnızca yeni `public/tasarim.css` (doğrulama için geçici bir sayfa açıp sonra siler)
> **Ne zaman:** Hemen. G3, G4 ve G5 bu dosyaya bağlı.
> **Denenmedi.**

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
Bu depoda "Tesadüf A.Ş." hackathon demosu çalışıyor (Node.js + Express, public/ altında düz HTML + vanilla JS). Kod zaten yazıldı. Senden tek bir yeni dosya istiyorum: public/tasarim.css. Üç ekran (sahne, el, sipariş) bir sonraki adımda bu dosyayı kullanarak yeniden stillenecek. Mevcut hiçbir dosyayı DEĞİŞTİRME.

Başlamadan önce: public/ altındaki HTML dosyalarına bak; ortak class adları ya da mevcut CSS değişkenleri varsa çakışmasın diye not al. Çakışma varsa yeni class'larının önüne "t-" öneki koy.

## Görsel dil
Hackathon organizatörünün case kâğıdının dili: kırık beyaz kâğıt zemin, simsiyah mürekkep, çok kalın sıkı grotesk başlıklar (noktalar kırmızı), küçük BÜYÜK HARF monospace etiketler, ince siyah çerçeveli hafif yuvarlak kutular, siyah zemin üzerine monospace yazılı hap etiketler, tam genişlikte sarı bant. Jüri bu dili tanıyor.

## İçerik

1) Yazı tipleri: dosyanın başında tek @import ile Google Fonts'tan "Archivo" (400, 500, 600, 900) ve "JetBrains Mono" (500, 700). Yedek yığınlar:
   --yazi: "Archivo", "Helvetica Neue", Arial, sans-serif;
   --yazi-kalin: "Archivo", "Arial Black", "Helvetica Neue", Arial, sans-serif;
   --mono: "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace;
   Ağ yokken de sayfalar düzgün görünmeli.

2) Değişkenler (:root). Başka renk EKLEME:
   --kagit: #F3EFE6;       açık zemin
   --murekkep: #111111;    metin, çizgi, koyu zemin
   --koyu-yuzey: #1C1C1C;  koyu temada kart zemini
   --sari: #FFC400;        vurgu, kasa bandı, birincil düğme (koyu temada)
   --kirmizi: #D0103A;     başlık noktaları, red, hata
   --yesil: #1F8A4C;       yalnızca "onaylandı" durumu
   --gri: #6B6660;         açık temada ikincil metin
   --gri-koyu: #A39E96;    koyu temada ikincil metin
   --cizgi: 2px solid var(--murekkep);
   --kose: 14px;
   --bosluk-1..7: 4, 8, 16, 24, 32, 48, 64px

3) Temel: box-sizing border-box, margin sıfırlama, body'de --yazi, 18px, line-height 1.4, -webkit-font-smoothing antialiased. img max-width 100%. button ve input font: inherit.

4) Temalar (body class'ı):
   .t-acik  → zemin --kagit, metin --murekkep  (Gönder modu: sipariş ekranı)
   .t-koyu  → zemin --murekkep, metin --kagit, ikincil metin --gri-koyu  (Kazan modu: el ekranı; sahne ekranı)

5) Bileşenler:
   .t-baslik      Archivo 900, letter-spacing -0.04em, line-height 0.92
   .t-nokta       color --kirmizi (başlık sonundaki nokta için <span>)
   .t-etiket      --mono 500, 13px, BÜYÜK HARF metin, letter-spacing 0.08em
   .t-hap         inline-flex, --mono 500 13px, padding 6px 12px, border-radius 999px, zemin --murekkep, metin --kagit (koyu temada tersi)
   .t-kutu        zemin temaya göre (açıkta --kagit, koyuda --koyu-yuzey), border --cizgi (koyuda 2px solid #3A3A3A), border-radius --kose, padding --bosluk-5
   .t-kutu--kagit koyu temada bile --kagit zemin + --murekkep metin (sahnede tesadüf kartları için)
   .t-dugme       blok, tam genişlik, min-height 64px, Archivo 900 20px BÜYÜK HARF metin, border-radius --kose, border yok, cursor pointer
                  .t-dugme--birincil: açık temada zemin --murekkep yazı --kagit; koyu temada zemin --sari yazı --murekkep
                  .t-dugme--ikincil: şeffaf zemin, --cizgi çerçeve
                  :active → transform translateY(2px); :disabled → opacity .45, cursor not-allowed
   .t-girdi       tam genişlik, min-height 56px, padding 14px 16px, 20px, zemin şeffaf, border --cizgi, border-radius --kose; :focus outline yok ama border 3px --murekkep
   .t-sayac       Archivo 900, font-variant-numeric tabular-nums, letter-spacing -0.03em
   .t-bant        tam genişlik, zemin --sari, metin --murekkep, üst ve alt border --cizgi
   Durum rozetleri (.t-hap ile birlikte kullanılır):
     .t-durum--bekliyor (çerçeveli, şeffaf), .t-durum--gonderildi (--sari zemin, --murekkep yazı),
     .t-durum--kabul (--sari), .t-durum--inceleniyor (--kagit zemin, --murekkep yazı),
     .t-durum--onaylandi (--yesil zemin, beyaz yazı), .t-durum--reddedildi ve .t-durum--iptal (--kirmizi zemin, beyaz yazı)

6) Erişilebilirlik:
   :focus-visible → outline 3px solid --sari, outline-offset 3px (açık temada outline rengi --murekkep)
   @media (prefers-reduced-motion: reduce) → tüm animation ve transition süreleri 0.01ms

## AI SLOP YASAĞI (bu dosyada hiçbiri olmayacak)
Gradyan, backdrop-filter/blur, glow, yumuşak bulanık box-shadow (derinlik yalnızca 2px çizgiyle), 24px üstü köşe yuvarlatma (hap hariç), Inter/Roboto/Poppins, pastel renkler, yeni renk, dekoratif animasyon (pulse, shimmer, float, sürekli dönen öğe), emoji.

## Doğrulama
1. Geçici bir public/_tasarim-deneme.html oluştur: iki bölüm, biri .t-acik biri .t-koyu; her bölümde başlık (kırmızı noktalı), etiket, hap, kutu, iki düğme türü, girdi, sayaç, sarı bant ve bütün durum rozetleri. Sunucuyu başlatıp 390px ve 1440px genişlikte ekran görüntüsü al ve göster.
2. Kontrast: koyu temada --gri-koyu metin ve açık temada --gri metin okunuyor mu? Okunmuyorsa yalnızca bu iki değeri koyulaştır/açıklaştır ve bildir.
3. SLOP KONTROLÜ: yasak listesindeki her madde için "yok" ya da "var: <nerede>" yaz; varsa düzelt.
4. public/_tasarim-deneme.html dosyasını SİL. Değişen tek dosyanın public/tasarim.css olduğunu git status ile göster.
```
