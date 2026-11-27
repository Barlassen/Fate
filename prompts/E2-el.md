# E2: El ekranı, Uber Driver düzeni (Emre-2)
> Dosyalar: `src/ekranlar/El.js`, `src/ekranlar/el/*`, `src/ekranlar/SucOrtagi.js`. K'nın ui.js değişikliğinden sonra en iyi sonucu verir. Denenmedi.

```
AJANLAR.md ve STIL.md'ye uy. Yalnızca src/ekranlar/El.js, src/ekranlar/el/* ve src/ekranlar/SucOrtagi.js'e dokun. Yeni paket yok. API çağrıları ve akış aynı kalır; yalnızca düzen ve iki davranış değişir.

Örnek düzen: Uber Driver (logo, ikon, renk değil; yalnızca düzen). Tek elle, sahne gerginliğinde kullanılacak.

1) Operatör onayı. Sunucu artık "Yaptım" ve AI kapalıyken gelen kanıtı "elle_onay_bekliyor" durumuna alıyor; onayı Ayar ekranındaki operatör verecek. src/ekranlar/Ayar.js içinde gorevDurum(..., "elle_onay") çağrısı VARSA: el/Gorev.js'teki "Elle onayla" düğmesini kaldır, yerine Y: "Operatör onayı bekleniyor." YOKSA düğmeye dokunma ve raporda belirt.
2) El.js Panel üstü: ad büyük; altında nokta Etiket gibi; Puan ve Cüzdan iki yan yana kutu (değer 28/"900"). "Buradayım" tam genişlik ana düğme; buradaysa yesil "Noktadasın" durumu ve küçük "Noktadan ayrıl" (acik).
3) el/Gorev.js aktif görev kartı, yukarıdan aşağı: sinyal Bant'ı en üstte tam genişlik; Etiket "GÖREV" + sağda ücret büyük ("+50 TL", 28/"900"); jestAd 26/"900"; nokta ve dilim Etiket satırı; tür Etiket ("DOĞAL TANIMA" / "SUÇ ORTAĞI"); metin 17; yazı varsa 2px çerçeveli kutuda Etiket "YAZILACAK" + metin 24/"800"; Tanıma; durum satırı. Ana eylem (Hedefi gördüm / Fotoğraf çek / Yaptım / Teslim ettim) kartın EN ALTINDA tam genişlik. "Hedef istemedi" ve "Hedef gelmedi" büyük gri düğmeler olarak değil, alt alta küçük metin düğmeleri (minHeight 44, altı çizili) olarak; onay soruları aynı kalır.
4) Teslim anı: bir görev "teslim"e geçince (önceki durumu useRef ile izle) Panel'de 3 saniye tam genişlik sarı alan: "+50 TL" 64/"900" ve "Cüzdan: <tl>". gelmedi ise "+20 TL". Emoji/konfeti yok.
5) İncelenirken: ActivityIndicator yanında saniye sayan "AI bakıyor, 4 sn" (dürüst sayaç).
6) SucOrtagi.js: sinyal düğmeleri ui.js görünümünü kullanır; "Geliyoruz" ana, "Geldik" yesil, diğerleri acik. Başka değişiklik yok.

Bitince: npx expo export -p web --output-dir /tmp/tesaduf-emre2 hatasız; ?rol=el&id=E1 için görev yok, görev geldi, kanıt bekliyor, teslim anı ekran görüntüleri (390x844); 360px'te taşma yok; eklenen metinlerde emoji, ✓, uzun tire, orta nokta, ünlem yok; değişen dosyaları raporla.
```
