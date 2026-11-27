# E1: Gönderen ekranları (Emre-1)
> Dosyalar: `src/ekranlar/Gonderen.js`, `src/ekranlar/gonderen/*`. K'nın ui.js değişikliğinden sonra. En son kesilecek iş. Denenmedi.

```
AJANLAR.md ve STIL.md'ye uy. Yalnızca src/ekranlar/Gonderen.js ve src/ekranlar/gonderen/*'a dokun. Yeni paket yok. Akış, alanlar ve API çağrıları aynı kalır.

Örnek düzen: Uber müşteri uygulaması (yalnızca düzen).
1) Adım başlığı: Ekran başlığı büyük kalır; "Adım 1 / 4" yerine Etiket görünümünde "ADIM 1/4" (ui.js'te Etiket yoksa yerel tanımla: monospace, 12, kalın, harf aralığı 1).
2) Adım 1 ve 3'te Gönder/Devam düğmesinin hemen üstünde tek satır toplam: "Toplam 299 TL" (fiyat(duraklar) ile; durak yoksa gösterme).
3) Bekleme: yalnızca spinner yerine başlık "Sipariş inceleniyor", altında saniye sayan "AI karar veriyor, 7 sn" (AI 5-20 sn sürebilir). Sahte adım listesi yok.
4) Ret ekranı (sahnede projeksiyonda okunacak): gonderen/Gorunum.js Karar'da baslik "Reddedildi" ise 56/"900", R.kirmizi; gerekçe 22. Kaynak etiketi kalır.
5) Takip: ilerleme çubuğu 10px yerine 14px, siyah dolgu; gün sonu kartı sarı zeminli, 2px siyah çerçeveli, kart metni 28/"800", üstünde Etiket "GÜN SONU KARTI".
6) Harita.js: pin seçiliyken sarı, diğerleri R.kart; jest seçimleri Cip görünümünde. Başka değişiklik yok.

Bitince: npx expo export -p web --output-dir /tmp/tesaduf-emre1 hatasız; 4 adım, bekleme, ret ve takip ekran görüntüleri (390x844); eklenen metinlerde emoji, ✓, uzun tire, orta nokta, ünlem yok; değişen dosyaları raporla.
```
