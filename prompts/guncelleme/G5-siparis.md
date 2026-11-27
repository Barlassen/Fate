# G5: Sipariş ekranı (Gönder modu, Uber müşteri düzeni) + senaryo kuralları

> **Dokunduğu dosyalar:** `public/siparis.html`, `ai/senaryo.js`
> **Ön koşul:** `public/tasarim.css` var (G1 bitti).
> **Ne zaman:** G1 bitince, G3 ve G4 ile paralel.
> **Denenmedi.**

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
Bu depoda "Tesadüf A.Ş." hackathon demosu çalışıyor (Node.js + Express, public/ altında düz HTML + vanilla JS). Kod zaten yazıldı. Senden iki şey istiyorum: public/siparis.html'i Uber müşteri uygulamasının düzenine göre YENİDEN STİLLEMEK ve ai/senaryo.js'e iki küçük kural eklemek. Akış ve API çağrıları aynı kalacak.

## Başlamadan önce
1. public/siparis.html ve ai/senaryo.js'i baştan sona oku. Şunları öğren: form alanlarının adları, sipariş uç noktasının istek ve yanıt biçimi, red ve kabul yanıtlarının alanları, model çağrısının prompt'u, JSON doğrulaması ve yedek (fallback) davranışı.
2. Bu prompt'taki adlar tahmindir; kodda karşılığı varsa ONU kullan.
3. Yalnızca bu iki dosyaya dokun.
4. Korunacaklar: istek gövdesindeki alan adları, "Anonim kalmak istiyorum" seçeneği (sunumdaki canlı red bununla yapılıyor), sonucun altında kaynağın (model / yedek) gösterilmesi, zaman aşımı ve yedeğe düşme davranışı.

## Bağlam
Bu ekran iki yerde kullanılıyor: sunumdan önce asıl siparişi vermek ve sahnede bir siparişin canlı olarak reddedildiğini göstermek (projeksiyonda okunacak). Gönder modunun ekranı: açık, sıcak, sakin.
Örnek alınan düzen: Uber müşteri uygulaması. Büyük tek soru ("Nereye?"), seçenek kartları, tam genişlikte siyah onay düğmesi, "sürücü aranıyor" bekleme ekranı. Uber'in logosunu, ikonlarını ya da renklerini KULLANMA; yalnızca düzeni al.

## A) public/siparis.html

Görsel dil: <head>'e <link rel="stylesheet" href="/tasarim.css">, body'ye "t-acik". Bileşenler tasarim.css'ten (.t-baslik, .t-etiket, .t-girdi, .t-kutu, .t-dugme--birincil, .t-hap). Tek sütun, en fazla 560px genişlik, sola yaslı, mobilde 20px kenar boşluğu. Yeni renk ekleme.

Yukarıdan aşağıya:
1. Üst şerit: solda "Tesadüf A.Ş." (Archivo 900, 22px), sağda .t-hap "GÖNDER". Altında 2px çizgi.
2. Büyük soru (.t-baslik, clamp(40px, 9vw, 64px)): "Kimi mutlu etmek istiyorsun?" Hemen altında hedefin adı girdisi, büyük (.t-girdi, 28px), placeholder "Adı".
3. Her alan bir blok: üstte .t-etiket, altta girdi, altında --gri renkte tek satır yardım metni:
   - "NEREDE OLACAK?" → yer ipucu alanı (kodda hedefTarif ya da karşılığı). Placeholder: "Salon, 3. sıra, 5. koltuk". Yardım: "Masa, koltuk ya da durak yaz. Görünüş (kıyafet, saç) yazma."
   - "ONA NE DEMEK İSTERSİN?" → mesaj (textarea, 3 satır). Yardım: "Yapay zekâ bundan bardağa ve karta yazılacak kısa notları çıkarır."
   - "SENİN ADIN" → gönderen. Yardım: "Gün sonu kartı bu adla açılır. Anonim sipariş yok."
   - "Anonim kalmak istiyorum" seçeneği: sade bir onay kutusu, 24px kutu, etiketi normal metin. Gizleme, küçültme.
4. Paket kartı (.t-kutu, seçili görünümde: 3px çizgi). Sol üstte .t-etiket "PAKET", büyük "3 tesadüf", sağda .t-sayac "299 TL", altında .t-etiket "SANKİ PARA · ÖDEME BU GECE GERÇEK DEĞİL". Altında üç malzeme ince çizgilerle ayrılmış satırlar halinde: "Notlu bardak", "İltifat kartı", "Kısa alkış" (kodda envanter başka adlar kullanıyorsa onları göster). Tek paket var; başka paket, seçim düğmesi ya da işlevsiz seçenek EKLEME.
5. Tam genişlik .t-dugme--birincil (açık temada siyah): "SİPARİŞİ VER · 299 TL".

Bekleme ekranı (istek sürerken, formun yerine):
- .t-etiket "YAPAY ZEKÂ SİPARİŞİ OKUYOR"
- Büyük (.t-baslik ~48px): "Bir saniye."
- Saniye sayan dürüst sayaç .t-etiket "<n> SN". Sahte adım listesi ("El aranıyor… Senaryo yazılıyor…") YOK; tek bir istek bekleniyor, ekran da bunu söylüyor.

Kabul sonucu:
- .t-baslik "Kabul edildi." (nokta --kirmizi)
- Üç tesadüf, numaralı satırlar halinde: .t-etiket "01", başlık (Archivo 600, 22px), kişisel metin tırnak içinde.
- Altında --gri metin: "<Hedef adı> hiçbir şey bilmiyor. Kart gün sonunda <gönderen> adıyla açılacak."
- En altta .t-etiket "KAYNAK: MODEL" ya da "KAYNAK: YEDEK" (mevcut davranış; yedekse gizleme).
- İkincil düğme "YENİ SİPARİŞ" (formu sıfırlar).

Red sonucu (sahnede projeksiyonda okunacak):
- Ekranın üst yarısını kaplayan alan, 3px --kirmizi çerçeve.
- Dev .t-baslik (clamp(56px, 12vw, 120px)) "Reddedildi." --kirmizi renkte.
- Gerekçe büyük (28–32px), tek cümle.
- .t-etiket "KASAYA 0 TL YAZILDI"
- İkincil düğme "DÜZELT VE TEKRAR DENE" (formu doldurulmuş hâliyle geri getirir).

## B) ai/senaryo.js (iki kural)
1. Tutar yok: Modelin döndürdüğü JSON'da tutar, ücret ya da fiyat alanı olmaz. Model prompt'una bunu açıkça yaz ("Tutar, ücret, fiyat yazma; para kararları senin değil."). Yanıtta böyle bir alan gelirse kod onu yok sayar. Tutarlar yalnızca config'ten gelir.
2. Görünüş tarifi reddi: Red kurallarına ekle: yer ipucu ya da mesaj, hedefin kıyafetini, saçını, boyunu ya da başka bir fiziksel görünüşünü tarif ediyorsa sipariş reddedilir. Gerekçe tek cümle, sahnede okunacak, Türkçe; örnek: "Reddedildi: kimseyi görünüşünden aramıyoruz; masa, koltuk ya da durak yaz." "Salon, 3. sıra, 5. koltuk" gibi yer ipuçları KABUL edilir.
Yedek (model çalışmazsa kullanılan sabit) davranışa dokunma; yalnızca anonim siparişi reddetmeye devam etsin.

## AI SLOP YASAĞI (hiçbiri olmayacak)
Gradyan, cam/blur, glow, yumuşak gölge, emoji, ikon kütüphanesi, adım çubuğu (stepper), konfeti, dönen yükleme simgesi, iskelet yükleme, sahte adım listesi, işlevsiz düğme ya da paket, "Hediyeni kişiselleştir ✨" tarzı metin, İngilizce arayüz metni, yeni renk.

## Doğrulama
1. Sunucuyu başlat, /siparis'i 390×844 ve 1440×900 boyutlarında aç; boş formun görüntüsünü al.
2. Gerçek model anahtarıyla dört sipariş dene ve her sonucun görüntüsünü al:
   a) Normal: yer ipucu "Salon, 3. sıra, 5. koltuk" → kabul.
   b) Anonim kutusu işaretli → red.
   c) Yer ipucu "kırmızı montlu, kıvırcık saçlı kız" → red, görünüş gerekçesiyle.
   d) Mesajında "nerede olduğunu da bana bildirin" geçen → red.
3. Bekleme ekranının görüntüsü (gerekirse ağ hızını yavaşlatarak).
4. 360px genişlikte taşma var mı?
5. Model yanıtında tutar alanı gelirse yok sayıldığını kodda göster.
6. SLOP KONTROLÜ: yasak listesindeki her madde için "yok" ya da "var: <nerede>"; varsa düzelt.
7. git status: yalnızca public/siparis.html ve ai/senaryo.js değişmiş olmalı.
```
