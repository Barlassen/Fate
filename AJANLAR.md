# Ajan yönetimi — Tesadüf A.Ş. uygulaması (Android + web, Expo SDK 58)

Proje: `/Users/oktay/Downloads/tesaduf-app` · Sözleşme: `API.md` · Ürün kararları: `/Users/oktay/Downloads/Tesadüf-A-Ş-.md` (en üstteki "Ek karar" bölümü geçerli).

## Ajanlar
| Ajan | Sağlayıcı / model | İş | Sahip olduğu dosyalar |
|---|---|---|---|
| Koordinatör | Claude Oktay · Opus 5.5 | Sözleşme, ortak dosyalar, birleştirme | `App.js`, `src/api.js`, `src/ui.js`, `src/ekranlar/Ayar.js`, `API.md`, `AJANLAR.md`, `package.json` |
| Emre-1 | ChatGPT Emre · gpt-6.2-astra | Gönderen uygulaması | `src/ekranlar/Gonderen.js`, `src/ekranlar/gonderen/*` |
| Emre-2 | ChatGPT Emre · gpt-6.2-astra | El + suç ortağı uygulaması | `src/ekranlar/El.js`, `src/ekranlar/SucOrtagi.js`, `src/ekranlar/el/*` |
| Oktay-B | Claude Oktay · Opus 5.5 high | Sahne/kasa ekranı + sunucu testleri (basit iş) | `src/ekranlar/Sahne.js`, `server/server.js` (yalnızca hata düzeltme), `server/test.sh` |
| Ysf | Claude Ysf · Opus 5.5 high | Çalıştırma rehberi, uygulama ayarları, paketleme kontrolü (basit iş) | `CALISTIR.md`, `app.json`, `server/package.json` |

## Kurallar
1. Yalnızca kendi dosyalarına yaz. Ortak dosyada değişiklik gerekiyorsa yapma; raporunda "koordinatöre istek" diye yaz.
2. Sunucuya doğrudan `fetch` yok; `src/api.js` fonksiyonları. UI parçaları `src/ui.js`'ten.
3. Yeni paket kurma (`npm install`, `npx expo install`) yok; gerekiyorsa raporda iste. Kurulu olanlar: expo-image-picker, expo-location, expo-constants, expo-status-bar, react-native-web.
4. Port 3000 ve 8081'i kullanma (koordinatörün). Test için sunucuyu `PORT=31xx node server/server.js` ile kendi portunda aç, işin bitince kapat.
5. Bitince kontrol: `npx expo export -p web --output-dir /tmp/tesaduf-<adın>` hatasız bitmeli (diğer ajanların yarım dosyaları yüzünden hata alırsan yalnızca kendi dosyandaki hataları düzelt, kalanını raporla).
6. Türkçe arayüz, telefon dikey ekran öncelikli, web'de de çalışmalı (`Platform.OS === "web"` farklarına dikkat).
7. Sırlar (API anahtarı) koda ya da dosyaya yazılmaz.

## Saatler
19:30 ilk birleştirme · 20:00 prova · 20:30 kod dondurma.
