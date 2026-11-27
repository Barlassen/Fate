# Prompt: Açılış sayfası (Gönder | Kazan)

> **Kime:** Claude Code (ya da aynı işi yapan herhangi bir kodlama ajanı)
> **Dokunduğu dosyalar:** yalnızca `public/index.html` (zorunlu) ve isteğe bağlı olarak `public/mod-gecis.js`
> **Denenmedi.** Bu prompt, Tesadüf A.Ş. teknik planına (N29) göre yazıldı. Depodaki gerçek alan adları farklıysa depodakiler geçerlidir.

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
Bu depoda "Tesadüf A.Ş." adlı bir hackathon demosu var: Node.js + Express sunucusu, derleme adımı yok, ekranlar public/ altında düz HTML + vanilla JS. Senden tek bir şey istiyorum: uygulamanın açılış sayfası olan public/index.html.

## Ürünü bir paragrafta anla
Tesadüf A.Ş.'yi bir yapay zekâ yönetiyor. Bir kişi para veriyor; yapay zekâ, o kişinin sevdiği birinin gününe yabancıların eliyle küçük ve güzel tesadüfler yerleştiriyor (bardağa yazılmış bir not, bir iltifat kartı, bir alkış). Uygulamanın iki kullanıcısı var ve AYNI kişi ikisi de olabilir:
- GÖNDER: tesadüf satın alan kişi. Ekranı /siparis.
- KAZAN: 30 saniyelik görevi yapıp para kazanan kişi ("el"). Ekranı /el/:id.
Açılış sayfası bu ikisi arasında seçim yaptıran kapıdır. Başka bir şey değildir: pazarlama sitesi değil, özellik tanıtımı değil.

## Başlamadan önce oku (değiştirme)
- server.js ve store.js: "/" adresinin public/index.html'i sunup sunmadığını kontrol et. express.static varsa sunuyordur. "/" için ayrı bir route varsa DEĞİŞTİRME, bana bildir.
- GET /api/durum yanıtının gerçek biçimini oku: ellerin listesi, tesadüflerin listesi ve kasa nesnesi hangi alan adlarıyla geliyor? Aşağıdaki adlar (eller, tesadifler, kasa.eller, kasa.denge) tahmindir; depodaki gerçek adları kullan.
- public/siparis.html, el.html, sahne.html'e göz at ama DOKUNMA. Başkaları üzerinde çalışıyor.

## Görsel dil: organizatörün kâğıdından
Bu hackathon'un case kâğıdının dili kullanılacak; jüri bu dili tanıyor:
- Kırık beyaz kâğıt zemin, simsiyah mürekkep.
- Çok kalın, sıkı aralıklı grotesk başlıklar. Kâğıttaki "Hands Off." başlığında olduğu gibi noktalar kırmızı.
- Küçük, BÜYÜK HARF, aralıklı monospace etiketler ("RULE OF THIS WORLD", "YOUR TASK · 3 HOURS" gibi).
- İnce siyah çerçeveli, hafif yuvarlak köşeli kutular. Siyah zemin üzerine beyaz monospace yazılı hap etiketler.
- Sayfanın altında tam genişlikte sarı bir bant.

Tasarım değişkenleri (aynen kullan, başka renk ekleme):
  --kagit:   #F3EFE6
  --murekkep:#111111
  --sari:    #FFC400
  --kirmizi: #D0103A   (yalnızca başlıklardaki noktalar ve hata durumu)
  --cizgi:   2px solid #111111
  --kose:    14px

Yazı tipleri (Google Fonts, tek <link> ile):
- Başlıklar ve gövde: "Archivo" (400, 600, 900). Yedek yığın: "Arial Black", "Helvetica Neue", Arial, sans-serif.
- Etiketler: "JetBrains Mono" (500). Yedek yığın: ui-monospace, Menlo, Consolas, monospace.
Ağ olmadan da sayfa düzgün görünmeli (yedek yığınlar bunun için).

Yazı ölçüleri:
- Ana başlık: Archivo 900, font-size clamp(52px, 10vw, 140px), line-height 0.9, letter-spacing -0.045em.
- Blok kelimeleri ("Gönder.", "Kazan."): Archivo 900, clamp(44px, 7vw, 96px), line-height 0.9, letter-spacing -0.04em.
- Gövde: Archivo 400–500, 18–20px, line-height 1.4.
- Etiketler: JetBrains Mono 500, 12–13px, büyük harf, letter-spacing 0.08em.

## Sayfa yapısı (yukarıdan aşağıya)

1. Üst şerit (tek satır, sola ve sağa yaslı):
   - Solda yazı markası: "Tesadüf A.Ş." Archivo 900, ~22px.
   - Sağda monospace etiket: "CEO: BİR YAPAY ZEKÂ · SAHİBİ DOKUNMAZ". Mobilde sığmazsa yalnızca "CEO: BİR YAPAY ZEKÂ".
   - Altında tam genişlikte 2px siyah çizgi.

2. Başlık bölümü (SOLA YASLI, ortalanmış değil):
   - Monospace küçük etiket: "DELAWARE LLC · 0 TL İLE KURULDU"
   - Ana başlık, iki satır: "Şans artık" / "sipariş edilebiliyor." Sondaki nokta --kirmizi.
   - Altında tek cümle, en fazla 60 karakter genişliğinde: "Para veriyorsun, yapay zekâ sevdiğin kişinin gününe yabancıların eliyle güzel tesadüfler koyuyor."

3. İki büyük seçim bloğu. Masaüstünde yan yana (eşit genişlik, aralarında 24px), 720px altında alt alta. Her blok tam yüksekliği boyunca tıklanabilir; en az 300px yükseklik masaüstünde, 220px mobilde. Bloklar SİMETRİK İKİZ DEĞİL; renkleri bilerek zıt:

   Blok A, GÖNDER (açık blok; <a href="/siparis">):
   - Zemin --kagit, çerçeve --cizgi, köşe --kose.
   - Sol üstte etiket: "01 — GÖNDER"
   - Büyük kelime: "Gönder." (nokta --kirmizi)
   - Bir cümle: "Sevdiğin birine tesadüflerle dolu bir gün hediye et. Kimden geldiğini akşam öğrenir."
   - Alt satırda solda etiket "99 TL'DEN · SANKİ PARA", sağda büyük bir "→".

   Blok B, KAZAN (koyu blok; dışta bir <section>, içinde bloğun tamamını kaplayan bir <button>. Tıklanınca bu düğme el seçim paneliyle yer değiştirir; iç içe düğme OLMAYACAK):
   - Zemin --murekkep, yazı --kagit, büyük kelime ve ok --sari. Bu, Kazan modunun koyu temasının önizlemesidir.
   - Etiket: "02 — KAZAN"
   - Büyük kelime: "Kazan." (nokta --sari)
   - Bir cümle: "Otuz saniyelik bir iyilik yap, fotoğrafını yolla. Para o an cüzdanında."
   - Alt satırda solda etiket "GÖREV BAŞI 50 TL · SANKİ PARA", sağda "→".

   Kazan tıklanınca:
   - localStorage'da "tesadufElId" varsa doğrudan /el/<id> adresine git.
   - Yoksa blok yerinde genişler (yeni sayfa ya da modal YOK) ve şunu gösterir: etiket "HANGİ ELSİN?" ve /api/durum'daki ellerin adlarıyla birer düğme (ör. "El-1"). Seçilen id localStorage'a yazılır ve /el/<id> açılır. Altına küçük ve dürüst bir not: "Bu gece kayıtlı eller. Yeni el kaydı yakında."
   - /api/durum alınamazsa yedek olarak 1'den 5'e kadar numaralı düğmeler göster.

4. Canlı kasa bandı (tam genişlik, zemin --sari, üstte ve altta --cizgi):
   - Tek satır monospace metin, gerekirse kayarak değil sararak: "CANLI KASA · SANKİ PARA — Onaylanan tesadüf: <n> · Ellere ödenen: <TL> TL" ve kasada denge alanı varsa " · Defter: dengede ✓" (dengede değilse kırmızı "dengesiz ✗").
   - Veriler GET /api/durum'dan, 5 saniyede bir. Tutarlar kuruş geliyorsa TL'ye çevir, tr-TR biçimi, kuruşsuz.
   - İstek başarısızsa ya da alanlar yoksa bant TAMAMEN gizlenir. Asla uydurma ya da örnek rakam gösterme. Sıfır gerçek bir değerse sıfır gösterilir.

5. Alt satır (küçük, monospace, sola yaslı): "KURALLAR: ANONİM SİPARİŞ YOK · TAKİP YOK · YALNIZCA OLUMLU, TEMASSIZ JESTLER". Bunlar ürünün gerçek kurallarıdır; başka footer içeriği yok.

6. Son kullanılan mod: Gönder ya da Kazan'a tıklanınca localStorage'a "tesadufMod" anahtarıyla "gonder" ya da "kazan" yaz. Sayfa tekrar açıldığında OTOMATİK YÖNLENDİRME YAPMA. Başlık bölümünün üstünde tek satırlık monospace bir bağlantı göster: "SON KALDIĞIN YER: KAZAN →" (ya da GÖNDER). Başka bir şey ekleme.

## Etkileşim
- Bloklarda hover ve focus: ok 6px sağa kayar, çerçeve 2px'ten 3px'e kalınlaşır. Başka animasyon yok.
- Basılı durum: blok 2px aşağı iner (transform), 100ms.
- prefers-reduced-motion açıksa bütün geçişler kapalı.
- Klavye: Tab sırası mantıklı, focus-visible için 3px --sari dış çizgi (koyu blokta --kagit).
- Dokunma hedefleri en az 48px. 360px genişlikte yatay kaydırma olmamalı.

## Teknik sınırlar
- Tek dosya: public/index.html. CSS <style>, JS <script> içinde, satır içi. Framework yok, CDN JS yok, ikon kütüphanesi yok. Tek dış kaynak Google Fonts.
- <html lang="tr">, <meta name="viewport" content="width=device-width, initial-scale=1">, <title>Tesadüf A.Ş.</title>.
- Türkçe karakterler (ğ, ü, ş, ı, İ, ö, ç, Â) doğru yazılsın. "İ" büyük harf dönüşümlerinde text-transform yerine metni zaten büyük harfle yaz (tarayıcıların "i → I" hatasından kaçınmak için).
- Konsolda hata olmasın. fetch hataları sessizce ele alınsın.

## AI SLOP YASAĞI: hiçbirini yapma
Bu sayfa "yapay zekâ yaptı" gibi görünürse başarısızdır. Aşağıdakilerin HİÇBİRİ olmayacak:
- Gradyan (özellikle mor/mavi/pembe), cam efekti (backdrop-filter, blur), parıltı (glow), neon.
- Yumuşak, bulanık box-shadow. Derinlik yalnızca 2px siyah çizgiyle verilir.
- Emoji, ✨, ikon seti, stok çizim, 3D blob, soyut dekoratif şekil, arka plan deseni.
- Ortalanmış "başlık + alt başlık + iki düğme" kahraman bölümü kalıbı. Bu sayfa sola yaslı ve asimetrik.
- Üçlü özellik kartı ızgarası, "Nasıl çalışır? 1-2-3", müşteri yorumları, "binlerce kişi güveniyor", logo duvarı, uydurma istatistik.
- Pazarlama klişeleri: "keşfet", "deneyimle", "sihir", "yolculuğun başlıyor", "kusursuz", "devrim", "hayatını değiştir", "bir tık uzağında", "unlock", "seamless", "magic".
- Her köşeyi 24px+ yuvarlatmak, her şeyi kartın içine koymak.
- Inter, Roboto, Poppins ya da sistem fontunu ana yazı tipi olarak kullanmak.
- Hamburger menü, gezinme çubuğu, karanlık mod düğmesi, çerez bandı, sahte "Gizlilik · Şartlar" bağlantıları, sosyal medya ikonları.
- Lorem ipsum, "Coming soon", yer tutucu görsel, işlevsiz düğme.
- Daktilo efekti, sayfa yüklenince sırayla belirme (fade-in-up), sürekli dönen ya da nabız gibi atan öğeler.
Metinler kısa, somut ve Türkçe. Yukarıda verilen metinleri aynen kullan; yeni pazarlama metni yazma.

## İsteğe bağlı ek: mod geçiş düğmesi (public/mod-gecis.js)
Yalnızca index.html bittikten ve doğrulandıktan sonra. Bu dosya kendi başına çalışan küçük bir script: sayfanın sağ üst köşesine sabit konumlu, hap biçiminde bir anahtar ekler: "Gönder | Kazan". Bulunulan mod siyah zeminli (aktif), diğeri tıklanabilir. /siparis'te Gönder aktif; /el/ ile başlayan adreste Kazan aktif. Kazan'a tıklayınca localStorage'daki tesadufElId ile /el/<id>'ye, yoksa /'e gider. Kendi stilini satır içinde ekler, sayfanın CSS'ine dokunmaz, z-index yüksek, 13px monospace. /sahne ve /op'ta hiçbir şey yapmaz.
siparis.html ve el.html'e script etiketini SEN EKLEME. Bitince, dosya sahiplerinin ekleyeceği tek satırı bana yaz: <script src="/mod-gecis.js" defer></script>

## Doğrulama (hepsini yap ve sonuçlarını göster)
1. Sunucuyu başlat, / adresini 390x844 ve 1440x900 boyutlarında aç, iki ekran görüntüsü al.
2. Gönder bloğu /siparis'e gidiyor mu? Kazan: localStorage boşken el seçimi açılıyor mu, seçim sonrası /el/<id>'ye gidiyor mu, ikinci tıklamada doğrudan gidiyor mu?
3. Sunucuyu durdurup sayfayı yenile: kasa bandı gizleniyor mu, Kazan'da 1–5 yedek düğmeleri çıkıyor mu, konsolda hata var mı?
4. 360px genişlikte yatay kaydırma var mı?
5. Klavyeyle Tab ile iki bloğa ulaşılıp Enter ile açılabiliyor mu?
6. SLOP KONTROLÜ: "AI SLOP YASAĞI" listesindeki her maddeyi tek tek kontrol et ve her biri için "yok" ya da "var: <nerede>" yaz. "var" olan maddeyi düzelt ve kontrolü tekrarla.
7. Değiştirdiğin dosyaların listesini ver. public/index.html (ve yaptıysan public/mod-gecis.js) dışında dosya varsa geri al.
```

---

## Notlar (ekip için)
- Sayfa, ürünün "tek uygulama, iki mod" fikrinin kapısıdır. Sunumda tek cümle: *"Tek uygulama, iki mod: bugün kazandığın parayla yarın sevdiğine tesadüf gönderebilirsin."*
- Kazan bloğunun koyu olması bilinçli: Kazan modunun ekranları (Uber Driver benzeri) koyu, Gönder modunun ekranları açık olacak.
- Kasa bandı, sahne ekranıyla aynı veriyi okur ve asla uydurma rakam göstermez. Sunucu kapalıysa görünmez.
- "Defter: dengede ✓" yalnızca sunucuya Ek-PARA (denge kontrolü) eklendiyse görünür. Eklenmediyse bant bu kısmı göstermez.
