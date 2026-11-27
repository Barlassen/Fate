# G2: Para kuralları (sunucu + operatör paneli)

> **Dokunduğu dosyalar:** `server.js`, `store.js` (ya da kodda karşılıkları), `public/op.html`
> **Dokunmadığı:** `ai/senaryo.js` (modelin tutar yazamaması kuralı G5'te), `sahne.html`, `el.html`, `siparis.html`
> **Ne zaman:** Hemen, G1 ile paralel.
> **Denenmedi.** Ayrıntılı gerekçe: `docs/guven-el-para-brifingi.md` §6–§8.

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
Bu depoda "Tesadüf A.Ş." hackathon demosu çalışıyor (Node.js + Express, durum bellekte + data.json, tutarlar kuruş). Kod zaten yazıldı; senden YENİDEN YAZMAK değil, aşağıdaki para kurallarını MEVCUT KODA eklemeni istiyorum.

## Başlamadan önce
1. Sunucu dosyalarını (server.js, store.js ya da karşılıkları) ve public/op.html'i baştan sona oku. Şunları öğren: sipariş, tesadüf, el, defter kayıtlarının alan adları; tesadüf durum değerleri; onay işlemini yapan fonksiyon; pay hesabı; kasa hesabı; GET /api/durum yanıtının biçimi; onay kaynağı alanının adı (onayKaynak ya da onay_turu olabilir).
2. Bu prompt'taki adlar tahmindir. Kodda karşılığı varsa ONU kullan; paralel alan, ikinci uç nokta ya da ikinci fonksiyon açma.
3. İstenen bir şey kodda zaten varsa yeniden yapma; "zaten var: <dosya:satır>" yaz.
4. Yalnızca sunucu dosyalarına ve public/op.html'e dokun. sahne.html, el.html, siparis.html ve ai/ klasörü başkalarında.
5. Mevcut davranışı bozma: var olan uç noktaların yanıt biçimine yalnızca ALAN EKLE, alan silme ya da yeniden adlandırma.

## İlke
Model kararı verir, kod izin verir. Hiçbir model çıktısı tutar belirleyemez; tüm tutarlar config'ten gelir. Yapay zekâ kasada olmayan parayı harcayamaz ve kanıtı olmayan işe ödeme yapamaz.

## 1) Tek ödeme kapısı
Deftere el_odeme, komisyon, gelir ya da iade yazan her yol tek bir fonksiyondan geçsin: odemeIzni(tesadif, tur, tutar) -> { izin: bool, gerekce: string }. Mevcut onay işlemi ve yeni iptal işlemi bu fonksiyonu çağırsın. İzin şartları:
  a) Defter denge kontrolü (madde 3) tamam olmalı.
  b) Tesadüfün siparişi reddedilmiş olmamalı.
  c) el_odeme / komisyon / gelir için: tesadüf onaylanmaya uygun durumda olmalı (kodda "kabul" ve "kanıt inceleniyor" karşılığı olan durumlar) ve bu tesadüf için daha önce el_odeme satırı olmamalı.
  d) iade için: tesadüf onaylanmamış olmalı ve daha önce iadesi olmamalı.
  e) Sipariş tavanı: bu siparişten bugüne kadar çıkan (el_odeme + komisyon + gelir + iade) + bu işlemin tutarı <= siparişin tutarı.
  f) Günlük el tavanı (yalnızca el_odeme): bu elin mevcut defterdeki el_odeme sayısı < config.gunlukElTavan (3). Sayaç defterden hesaplanır; Sıfırla defteri boşalttığı için sayaç da sıfırlanır.
İzin yoksa deftere HİÇBİR satır yazılmaz, durum değişmez, olay akışına "Ödeme reddedildi: <gerekce>" olayı yazılır. Onaydaki üç satır (el_odeme, komisyon, gelir) ya hep birlikte yazılır ya hiç yazılmaz.

## 2) İptal ve iade
POST /api/tesadif/:id/iptal: tesadüf onaylanmamışsa durumunu "iptal" yap ("iptal"i durum listesine ekle), o tesadüfün payı kadar "iade" defter satırı yaz (pay hesabı onaydakiyle AYNI fonksiyondan gelsin: paketTutar/3, kalan kuruş son tesadüfe), olay yaz: "Jest yapılamadı, <TL> TL müşteriye iade edildi." Siparişin bütün tesadüfleri onaylandı ya da iptal ise sipariş "tamam". Zamanlayıcı iptal edilmiş tesadüfü bir daha ele göndermesin; o tesadüf hiçbir elin görev listesinde (GET /api/el/:id) görünmesin.
public/op.html: her açık (onaylanmamış, iptal edilmemiş) tesadüfün satırına confirm() soran "İptal + iade" düğmesi.

## 3) Defter denge kontrolü
dengeKontrol() -> { tamam: bool, hatalar: [string] }. Denetimler:
  - Her sipariş için çıkanlar (el_odeme + komisyon + gelir + iade) <= giren (sipariş ödemesi). Bütün tesadüfleri onaylandı ya da iptal olan siparişte çıkanlar == giren.
  - Her onaylanmış tesadüfte tam bir el_odeme, bir komisyon, bir gelir satırı var ve toplamları o tesadüfün payına eşit.
  - Her iptal tesadüfte tam bir iade satırı var ve tutarı o tesadüfün payına eşit.
  - Bütün ellerin cüzdan toplamı == bütün el_odeme satırlarının toplamı.
  - emanet >= 0.
GET /api/durum yanıtındaki kasa nesnesine "iade" toplamını ve "denge": { tamam, hatalar } alanını EKLE. emanet = giren - eller - komisyon - sirket - iade. Kontrol her para işleminden sonra çalışsın; tamam değilse olay yazılsın ve sonraki bütün ödemeler 1a gereği reddedilsin.

## 4) Kanıt fotoğrafı tekrarı
Yüklenen her fotoğrafın sha256 özetini (node:crypto) tesadüf kaydına yaz. Aynı özet daha önce başka bir tesadüfte kullanıldıysa model çağrısı yapmadan kanıtı reddet; gerekçe "Bu fotoğraf daha önce kullanıldı." Tesadüf, mevcut koddaki kanıt reddi davranışıyla aynı duruma döner (el yeniden çeker).

## 5) Gösterim için tavan denemesi
POST /api/demo/tavan-dene { siparisId }: o siparişin ilk tesadüfü için 5000 kuruşluk ek bir el_odeme'yi odemeIzni'den geçirmeyi dener. Beklenen: red; deftere satır yazılmaz; olay: "Ödeme reddedildi: <gerekce> (operatör denemesi)". public/op.html'de confirm() soran "Tavanı dene" düğmesi.

config'e ekle: gunlukElTavan: 3.

## Doğrulama (curl ile; her adımın çıktısını göster)
 a) Normal akış: Sıfırla, sipariş, aktif yap, başlat, üç tesadüfü kabul + elle onay. Beklenen kasa: eller 15000, komisyon 897, sirket 14003, emanet 0, iade 0, denge tamam. (Pay 9966 + 9966 + 9968; komisyon her payın %3'ü yuvarlanmış = 299 × 3.) Kodun komisyon yuvarlaması farklıysa farkı göster, kodu değiştirme.
 b) Aynı tesadüfe ikinci elle onay: defter satır sayısı değişmez.
 c) Sıfırla, yeni sipariş, ilk tesadüfü iptal et: iade 9966. Kalan ikisi onaylanınca sipariş tamam; kasa: eller 10000, komisyon 598, sirket 9336, iade 9966, emanet 0, denge tamam.
 d) İptal edilmiş tesadüfe elle onay: reddedilir, defter değişmez.
 e) Aynı fotoğrafı iki farklı tesadüfe yükle: ikincisi reddedilir.
 f) tavan-dene: reddedilir, defter satır sayısı değişmez.
 g) Anonim sipariş: 0 tutarlı red satırı, denge tamam.
 h) Mevcut sahne, el ve sipariş ekranları hâlâ çalışıyor mu: GET /api/durum ve GET /api/el/1 yanıtlarında daha önce var olan bütün alanlar duruyor mu?
Değiştirdiğin dosyaların listesini ver.
```
