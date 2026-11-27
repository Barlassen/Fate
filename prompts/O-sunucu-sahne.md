# O: Sunucu düzeltmeleri + sahne ekranı (Oktay-B)

> **Dosyalar:** `server/server.js`, `server/test.sh`, `src/ekranlar/Sahne.js`
> **Birlikte birleştirilecek:** K'nın Ayar'daki operatör onay bölümü (bkz. `00-OKU-BENI.md`)
> **Denenmedi.**

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
AJANLAR.md ve STIL.md'yi oku ve uy. Yalnızca server/server.js, server/test.sh ve src/ekranlar/Sahne.js'e dokun. Port 3000 ve 8081'i kullanma; test için PORT=31xx. Yeni paket kurma.

server.js'te istediğim değişiklikler "hata düzeltme" niteliğinde: şu an kanıt onaylanmadan ele ödeme yapılabiliyor ve sahne ekranı, operatörün vermediği onayları "operatör onayı" diye gösteriyor. Sunumda "yapay zekâ karar verir, defter izin verir; kanıtı olmayan işe ödeme yapılamaz" diyeceğiz; kod bunu doğru kılmalı.

## A) server/server.js

1) Kanıtsız ödeme yok. POST /api/gorev/:id/durum içinde durum "teslim" ise ve g.durum "onaylandi" değilse: [400, { hata: "Önce kanıt onaylanmalı." }] dön; hiçbir şey değişmesin. ("istemedi" ve "gelmedi" bu kuraldan etkilenmez.)

2) "Yaptım" kendini onaylamasın. durum "yaptim" geldiğinde görevi onaylama; g.durum = "elle_onay_bekliyor", g.aiKarar = "Fotoğrafsız jest. Operatör onayı bekleniyor.", olay: `${g.id}: el yaptım dedi, operatör onayı bekleniyor`. onayTuru'na dokunma.

3) Elle onay yalnızca bekleyen göreve ve doğru etiketle. durum "elle_onay" yalnızca g.durum "elle_onay_bekliyor" iken kabul edilir; değilse [400, { hata: "Bu görev operatör onayı beklemiyor." }]. Onayda:
   g.onayTuru = ["alkis", "sarki"].includes(g.jest) ? "tanık onayı (operatör)" : "elle onay (operatör)".
   (Bu çağrıyı artık yalnızca Ayar ekranındaki operatör bölümü yapacak; El ekranından kaldırılıyor.)

4) Defter denge kontrolü. kasa() fonksiyonunu, sonucuna denge alanı ekleyecek şekilde genişlet. Mevcut alanların hepsi aynı kalır. Önerilen kod (mevcut defter işaretlerine göre: SİPARİŞ +, ŞİRKET +, EL / BEKLEME / İADE / KOMİSYON −):

   function dengeKontrol(emanette) {
     const hatalar = [];
     for (const s of Object.values(S.siparisler)) {
       if (s.durum !== "kabul" && s.durum !== "bitti") continue;
       const sat = S.defter.filter((d) => d.siparisId === s.id);
       const top = (turler) => sat.filter((d) => turler.includes(d.tur)).reduce((a, d) => a + d.tutar, 0);
       const giren = top(["SİPARİŞ"]);
       const dagitilan = -top(["EL", "BEKLEME", "İADE"]) + top(["ŞİRKET"]);
       if (dagitilan > giren) hatalar.push(`${s.id}: dağıtılan, girenden fazla`);
       if (s.durum === "bitti" && dagitilan !== giren) hatalar.push(`${s.id}: bitti ama dağıtılan girene eşit değil`);
     }
     const cuzdan = Object.values(S.eller).reduce((a, e) => a + (e.cuzdan || 0), 0);
     const odenen = -S.defter.filter((d) => d.tur === "EL" || d.tur === "BEKLEME").reduce((a, d) => a + d.tutar, 0);
     if (cuzdan !== odenen) hatalar.push("Ellerin cüzdan toplamı, deftere yazılan ödemeye eşit değil");
     if (emanette < 0) hatalar.push("Emanet eksiye düştü");
     return { tamam: hatalar.length === 0, hatalar };
   }
   kasa() içinde: hesaplanan nesneye denge: dengeKontrol(emanette) ekle.
   Ödeme yapan durumlarda ("teslim", "istemedi", "gelmedi") gorevKapat'tan ÖNCE: kasa().denge.tamam değilse [409, { hata: "Defter dengesiz, ödemeler durdu." }] dön ve olay("Defter dengesiz, ödemeler durdu.", "ret") yaz.

5) Aynı kanıt fotoğrafı iki kez kullanılamaz. POST /api/gorev/:id/kanit içinde fotoKaydet'ten ÖNCE: base64'ün data: önekini temizle, Buffer'a çevir, sha256 özetini al. S.kanitOzet ||= {} (bos() içine de kanitOzet: {} ekle, Sıfırla'da temizlensin). Özet BAŞKA bir göreve aitse: [400, { hata: "Bu fotoğraf daha önce kullanıldı. Yeni bir fotoğraf çek." }] dön ve olay(`${g.id}: başka görevin kanıt fotoğrafı gönderildi, reddedildi`, "ret") yaz. Aynı göreve aitse (yeniden gönderim) reddetme. Yoksa özeti görev id'siyle kaydet, akışa devam et.

6) STIL.md: ekranda görünen metinlerde ok ve orta nokta kullanma.
   - defter("SİPARİŞ", …) açıklaması: `${id} ${sip.gonderen}, ${sip.hedefAd} için`
   - defter("EL", …) teslim açıklaması: `${g.id} ${JEST_AD[g.jest]}, ${el?.ad}`
   - yedek ele_tanima: .join(" · ") yerine .join(", ")
   Konsol satırlarına ve yorumlara dokunma.

Modelin tutar belirleyememesi zaten sağlanıyor (şemada tutar alanı yok); dokunma, raporda "zaten var" de.

## B) server/test.sh
Mevcut yapıyla (kontrol, api yardımcıları) şu kontrolleri ekle:
- Onaylanmamış göreve "teslim" → 400, ele ödeme yok, defter değişmedi.
- Alkış görevi: "yaptim" → durum elle_onay_bekliyor; "elle_onay" → onaylandi, onayTuru "tanık onayı (operatör)"; sonra "teslim" → ödeme var.
- Fotoğraflı görev, AI kapalı: kanıt → elle_onay_bekliyor; "elle_onay" → onayTuru "elle onay (operatör)".
- Bekleyen olmayan göreve "elle_onay" → 400.
- Aynı base64 fotoğrafı iki farklı göreve kanıt olarak gönder → ikincisi 400.
- Bütün duraklar teslim edilince /api/sahne kasa.denge.tamam == true, kasa.emanette == 0.
Testi çalıştır ve çıktıyı raporla.

## C) src/ekranlar/Sahne.js
Bu ekran projeksiyonda arka sıradan okunacak. Yalnızca okur, hiçbir şey yazmaz; bu değişmeyecek.
1) Okunabilirlik: ekranda 18px'ten küçük yazı kalmasın (olay, kaynak, defter, el satırları ve dipnot dahil); kasa büyük değerleri en az 72px (geniş ekranda).
2) Kasa bloğu, organizatörün kâğıdındaki sarı bant gibi: zemin K.vurgu, yazılar K.bg (koyu). Kenar boşluğu yok, tam genişlik.
3) Kasanın altına tek satır: kasa.denge varsa ve tamam ise "Defter dengede."; tamam değilse K.kirmizi ile "Defter dengesiz, ödemeler durdu." ve altında ilk hata. kasa.denge yoksa bu satır hiç görünmez. Onay işareti ya da emoji kullanma (STIL.md).
4) Görev satırında durum "elle_onay_bekliyor" ise etiket "Operatör onayı bekleniyor". onayTuru metni olduğu gibi gösterilmeye devam eder (sunucu artık doğru etiket yazıyor).
5) Gün sonu kartı (kartBant): üstte küçük, büyük harfli "GÜN SONU KARTI" etiketi; kart metni geniş ekranda en az 44px. "Sen kime göndereceksin?" kalır.
6) Etiketler için ui.js'te MONO ya da Etiket dışa aktarılıyorsa onu kullan; yoksa bu dosyada yerel olarak tanımla:
   const MONO = Platform.select({ web: "ui-monospace, Menlo, Consolas, monospace", ios: "Menlo", default: "monospace" });
   Bölüm başlıkları ("Siparişler", "Olaylar", "Eller", "Defter") MONO, büyük harf yazılmış metin, letterSpacing 1.

## Bitince
- npx expo export -p web --output-dir /tmp/tesaduf-oktayb hatasız bitmeli.
- Sunucuyu PORT=31xx ile aç, web'de ?rol=sahne&sunucu=http://localhost:31xx sayfasını 1920x1080'de aç; boş, siparişli ve kart açılmış hâllerin ekran görüntüsünü al.
- STIL.md kontrolü: değiştirdiğin metinlerde emoji, ✓, uzun tire, orta nokta, ünlem yok.
- Değiştirdiğin dosyaları ve test sonucunu raporla.
```
