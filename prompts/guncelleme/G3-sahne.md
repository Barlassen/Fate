# G3: Sahne ekranı (projeksiyon)

> **Dokunduğu dosya:** yalnızca `public/sahne.html`
> **Ön koşul:** `public/tasarim.css` var (G1 bitti). G2'nin bitmesi gerekmez; G2'nin eklediği alanlar yoksa ilgili parçalar görünmez.
> **Ne zaman:** G1 bitince. En öncelikli tasarım işi bu, sunumda en çok görünen ekran.
> **Denenmedi.**

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
Bu depoda "Tesadüf A.Ş." hackathon demosu çalışıyor (Node.js + Express, public/ altında düz HTML + vanilla JS). Kod zaten yazıldı. Senden public/sahne.html ekranını YENİDEN STİLLEMENİ ve aşağıdaki birkaç davranışı eklemeni istiyorum. Veri akışını yeniden yazmak değil.

## Başlamadan önce
1. public/sahne.html'i baştan sona oku. Hangi uç noktayı ne sıklıkla çektiğini, GET /api/durum yanıtının gerçek alan adlarını (siparişler, tesadüfler, eller, olaylar, sahne {aktif sipariş, maske}, kasa) ve sayaç animasyonunu nasıl yaptığını öğren. Sunucu kodunu sadece okumak için açabilirsin.
2. Bu prompt'taki adlar tahmindir; kodda karşılığı varsa ONU kullan.
3. Bir şey zaten varsa yeniden yapma; "zaten var" de.
4. Yalnızca public/sahne.html'e dokun. Bu ekran yalnızca OKUR, hiçbir şey yazmaz; bu değişmeyecek.
5. Veri çekme, maske ve final kartı mantığı çalışmaya devam etmeli.

## Bağlam
Bu ekran 3 dakikalık sunum boyunca projeksiyonda açık kalacak ve salonun arka sırasından okunacak. Salon, yapay zekânın yönettiği bir şirketin canlı çalışmasını izliyor: yabancılara görev gidiyor, kanıt geliyor, para dağılıyor. Tesadüflerin hedefi salonda oturuyor ve hiçbir şey bilmiyor; adı sonuna kadar maskeli.

## Görsel dil
<head>'e <link rel="stylesheet" href="/tasarim.css"> ekle, body'ye "t-koyu" class'ı ver. Renkleri, yazı tiplerini ve bileşenleri (.t-baslik, .t-etiket, .t-hap, .t-kutu--kagit, .t-sayac, .t-bant, .t-durum--*) tasarim.css'ten kullan. Sayfaya özel CSS yalnızca yerleşim için. Yeni renk ekleme.
Okunabilirlik: en küçük yazı 28px (etiketler dahil), sayaçlar en az 72px.

## Yerleşim (1920×1080, kaydırma yok)
1. ÜST ŞERİT (yükseklik ~120px): solda "Tesadüf A.Ş." (.t-baslik, ~40px). Ortada-solda çok büyük "Hedef: ████" (.t-baslik, ~72px). Sağda .t-hap "CANLI · SANKİ PARA".
2. ORTA (kalan yüksekliğin büyük kısmı): solda ~%72 genişlikte aktif siparişin 3 tesadüf kartı yan yana; sağda ~%28 genişlikte olay akışı.
   Her tesadüf kartı .t-kutu--kagit (koyu ekranda kâğıt rengi kart; kâğıttaki kutular gibi):
   - Üstte .t-etiket: "01 · <BAŞLIK>" (sıra numarası iki haneli)
   - Kişisel metin tırnak içinde, büyük (Archivo 600, ~36px), en fazla 3 satır
   - Kanıt fotoğrafı alanı (16:10, object-fit cover, köşe --kose). Fotoğraf yoksa alan boş bir çerçeve olarak durur, içinde .t-etiket "KANIT BEKLENİYOR". Tanık türünde: "TANIK ONAYI · FOTOĞRAF YOK".
   - Altta durum rozeti (.t-hap + .t-durum--<durum>) ve elin adı ("El-1"). Görev yedeğe geçtiyse yanında .t-hap "YEDEK DEVREDE".
   - Onaylandıysa onay türü etiketi, her zaman görünür, kodun onay kaynağı alanından türetilir:
       model / ai  → "AI ONAYLADI"
       yedek       → "YEDEK KURAL ONAYLADI"
       elle        → "ELLE ONAY (OPERATÖR)"
       tanik       → "TANIK ONAYI: SALON DUYDU (OPERATÖR)"
     Elle ya da tanık onayını ASLA AI onayı gibi gösterme.
   - Durum "iptal" ise (G2 eklediyse): kart %50 opaklık, rozet .t-durum--iptal "YAPILAMADI", altında "<TL> TL İADE EDİLDİ".
   - Durum değişince kartın çerçevesi bir kez 400ms --sari olur, sonra normale döner. Başka animasyon yok.
   OLAY AKIŞI: en yeni üstte, son 6 olay, her satır 28px, satırlar arası ince çizgi. Saat .t-etiket olarak solda (ör. "20:41"). Red ya da "Ödeme reddedildi" ile başlayan olaylar: solunda .t-hap .t-durum--reddedildi "RED". Akış taşarsa eski satırlar kesilir, kaydırma çubuğu yok.
3. ALT: tam genişlikte .t-bant (kâğıttaki sarı bant), yükseklik ~200px. İçinde 4 sayaç yan yana: "EMANETTE", "ELLERE ÖDENEN", "KOMİSYON", "ŞİRKETE KALAN". Etiket .t-etiket, değer .t-sayac en az 72px, "TL" eki değerden küçük. Kuruşsuz, tr-TR biçimi (ör. "140 TL"). Mevcut sayma animasyonu korunur.
   - kasa.iade > 0 ise beşinci, daha dar bir sayaç: "MÜŞTERİYE İADE".
   - Bandın sağ alt köşesinde tek satır: kasa.denge varsa ve tamam ise "DEFTER DENGEDE ✓"; tamam değilse --kirmizi zeminli .t-hap "DEFTER DENGESİZ ✗ · ÖDEMELER DURDU". kasa.denge alanı yoksa bu satır hiç görünmez.

## Maske (yalnızca ilk ad)
"Hedef: ████" maskesi açılınca YALNIZCA hedefin İLK adı görünür (ilk boşluğa kadar). Soyad, fotoğraf, yüz yok; img kullanma.
Açılış: havalimanı kalkış tablosu gibi; her harf kutusu ~500ms boyunca rastgele büyük harflerden geçip soldan sağa sırayla asıl harfe oturur. prefers-reduced-motion'da anında açılır.

## Gün sonu kartı (final)
Maske açık VE aktif siparişin bütün tesadüfleri onaylandı ya da iptal olduğunda ekranın tamamını kaplayan kart alttan 400ms'de kayarak gelir:
- Zemin --kagit, yazı --murekkep (karanlık salondan aydınlık karta geçiş bilinçli).
- Üstte .t-etiket "GÜN SONU KARTI"
- Büyük (.t-baslik ~96px): "Bugün <n> tesadüf yaşadın." (n = onaylanan tesadüf sayısı)
- Altında (~56px): "Hiçbiri tesadüf değildi."
- En büyük satır (.t-baslik ~140px): "Hepsi <Gönderen>'<ek>." Son nokta .t-nokta (kırmızı).
- Altında müşterinin mesajı tırnak içinde (~40px).
- En altta .t-etiket "SEN KİME GÖNDERECEKSİN?"

Gönderen adına gelen eki Türkçe ses uyumuna göre üret (yanlış ek sahnede çok kötü görünür). Ek = ayrılma hâli + geçmiş zaman:
- Ünsüz: adın son harfi f, s, t, k, ç, ş, h, p ise "t", değilse "d".
- Ünlü: adın son ünlüsü a, ı, o, u ise "an" + "dı"; e, i, ö, ü ise "en" + "di".
- Sonuç: ünsüz + ünlü kısmı. Örnekler: Mehmet → "Mehmet'tendi", Ayşe → "Ayşe'dendi", Barış → "Barış'tandı", Can → "Can'dandı", Elif → "Elif'tendi", Burak → "Burak'tandı", Ümit → "Ümit'tendi".
- Adda hiç ünlü yoksa "'den" kullan. Yalnızca ilk kelimeye uygula. Büyük/küçük harfe ve İ/ı'ya dikkat (toLocaleLowerCase('tr-TR')).
Fonksiyonun yanına bu 7 örneği console.assert ile ekle.

## AI SLOP YASAĞI (hiçbiri olmayacak)
Gradyan, cam/blur efekti, glow, yumuşak gölge, emoji (✓ ve ✗ işaretleri hariç), ikon kütüphanesi, konfeti, parçacık efekti, nabız gibi atan ya da sürekli hareket eden öğe, daktilo efekti, uydurma veri, "Live Dashboard" gibi İngilizce başlıklar, yeni renk.

## Doğrulama
Sunucuyu başlat ve 1920×1080 tarayıcıda /sahne'yi aç. Curl ile sırayla: Sıfırla, anonim sipariş (red), normal sipariş, aktif yap, başlat, üç tesadüfü kabul + biri elle onay, biri tanık onayı (alkış), biri (varsa) foto + elle onay; maskeyi aç. Her adımdan sonra ekran görüntüsü al ve göster. Kontrol et:
1. Hiçbir durumda kaydırma çubuğu yok, hiçbir metin taşmıyor.
2. Onay etiketleri doğru (tanık onayı "AI ONAYLADI" yazmıyor).
3. Maske yalnızca ilk adı açıyor.
4. Final kartında ek doğru; console.assert'ler sessiz.
5. Sunucu durdurulunca ekran boşalmıyor, son durumu ve küçük "BAĞLANTI BEKLENİYOR" etiketini gösteriyor.
6. G2 yapıldıysa: bir tesadüfü iptal et, kart ve iade sayacı doğru görünüyor mu?
7. SLOP KONTROLÜ: yasak listesindeki her madde için "yok" ya da "var: <nerede>"; varsa düzelt.
8. git status: yalnızca public/sahne.html değişmiş olmalı.
```
