# K: Ortak görünüm, operatör onayı, Gönder | Kazan (Koordinatör)
> Dosyalar: `src/ui.js`, `App.js`, `src/ekranlar/Ayar.js`, yeni `src/ekranlar/Acilis.js`. O'nun "Yaptım / elle onay" değişikliğiyle birlikte birleştirilir. Denenmedi.

```
AJANLAR.md ve STIL.md'ye uy. Yalnızca src/ui.js, App.js, src/ekranlar/Ayar.js ve yeni src/ekranlar/Acilis.js'e dokun. Yeni paket ve özel font yok (sistem fontu + fontWeight). Port 3000/8081 yok.

1) src/ui.js (öncelikli; bütün ekranlar buradan besleniyor). Hedef: organizatör kâğıdının dili; kırık beyaz zemin, simsiyah yazı, çok kalın başlıklar, küçük büyük harf monospace etiketler, 2px siyah çerçeve, sarı vurgu, kırmızı yalnızca hata/ret. Mevcut dışa aktarımların adları ve prop'ları AYNEN kalır; yalnızca görünüm değişir, yeni şeyler eklenir.
   R: bg "#F3EFE6", kart "#FFFDF8", yazi "#111111", soluk "#6B6660", ana "#111111", ana2 "#FFC400", yesil "#1F8A4C", kirmizi "#D0103A", mavi "#FFC400", cizgi "#D9D2C5".
   Yeni: export const MONO = Platform.select({ web: "ui-monospace, Menlo, Consolas, monospace", ios: "Menlo", default: "monospace" }); export Etiket ({children, style}): MONO, 12, "700", letterSpacing 1, R.soluk (metni çağıran büyük harfle yazar, textTransform yok).
   Ekran başlık: 32, "900", letterSpacing -0.8. Kart: zemin R.kart, borderWidth 2, borderColor R.yazi, radius 14, padding 16; renk prop'u gelirse sol şerit ÇİZME (STIL yasağı), yok say. B: "800".
   Btn: radius 14, minHeight 56, yazı "900" 17. ana: siyah zemin, R.bg yazı. mavi: sarı zemin, koyu yazı. yesil/kirmizi: beyaz yazı. acik: şeffaf zemin, 2px R.yazi çerçeve, koyu yazı. Basılınca opacity yerine translateY 1; disabled opacity 0.4. ActivityIndicator rengi zemine uygun.
   Girdi: 2px R.yazi çerçeve, radius 12, zemin R.kart, 17px; etiket MONO 12 kalın. Cip: 2px R.yazi çerçeve, şeffaf; secili siyah zemin + R.bg yazı. Bant: sarı zemin, radius 0, üst/alt 2px R.yazi, yazı "900".
   Gölge, gradyan, emoji, ikon yok.

2) App.js: sekme adları Gönder, Kazan, Ortak, Sahne, Ayar (id'ler aynı, yalnızca "el"in adı Kazan). Aktif sekme "900" + 3px alt çizgi; çubuk zemini R.bg, üstte 2px R.yazi. Web'de ?rol=sahne ise sekme çubuğunu gizle, StatusBar "light". URL'de rol yoksa (native'de her açılışta) ve oturumda seçim yapılmadıysa Acilis göster, sekme çubuğu gizli; seçim setRol ile.

3) Yeni src/ekranlar/Acilis.js, props { sec }. Slogan/emoji yok, sola yaslı, maxWidth 720. Üstte "Tesadüf A.Ş." 40/"900" (son nokta R.kirmizi). Etiket "BUGÜN NE YAPACAKSIN?". İki büyük Pressable (mobilde alt alta, genişte yan yana), minHeight 200, radius 14, 2px çerçeve, içerik alta yaslı:
   GÖNDER: zemin R.kart; Etiket "01 GÖNDER"; "Gönder" 48/"900"; "Birine tesadüf gönder. 99 TL'den başlar." → sec("gonderen").
   KAZAN: zemin siyah, yazı R.bg, büyük kelime sarı; Etiket "02 KAZAN"; "Kazan"; "Görev al, yap, kanıtını yolla. Görev başı 50 TL." → sec("el").
   Altta Etiket "PARA BU GECE GERÇEK DEĞİL".

4) Ayar.js: mevcut kartların üstüne "Operatör onayı" kartı. usePoll(() => sahne(), 2000); siparişlerin görevlerinden durum "elle_onay_bekliyor" olanları listele (sipariş id, jestAd, nokta). Düğme: jestAd Alkış/Şarkı ise "Tanık onayı", değilse "Elle onayla" → gorevDurum(g.id, "elle_onay"), sonra yenile; hata Hata ile. Boşsa "Onay bekleyen görev yok." Sahnede operatörün ikinci sekmesinde (?rol=ayar) açık duracak.

Bitince: npx expo export -p web --output-dir /tmp/tesaduf-koordinator hatasız; ?rol=gonderen, ?rol=el&id=E1, ?rol=sahne ve parametresiz açılışın 390x844 görüntüsü; mevcut prop'larla (Kart renk, Btn tur="mavi") kırılma yok; eklenen metinlerde emoji, ✓, uzun tire, orta nokta, ünlem yok; API.md "Ortak UI"ya MONO ve Etiket ekle; değişen dosyaları raporla.
```
