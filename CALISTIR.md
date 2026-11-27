# Tesadüf A.Ş. çalıştırma kartı

Sırayla 1, 2, 3, 4. Bir şey bozulursa en alttaki tabloya bak.

## 1. Sahneden önce

1. Laptop ve bütün telefonlar aynı Wi-Fi'de olsun.
2. Android telefonlara Play Store'dan Expo Go kur.
3. Laptopun IP'sini öğren ve kâğıda yaz:
   ```bash
   ipconfig getifaddr en0
   ```
   Çıktı `10.200.72.73` ise sunucu adresi `http://10.200.72.73:3000` olur.

## 2. Sunucu (Terminal 1)

```bash
cd server
ANTHROPIC_API_KEY=sk-ant-... npm start
```

Ya da anahtarı bir kez dosyaya koy, sonra yalnızca `npm start` yaz. Anahtar panoda olsun. `.anahtar` dosyası .gitignore'da, git'e girmez.
```bash
cd server
pbpaste > .anahtar
npm start
```

Doğru çalışırsa ilk satırda yerel ve ağ adresi, ikinci satırda `AI: claude-opus-5-5` yazar.

- `AI: KAPALI` yazıyorsa anahtar yoktur. Sunucu yedek kurallarla çalışır, demo yine yürür. Sahnede kaynak olarak "yedek" görünür.
- Kontrol: tarayıcıda `http://localhost:3000/api/saglik` aç. `{"ok":true, ...}` dönmeli.

## 3. Uygulama (Terminal 2, proje kökünde)

```bash
npx expo start
```

- Android: Expo Go'yu aç, Scan QR code'a bas, terminaldeki QR'ı okut.
- Web: terminalde `w` tuşuna bas, ya da `npx expo start --web` çalıştır, ya da tarayıcıda `http://localhost:8081` aç.

### Rol adresleri (web, her sekme ayrı rol)

| Rol | Adres |
|---|---|
| Sahne (projeksiyon) | `http://localhost:8081/?rol=sahne` |
| Gönderen | `http://localhost:8081/?rol=gonderen` |
| El 1 | `http://localhost:8081/?rol=el&id=E1` |
| Suç ortağı | `http://localhost:8081/?rol=ortak&kod=1234` (kod siparişten gelir) |
| Ayar | `http://localhost:8081/?rol=ayar` |

Web'i başka bilgisayardan açıyorsan sunucuyu adreste ver: `http://localhost:8081/?rol=sahne&sunucu=http://10.200.72.73:3000`

Parametreler birleşir: `?rol=el&id=E2&sunucu=http://IP:3000`

Telefonda (Expo Go) rolü alttaki sekmelerden seç.

## 4. Bağlanmazsa (sırayla dene)

1. Ayar sekmesinde sunucu adresine `http://<laptop IP>:3000` yaz. "Bağlandı" yazısı çıkmalı.
2. Telefonun tarayıcısında `http://<laptop IP>:3000/api/saglik` aç. Açılmıyorsa sorun ağdadır.
   - macOS güvenlik duvarı: Sistem Ayarları > Ağ > Güvenlik Duvarı > Seçenekler. node için gelen bağlantılara izin ver. İlk `npm start`'ta pencere çıkarsa İzin Ver'e bas.
   - Kampüs Wi-Fi'si cihazları birbirinden yalıtıyor olabilir. Bu sık olur. Bir telefonda hotspot aç, laptopu ve diğer telefonları ona bağla. `ipconfig getifaddr en0` ile yeni IP'yi al, Expo'yu yeniden başlat.
3. QR okunuyor ama uygulama yüklenmiyorsa: `npx expo start --tunnel`
   - Tünel yalnızca uygulamayı (Metro) taşır, sunucuyu taşımaz. Telefon sunucuya yine laptop IP'sinden erişmeli. Erişemiyorsa çözüm hotspot (madde 2).
   - Tünelde uygulama sunucu adresini kendisi bulamaz. Ayar'dan IP'yi elle yaz.

## 5. Demo akışı (5 telefon ya da sekme)

| # | Kim | Ne yapar |
|---|---|---|
| 0 | Sahne | Projeksiyonda `?rol=sahne` açık. Kasa ve olay akışı görünür. |
| 1 | Gönderen | Önce anonim işaretli sipariş gönder. AI reddeder, ret sahnede görünür. |
| 2 | Gönderen | Anonimi kapat, gerçek sipariş gönder. Kabul edilir. 4 haneli suç ortağı kodunu not et. |
| 3 | El telefonları | El'i seç (E1, E2 ...), Buradayım'a bas, konum izni ver. Tanıma bilgisi açılır. |
| 4 | Suç ortağı | Kodu gir, Geliyoruz'a bas. El'de uyarı bandı çıkar, telefon titrer. |
| 5 | El | Jesti yap, kanıt fotoğrafı çek. AI onaylar. |
| 6 | El | Teslim'e bas. Son durak bitince kart açılır, sahnede de görünür. |

Demoyu sıfırla: Ayar > Sıfırla. Her provadan ve sahneden önce yap.

## 6. Sorun giderme

| Belirti | Çözüm |
|---|---|
| Beyaz ekran | Metro terminalinde kırmızı hata var mı bak. Telefonu salla, Reload'a bas. Olmazsa `npx expo start -c` ile önbelleği temizle. Web'de sayfayı yenile, tarayıcı konsoluna bak. |
| Network request failed | Sunucu açık mı (Terminal 1)? Ayar'daki adres `http://<IP>:3000` mi? `https` ya da `localhost` olmamalı. Telefon tarayıcısından `/api/saglik` açılıyor mu? Açılmıyorsa bölüm 4'e bak (güvenlik duvarı, hotspot). |
| Kamera açılmıyor | Telefon Ayarları > Uygulamalar > Expo Go > İzinler > Kamera: İzin ver. Web'de kamera yerine dosya seçici açılır, bu normal. Fotoğraf seç. |
| Konum izni | Expo Go izinlerinden Konum'u aç, telefonun GPS'i açık olsun. İzin yoksa da Buradayım çalışır, yalnızca "konum doğrulanmadı" görünür. |
| AI cevap vermiyor ya da çok bekliyor | AI 5-20 sn sürebilir, bekle. Anahtar yoksa ya da AI hata verirse sunucu yedek kurallarla devam eder, sahnede "yedek" yazar. Demo durmaz. |
| Port dolu (`EADDRINUSE :3000`) | `lsof -i :3000` ile PID'yi bul, `kill <PID>` yaz, sonra `npm start`. Metro 8081 doluysa `npx expo start` başka port önerir. Y'ye bas, web adresi de o porta geçer. |

## Kısa özet

- Terminal 1: `cd server && npm start`
- Terminal 2: `npx expo start`
- Telefon: Expo Go ile QR okut.
- Sorun: Ayar'a `http://<laptop IP>:3000` yaz.
