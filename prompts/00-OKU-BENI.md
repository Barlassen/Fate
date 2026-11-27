# Düzeltme prompt'ları: kim, hangi sırayla

Bu prompt'lar repodaki gerçek koda (Expo SDK 58 uygulaması + `server/server.js`, 27.11 19:07 commit'i) göre yazıldı. Dosya sahipliği `AJANLAR.md`'ye, yazım kuralları `STIL.md`'ye göre ayarlandı. **Hiçbiri çalıştırılıp denenmedi.**

## Hangi prompt kime

| Prompt | Ajan (AJANLAR.md) | Dosyalar | Öncelik |
|---|---|---|---|
| `K-koordinator.md` | Koordinatör | `src/ui.js`, `App.js`, `src/ekranlar/Ayar.js`, yeni `src/ekranlar/Acilis.js` | 1 |
| `O-sunucu-sahne.md` | Oktay-B | `server/server.js`, `server/test.sh`, `src/ekranlar/Sahne.js` | 1 |
| `E2-el.md` | Emre-2 | `src/ekranlar/El.js`, `src/ekranlar/el/*`, `src/ekranlar/SucOrtagi.js` | 2 |
| `E1-gonderen.md` | Emre-1 | `src/ekranlar/Gonderen.js`, `src/ekranlar/gonderen/*` | 3 |

K ve O hemen, paralel başlar. E2 ve E1, K'nın `ui.js` değişikliği birleştirildikten sonra başlarsa en iyi sonucu verir. Beklemeden de başlayabilirler; yeni bileşenler yoksa yerelde tanımlamaları söylendi.

## Ne düzeltiliyor ve neden

**1. Para ve onay (en önemlisi, sahnede "yapay zekâ parayı kötüye kullanamaz" iddiasının dayanağı):**
- **Kanıtsız ödeme açığı:** `POST /api/gorev/:id/durum {durum:"teslim"}` görev onaylanmamışken de ele 50 TL ödüyor (`server.js:438`). Arayüz "Teslim ettim"i yalnızca onaydan sonra gösteriyor, ama sunucu bunu denetlemiyor.
- **Yanlış onay etiketi:** El "Yaptım"a bastığında sunucu görevi kendisi onaylıyor ve sahneye "tanık onayı (operatör)" yazıyor (`server.js:436`); oysa operatör yok. El ekranındaki "Elle onayla" düğmesini de elin kendisi basıyor ve sahnede "elle onay (operatör)" görünüyor. Sahne metni (N32) "El 3 'Yaptım'a basar, operatör tanık onayı verir" diyor; kod bunu yapmıyor.
- **Eksikler:** defter denge kontrolü, aynı kanıt fotoğrafının tekrar kullanılmasının engellenmesi.

**2. Görünüm:** `ui.js` renkleri ve tipografisi organizatörün kâğıdındaki dile çekiliyor (kırık beyaz, siyah, sarı, kırmızı nokta; çok kalın başlıklar; küçük monospace etiketler). Bütün ekranlar `ui.js`'ten beslendiği için en büyük etki buradan geliyor. Yeni paket ya da özel font yok.

**3. Tek uygulama, iki mod:** "El" sekmesi "Kazan" oluyor; ilk açılışta Gönder / Kazan seçimi; projeksiyonda (`?rol=sahne`) alt sekme çubuğu gizleniyor.

## Birlikte birleştirilmesi gerekenler
- **O'nun "Yaptım / elle onay" değişikliği** ile **K'nın Ayar'daki operatör onay bölümü** aynı anda birleştirilir. Biri olmadan öteki alınmaz: operatör bölümü olmadan alkış görevi "onay bekliyor"da takılır.
- **E2'nin "Elle onayla" düğmesini kaldırması** ancak K'nın operatör bölümü birleştirildiyse yapılır (prompt bunu kendisi kontrol ediyor).

## Saatler (AJANLAR.md)
19:30 ilk birleştirme · 20:00 prova · 20:30 kod dondurma.
**Kesme sırası (geride kalırsak):** önce E1, sonra Açılış ekranı, sonra E2'nin görsel kısmı. O'nun para düzeltmeleri ve K'nın operatör bölümü kesilmez.

## Prova kontrolü (20:00, Ayar > Sıfırla'dan sonra)
1. Anonim sipariş → reddedildi, kasada 0 TL'lik satır.
2. Gerçek sipariş → kabul. El telefonlarında görev.
3. Fotoğraflı jest: kanıt → AI onayı (AI kapalıysa Ayar'daki operatör bölümünden "Elle onayla") → Teslim ettim.
4. Alkış: el "Yaptım" → Ayar'da "Tanık onayı" → sahnede "tanık onayı (operatör)" → Teslim ettim.
5. Aynı fotoğrafı ikinci kez yüklemeyi dene → reddedilir.
6. Son durak bitince kart açılır. Sahnede "Defter dengede." yazar.
7. **Sahne öncesi yeniden Ayar > Sıfırla.**

Arka plan: `docs/guven-el-para-brifingi.md` (kod görülmeden yazıldı; alan adları için `API.md` geçerlidir).
