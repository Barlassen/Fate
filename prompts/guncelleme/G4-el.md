# G4: El ekranı (telefon, Kazan modu, Uber Driver düzeni)

> **Dokunduğu dosya:** yalnızca `public/el.html`
> **Ön koşul:** `public/tasarim.css` var (G1 bitti).
> **Ne zaman:** G1 bitince, G3 ve G5 ile paralel.
> **Denenmedi.**

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
Bu depoda "Tesadüf A.Ş." hackathon demosu çalışıyor (Node.js + Express, public/ altında düz HTML + vanilla JS). Kod zaten yazıldı. Senden public/el.html ekranını Uber Driver uygulamasının düzenine göre YENİDEN STİLLEMENİ istiyorum. Akış ve API çağrıları aynı kalacak.

## Başlamadan önce
1. public/el.html'i baştan sona oku. Şunları öğren: hangi uç noktaları çağırdığı (görev çekme, kabul, kanıt gönderme), durumları nasıl ayırdığı, fotoğrafı nasıl küçültüp gönderdiği, titreşim ve hata davranışı. Sunucu kodunu sadece okumak için açabilirsin; GET /api/el/:id yanıtının gerçek alanlarını oradan doğrula.
2. Bu prompt'taki adlar tahmindir; kodda karşılığı varsa ONU kullan.
3. Yalnızca public/el.html'e dokun.
4. Bu kısımlar AYNEN korunacak: uç nokta çağrıları, <input type="file" accept="image/*" capture="environment"> ile fotoğraf (getUserMedia KULLANMA), canvas ile küçültme, yükleme sırasında düğmenin kilitlenmesi, ağ hatasında sessiz yeniden deneme, titreşim.

## Bağlam
"El", yapay zekânın verdiği 30 saniyelik küçük bir jesti yapan yabancı. Sunumda 5 kişi kendi telefonundan bu ekranı açacak; ekranı ilk kez görüyorlar, açıklama almadan kullanabilmeliler. Telefonlar farklı marka ve tarayıcıda. Sahne gerginliğinde tek elle, hızlı kullanılacak.
Örnek alınan düzen: Uber Driver. Haritanın üstünde bekleme ekranı, alttan kayarak gelen iş teklifi kartı, tam genişlikte büyük kabul düğmesi, iş bitince büyük kazanç ekranı. Uber'in logosunu, ikonlarını ya da renklerini KULLANMA; yalnızca düzeni al.

## Görsel dil
<head>'e <link rel="stylesheet" href="/tasarim.css"> ekle, body'ye "t-koyu" class'ı ver (koyu tema = Kazan modu). Bileşenleri tasarim.css'ten kullan (.t-hap, .t-etiket, .t-kutu--kagit, .t-dugme--birincil, .t-sayac, .t-durum--*). Yeni renk ekleme. Sayfaya özel CSS yalnızca yerleşim için.
Telefon boyutu: 360–430px genişlik. Ekran 100dvh, kaydırma gerekmeyecek şekilde. Dokunma hedefleri en az 56px. Ana düğmeler ekranın alt üçte birinde (başparmak bölgesi).

## Ekranlar (mevcut durumlara eşle)

ÜST ŞERİT (her ekranda): solda .t-hap elin adı ("El-1"), sağda .t-hap cüzdan bakiyesi ("150 TL", tr-TR, kuruşsuz).

1) BEKLE (görev yok)
   - Ortada büyük (.t-baslik ~56px): "Müsaitsin." (nokta --sari)
   - Altında .t-etiket: "GÖREV GELİNCE TELEFON TİTREYECEK"
   - Altta ince bir .t-kutu: ".t-etiket BUGÜN" + "<n> görev · <TL> TL" (yanıtta bu bilgi yoksa kutuyu gösterme; uydurma).
   - Animasyon yok.

2) GÖREV GELDİ (teklif)
   - Alttan 250ms'de kayan, ekranın ~%75'ini kaplayan kart: .t-kutu--kagit (kâğıt rengi), üst köşeleri yuvarlak, alt köşeler ekrana yapışık.
   - Kartın üstünde .t-etiket "YENİ GÖREV" ve sağda büyük ücret ".t-sayac +50 TL".
   - Geri sayım halkası: yanıtta görevin ne zaman yedeğe geçeceğini hesaplamaya yarayan bir bilgi (son tarih, gönderim zamanı + bekleme süresi gibi) VARSA, ücretin etrafında ya da yanında SVG çember (stroke-dashoffset ile azalan) ve ortasında kalan saniye. Böyle bir bilgi YOKSA halka çizme; sahte geri sayım yasak.
   - Başlık (Archivo 900, ~32px), sonra iki satır bilgi .t-etiket + metin olarak: "KİME" → hedefin ilk adı; "NEREDE" → yer ipucu.
   - Talimat (20px, en fazla 2 cümle).
   - Kişisel metin varsa ayrı bir çerçeveli kutuda: .t-etiket "YAZILACAK" + metin tırnak içinde, 24px.
   - En altta tam genişlik .t-dugme--birincil "BURADAYIM" (koyu temada sarı), min-height 72px. Mevcut kabul çağrısını yapar.
   - Gelişte mevcut titreşim korunur.

3) KANIT (kabul edildi, foto türü)
   - Üstte .t-etiket "ADIM 2/2 · KANIT"
   - Kanıt talimatı büyük (24px) ve altında küçük not: "Kadrajda insan olmasın."
   - Önceki kanıt reddedildiyse üstte --kirmizi çerçeveli kutu: .t-etiket "REDDEDİLDİ" + gerekçe.
   - Altta tam genişlik .t-dugme--birincil "FOTOĞRAF ÇEK" (mevcut dosya girdisini tetikler). Yüklenirken metni "GÖNDERİLİYOR…" ve düğme kilitli; hata olursa "TEKRAR DENE".

4) YAPTIM (kabul edildi, tanık türü; ör. alkış)
   - Talimat büyük, altında .t-etiket "BU GÖREVİN FOTOĞRAFI YOK · OPERATÖR ONAYLAR"
   - Tam genişlik .t-dugme--birincil "YAPTIM".

5) İNCELENİYOR
   - Ortada büyük: "Kontrol ediliyor."
   - Altında .t-etiket, saniye sayan dürüst bir sayaç: "<n> SN". Dönen simge, iskelet yükleme ya da sahte adım listesi YOK.
   - Onay kaynağını bilmiyorsan "Yapay zekâ bakıyor" deme; "Kontrol ediliyor" yeterli.

6) ONAYLANDI
   - Ekranın tamamı --sari zemin, --murekkep yazı (Cash App'in "gönderildi" ekranı gibi tam ekran an).
   - Ortada dev .t-sayac "+50 TL" (en az 96px; tutarı yanıttaki ücretten al, sabit yazma).
   - Altında "Yeni bakiye: <TL> TL".
   - Mevcut 4 saniyelik dönüş korunur; varsa titreşim: [80, 60, 80].

7) GÖREV BAŞKA ELE GEÇTİ / İPTAL EDİLDİ
   Görev yanıttan kaybolursa 2 saniyelik bir şerit: "Görev yedeğe geçti." (ya da durum iptal ise "Görev iptal edildi.") ve sonra BEKLE ekranı. Bunu ayırt edemiyorsan şeridi gösterme, doğrudan BEKLE'ye dön.

Bağlantı koptuysa üst şeridin altında ince .t-etiket "BAĞLANTI BEKLENİYOR"; ekran boşalmaz.

## AI SLOP YASAĞI (hiçbiri olmayacak)
Gradyan, cam/blur, glow, yumuşak gölge, emoji, ikon kütüphanesi, konfeti, dönen yükleme simgesi, iskelet (skeleton) yükleme, sahte geri sayım, nabız efekti, "Great job! 🎉" tarzı metin, İngilizce arayüz metni, yeni renk. Metinler kısa, Türkçe, emir kipinde.

## Doğrulama
1. Sunucuyu başlat. İki sekmede /el/1 ve /el/4'ü 390×844 boyutunda aç. Curl ile: Sıfırla, sipariş, aktif yap, başlat.
2. Her ekranın görüntüsünü al ve göster: BEKLE, GÖREV GELDİ, KANIT, (alkış için) YAPTIM, KONTROL EDİLİYOR, ONAYLANDI.
3. Bir kanıtı reddettir (alakasız fotoğraf ya da elle) ve REDDEDİLDİ kutusunu göster.
4. 360px genişlikte taşma ya da kaydırma var mı? Düğmeler başparmak bölgesinde mi?
5. Asıl el basmadığında görev yedeğe geçince /el/1 BEKLE'ye dönüyor mu?
6. Sunucuyu durdur: ekran boşalmıyor ve "BAĞLANTI BEKLENİYOR" görünüyor mu?
7. SLOP KONTROLÜ: yasak listesindeki her madde için "yok" ya da "var: <nerede>"; varsa düzelt.
8. git status: yalnızca public/el.html değişmiş olmalı.
```
