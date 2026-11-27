# G6: Mod geçişi (Gönder | Kazan)

> **Dokunduğu dosyalar:** yeni `public/mod-gecis.js`; `public/siparis.html` ve `public/el.html`'e yalnızca tek bir `<script>` satırı
> **Ön koşul:** G4, G5 ve açılış sayfası (`prompts/acilis-sayfasi.md`) bitti ve commit'lendi. Bu dosyalara artık başka kimse dokunmuyor.
> **Ne zaman:** En son. Zaman yetmezse ilk kesilecek iş bu.
> **Denenmedi.**

Aşağıdaki bloğun tamamını kopyalayıp yapıştırın.

---

```
Bu depoda "Tesadüf A.Ş." hackathon demosu çalışıyor (Node.js + Express, public/ altında düz HTML + vanilla JS). Uygulamanın iki modu var ve aynı kişi ikisini de kullanabilir: GÖNDER (/siparis, açık tema) ve KAZAN (/el/:id, koyu tema). Açılış sayfası (/) ikisi arasında seçim yaptırıyor ve seçilen el numarasını localStorage'da "tesadufElId" anahtarıyla, son modu "tesadufMod" anahtarıyla saklıyor. Senden, iki ekran arasında tek dokunuşla geçiş sağlayan küçük bir anahtar istiyorum.

## Başlamadan önce
1. public/index.html, public/siparis.html ve public/el.html'i oku. localStorage anahtarlarının gerçek adlarını index.html'den doğrula. public/mod-gecis.js zaten varsa (açılış sayfası prompt'unun isteğe bağlı eki) yeniden yazma; aşağıdakilere uyup uymadığını kontrol et ve yalnızca eksikleri tamamla.
2. Yalnızca public/mod-gecis.js'i oluştur/düzenle; siparis.html ve el.html'e YALNIZCA </body>'den hemen önce şu satırı ekle: <script src="/mod-gecis.js" defer></script>. Bu iki dosyada başka hiçbir şeyi değiştirme.

## public/mod-gecis.js
- Kendi başına çalışan, bağımlılıksız bir script. Sayfanın CSS'ine dokunmaz; kendi stilini tek bir <style> etiketiyle ekler ve bütün class adlarına "mg-" öneki koyar.
- Sağ üst köşede sabit konumlu (top 12px, right 12px; iOS çentiği için env(safe-area-inset-top) eklenir), hap biçiminde iki parçalı anahtar: "GÖNDER | KAZAN". Font: "JetBrains Mono", ui-monospace, monospace; 13px; büyük harf; letter-spacing 0.08em. Yükseklik 40px, her parça en az 44px genişlik, border-radius 999px, çerçeve 2px.
- Renkler (yalnızca bunlar): #111111, #F3EFE6, #FFC400. Aktif parça dolu zemin (açık temada #111111 zemin + #F3EFE6 yazı; koyu temada #FFC400 zemin + #111111 yazı), pasif parça şeffaf. Tema, body'nin "t-koyu" class'ından anlaşılır.
- Hangi mod aktif: adres /siparis ile başlıyorsa GÖNDER, /el/ ile başlıyorsa KAZAN. Başka adreslerde (/, /sahne, /op) script hiçbir şey yapmaz.
- GÖNDER'e tıklanınca: localStorage tesadufMod = "gonder", /siparis'e git.
- KAZAN'a tıklanınca: tesadufMod = "kazan"; tesadufElId varsa /el/<id>'ye, yoksa /'e git (seçim orada yapılıyor).
- Bulunulan modun parçası tıklanamaz (aria-current="page").
- Sayfadaki mevcut üst şeritle çakışırsa (ör. el ekranındaki cüzdan hapının üstüne biniyorsa), anahtarı sayfanın en altına, ortaya al (bottom 12px). Hangisinin uygun olduğuna iki sayfanın ekran görüntüsüne bakarak karar ver ve kararını yaz.
- Klavye: iki parça da <a> ya da <button>; focus-visible için 3px #FFC400 dış çizgi.
- Animasyon yok.

## AI SLOP YASAĞI
Gradyan, blur, gölge, emoji, ikon, kayan/zıplayan animasyon, tooltip, "Switch mode" gibi İngilizce metin, yeni renk.

## Doğrulama
1. 390×844'te /siparis ve /el/1'i aç, iki görüntü al: anahtar görünüyor mu, sayfadaki hiçbir düğmenin ya da bilginin üstüne binmiyor mu?
2. /siparis → KAZAN: localStorage'da el numarası varken /el/<id>'ye, yokken /'e gidiyor mu?
3. /el/1 → GÖNDER: /siparis'e gidiyor mu?
4. /sahne ve /op'ta anahtar görünmüyor mu?
5. Konsolda hata var mı?
6. git status: yalnızca public/mod-gecis.js (yeni ya da düzenlenmiş) ve siparis.html ile el.html'deki birer satır değişmiş olmalı; git diff ile o iki satırı göster.
```
