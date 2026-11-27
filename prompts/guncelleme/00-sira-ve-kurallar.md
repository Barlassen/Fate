# Güncelleme prompt'ları: sıra ve kurallar

**Durum:** Uygulamanın kodu (N43) yazıldı ama bu prompt'lar yazılırken repoda değildi. Prompt'lar kodu görmeden yazıldı. Bu yüzden her biri ajana **önce mevcut kodu okumasını ve kendi adlarını kullanmasını** söylüyor. Hiçbiri çalıştırılıp denenmedi.

**Amaç:** Uygulamayı yeniden yazmadan, şu kararları mevcut koda işlemek:
1. Ortak tasarım dili (organizatörün kâğıdındaki stil) ve AI slop yasağı
2. Para kuralları: tek ödeme kapısı, sipariş tavanı, iptal ve iade, defter denge kontrolü
3. El ekranının Uber Driver düzeni (koyu tema = Kazan modu)
4. Sipariş ekranının Uber müşteri uygulaması düzeni (açık tema = Gönder modu)
5. Sahne ekranında maskenin yalnızca ilk adı açması, onay türü etiketleri, sarı kasa bandı, gün sonu kartı
6. `hedefTarif` alanının "yer ipucu" olarak kullanılması (görünüş tarifi yok)
7. Tek uygulama, iki mod: Gönder | Kazan

Arka plan bilgisi: `docs/guven-el-para-brifingi.md`.

## Sıra

| Adım | Prompt | Dokunduğu dosyalar | Ne zaman |
|---|---|---|---|
| 1 | `G1-tasarim-css.md` | yeni: `public/tasarim.css` | **Hemen.** Kısa iş; G3, G4, G5 buna bağlı |
| 1 | `G2-para-kurallari.md` | `server.js`, `store.js` (ya da karşılıkları), `public/op.html` | **Hemen**, G1 ile paralel |
| 2 | `G3-sahne.md` | `public/sahne.html` | G1 bitince |
| 2 | `G4-el.md` | `public/el.html` | G1 bitince, G3 ile paralel |
| 2 | `G5-siparis.md` | `public/siparis.html`, `ai/senaryo.js` | G1 bitince, G3 ile paralel |
| 2 | `../acilis-sayfasi.md` | yeni: `public/index.html` | Herhangi bir anda, paralel |
| 3 | `G6-mod-gecisi.md` | yeni: `public/mod-gecis.js`, `siparis.html` ve `el.html`'e tek satır | **En son**, G4, G5 ve açılış sayfası bittikten sonra |

**Kural: aynı dosyaya aynı anda iki ajan dokunmaz.** Tablodaki dosya sahipliği buna göre ayarlandı.

## Herkes için kurallar
- **Her prompt bitince ayrı bir commit atın.** Bir prompt kötü sonuç verirse sadece o commit geri alınır (`git revert <commit>`), diğerleri etkilenmez.
- **Çalışan davranış bozulmaz.** Ajanlar JS'in kullandığı id, class ve API çağrılarını korur. Her prompt'un sonunda uçtan uca bir kontrol var.
- **Dürüstlük kuralları değişmedi:** Elle ya da tanık olarak onaylanan bir şey için "AI onayladı" denmez, yazılmaz. Uydurma rakam gösterilmez. "Sanki para" etiketi kalır.

## Zaman ve kesme kuralları (öneri, Rota onayı gerekir)
- **Sahne ekranı (G3) ve para kuralları (G2) önce gelir.** Sunumda en çok görünen ve en çok sorulan yerler bunlar.
- **20:15'te bitmemiş bir tasarım prompt'u (G3, G4, G5) varsa** o dosya son çalışan commit'e geri döndürülür. Çirkin ama çalışan ekran, güzel ama bozuk ekrandan iyidir.
- **G2'deki iade kısmı bitmezse** sahne metnindeki "yedek de gelmedi → 100 lira iade" aksilik cümlesi söylenmez.
- **G6 (mod geçişi) ilk kesilecek iş.** Sunum onsuz da çalışır.
- **20:40 kod dondurma** (değişmedi).

## Hepsi bitince: uçtan uca kontrol (bir kişi, 3 telefonla)
1. `/op` → Sıfırla. Kasada her şey 0 mı, "Defter dengede ✓" görünüyor mu?
2. `/siparis`'ten anonim sipariş: büyük "Reddedildi." görünüyor mu, kasaya 0 TL'lik satır düştü mü?
3. Normal sipariş ("Salon, 3. sıra, 5. koltuk" yer ipucuyla): kabul edildi mi?
4. `/op` → Aktif yap → Başlat. Üç telefonda (`/el/1`, `/el/2`, `/el/3`) görev kartı geliyor mu?
5. Bardak ve kart için fotoğraf, alkış için "Yaptım". Sahnede onay etiketleri doğru mu (AI / elle / tanık)?
6. Bir provada bir jesti `/op`'tan "İptal + iade" ile iptal edin: sahnede "yapılamadı · iade" ve iade sayacı görünüyor mu?
7. Maskeyi aç: yalnızca ilk ad mı açılıyor? Gün sonu kartı doğru ekle mi yazıyor ("Mehmet'tendi", "Ayşe'dendi")?
8. Kasa: üç jest onaylıysa ellere 150, komisyon ~9, şirket ~140 TL, denge ✓ mi?
9. **Gerçek sunumdan önce yeniden `/op` → Sıfırla.** (Günlük el tavanı provalarda dolabilir.)
