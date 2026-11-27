#!/usr/bin/env bash
# Tesadüf A.Ş. — sunucu uçtan uca testi (sahibi: Oktay-B)
# Kullanım:  bash server/test.sh        (PORT=3103 varsayılan; 3000/8081'e dokunmaz)
# - Mevcut server/veri.json'u yedekler, test boş (tohum) veriyle koşar, sonunda yedeği geri koyar.
# - Testin oluşturduğu fotoğrafları siler, sunucuyu kapatır.
# - API anahtarı KAPALI çalışır (yedek kurallar) ki sonuç deterministik olsun.
set -u
cd "$(dirname "$0")"
PORT="${PORT:-3103}"
case "$PORT" in 3000|8081|8095) echo "3000/8081/8095 kullanma"; exit 2;; esac
PORT_EN="${PORT_EN:-3104}"
case "$PORT_EN" in 3000|8081|8095|"$PORT") echo "PORT_EN 3000/8081/8095 ya da PORT olamaz"; exit 2;; esac
URL_EN="http://localhost:$PORT_EN"
URL="http://localhost:$PORT"
TMP="$(mktemp -d)"
GECTI=0; KALDI=0
command -v jq >/dev/null || { echo "jq gerekli"; exit 2; }

# ---- hazırlık ----
# Diğer ajanların sunucuları (ör. 31xx) aynı server/veri.json ve server/fotolar'ı kullanıyor olabilir.
# Bu yüzden test sunucunun GEÇİCİ BİR KOPYASINDA koşar: kendi veri.json'u ve fotolar/'ı $TMP/srv altında olur.
# Yine de güvenlik için mevcut server/veri.json yedeklenir; test sonunda kaybolmuş/bozulmuşsa geri konur.
YEDEK=""
if [ -f veri.json ]; then YEDEK="$TMP/veri.json.yedek"; cp veri.json "$YEDEK"; fi
mkdir -p "$TMP/srv"
cp server.js package.json "$TMP/srv/"
cp -R panel "$TMP/srv/panel"
ln -s "$PWD/node_modules" "$TMP/srv/node_modules"
SPID=""; SPID_EN=""

temizle() {
  [ -n "$SPID" ] && kill "$SPID" 2>/dev/null && wait "$SPID" 2>/dev/null
  [ -n "$SPID_EN" ] && kill "$SPID_EN" 2>/dev/null && wait "$SPID_EN" 2>/dev/null
  if [ -n "$YEDEK" ] && ! jq -e . veri.json >/dev/null 2>&1; then cp "$YEDEK" veri.json; echo "(server/veri.json yedekten geri kondu)"; fi
  rm -rf "$TMP"   # test veri.json'u + test fotoğrafları burada
}
trap temizle EXIT

ok()   { GECTI=$((GECTI+1)); echo "  ✓ $1"; }
olmadi() { KALDI=$((KALDI+1)); echo "  ✗ $1"; [ -n "${2:-}" ] && echo "      → $2"; }
# kontrol "açıklama" <koşul komutu...>
kontrol() { local ad="$1"; shift; if "$@" >/dev/null 2>&1; then ok "$ad"; else olmadi "$ad" "$(head -c 300 "$TMP/out")"; fi; }
# api YÖNTEM YOL [GÖVDE-DOSYASI|JSON] → çıktı $TMP/out, durum kodu $KOD
api() {
  local veri=()
  if [ -n "${3:-}" ]; then if [ -f "$3" ]; then veri=(--data-binary "@$3"); else veri=(--data-binary "$3"); fi; fi
  KOD=$(curl -s -o "$TMP/out" -w '%{http_code}' -X "$1" -H 'content-type: application/json' ${veri[@]+"${veri[@]}"} "$URL$2")
}
j() { jq -e "$@" "$TMP/out"; }   # j '<ifade>' → doğruysa 0

# ---- küçük geçerli JPEG üret (sips → yoksa python ile BMP→sips yok → sabit) ----
python3 - "$TMP/k.bmp" <<'EOF'
import struct, sys
w, h = 8, 8
row = b"".join(bytes((40, 180, 230)) for _ in range(w)) + b"\0" * ((4 - (w * 3) % 4) % 4)
px = row * h
hdr = b"BM" + struct.pack("<IHHI", 54 + len(px), 0, 0, 54) + struct.pack("<IiiHHIIiiII", 40, w, h, 1, 24, 0, len(px), 2835, 2835, 0, 0)
open(sys.argv[1], "wb").write(hdr + px)
EOF
if command -v sips >/dev/null && sips -s format jpeg "$TMP/k.bmp" --out "$TMP/k.jpg" >/dev/null 2>&1; then
  FOTO=$(base64 < "$TMP/k.jpg" | tr -d '\n')
else
  FOTO="/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
fi
[ "$(printf %s "$FOTO" | base64 -d 2>/dev/null | head -c 2 | xxd -p)" = "ffd8" ] && echo "Test JPEG hazır (${#FOTO} karakter base64)" || echo "Uyarı: JPEG başlığı yok"

# ---- sunucuyu başlat (AI kapalı, Türkçe metinler: aşağıdaki kontroller Türkçe metinlere bakar) ----
export DIL=tr SIM=0
env -u ANTHROPIC_API_KEY DIL=tr SIM=0 PORT="$PORT" node "$TMP/srv/server.js" > "$TMP/sunucu.log" 2>&1 &
SPID=$!
for _ in $(seq 1 40); do curl -s "$URL/api/saglik" >/dev/null 2>&1 && break; sleep 0.25; done
curl -s "$URL/api/saglik" >/dev/null 2>&1 || { echo "Sunucu açılmadı:"; cat "$TMP/sunucu.log"; exit 1; }
echo "Test sunucusu: $URL (yalıtılmış kopya, AI kapalı)"

echo "1) Sağlık"
api GET /api/saglik
kontrol "saglik 200 + ok:true" j '.ok == true'
echo "   ai=$(jq -c .ai "$TMP/out") model=$(jq -r .model "$TMP/out")"

echo "2) Noktalar"
api GET /api/noktalar
kontrol "6 nokta, fiyat 1→9900 3→29900" j '(.noktalar|length)==6 and .fiyatlar["1"]==9900 and .fiyatlar["3"]==29900'
kontrol "gizlilik: noktalarda el adı yok" j '[.noktalar[].eller[] | has("ad")] | any | not'
kontrol "jestAd sözlüğü dolu" j '.jestAd.notlu_bardak == "Notlu bardak"'

echo "3) Anonim sipariş → ret"
api POST /api/siparis '{"gonderen":"Gizli","hedefAd":"Elif","anonim":true,"duraklar":[{"elId":"E1","jest":"notlu_bardak","tur":"dogal","dilim":"19:00-19:20"}]}'
kontrol "durum reddedildi" j '.siparis.durum == "reddedildi"'
kontrol "kaynak kural + gerekçe dolu" j '.siparis.kaynak == "kural" and (.siparis.gerekce|length) > 5'
api GET /api/sahne
kontrol "reddedilen sipariş kasaya girmedi" j '.kasa.giren == 0'

echo "4) Eksik alan → 400"
api POST /api/siparis '{"gonderen":"","hedefAd":"Elif","duraklar":[]}'
kontrol "400 + hata metni" test "$KOD" = 400 -a -n "$(jq -r .hata "$TMP/out")"

echo "5) Normal 3 duraklı sipariş (suç ortaklı)"
cat > "$TMP/sip.json" <<EOF
{"gonderen":"Oktaytest","hedefAd":"Elif","hedefTel":"5559998877","iliski":"partner","ton":"sıcak","anonim":false,
 "notlar":"latte sever, çok sevimli","sucOrtagi":true,
 "tanima":{"saat":"19:10","kiyafet":"sarı atkı","aliskanlik":"latte söyler","not":"utangaç"},
 "foto":"$FOTO",
 "duraklar":[
  {"elId":"E1","jest":"notlu_bardak","tur":"dogal","dilim":"19:00-19:20"},
  {"elId":"E5","jest":"iltifat_karti","tur":"dogal","dilim":"19:20-19:40"},
  {"elId":"E4","jest":"sarki","tur":"ortak","dilim":"19:40-20:00","sarki":"Duman - Bu Akşam","ozelSarki":false}]}
EOF
api POST /api/siparis "$TMP/sip.json"
kontrol "durum kabul" j '.siparis.durum == "kabul"'
kontrol "fiyat 29900" j '.siparis.fiyat == 29900'
kontrol "3 görev + 4 haneli ortakKod" j '(.siparis.gorevler|length)==3 and (.siparis.ortakKod|test("^[0-9]{4}$"))'
SID=$(jq -r .siparis.id "$TMP/out"); KODU=$(jq -r .siparis.ortakKod "$TMP/out")
G1=$(jq -r '.siparis.gorevler[0]' "$TMP/out"); G2=$(jq -r '.siparis.gorevler[1]' "$TMP/out"); G3=$(jq -r '.siparis.gorevler[2]' "$TMP/out")
echo "   sipariş=$SID kod=$KODU görevler=$G1,$G2,$G3 kaynak=$(jq -r .siparis.kaynak "$TMP/out")"
api GET "/api/siparis/$SID"
kontrol "siparisDurum: 0/3 ulaştı, sucOrtagi true" j '.siparis.ulasti==0 and .siparis.toplam==3 and .siparis.sucOrtagi==true'
api GET /api/sahne
kontrol "sahnede hedef/gönderen maskeli" j '.siparisler[0].hedefMaske=="████" and .siparisler[0].gonderen=="████" and .siparisler[0].kart==null'

echo "5b) Teklif akışı: görevler önce ele teklif edilir, el kabul eder"
kontrol "3 görev de teklif durumunda" j '[.siparisler[0].gorevler[].durum] == ["teklif","teklif","teklif"]'
kontrol "sahne: teklifKalanSn 1-60, teklif edilen elin adı ve noktası var" j '.siparisler[0].gorevler | all(.teklifKalanSn > 0 and .teklifKalanSn <= 60 and (.elAd|length)>0 and (.nokta|length)>0)'
kontrol "sahne: ellerde nokta alanı var" j '.eller | all(.nokta != null)'
api GET /api/el/E1
kontrol "el ekranında teklif + kalan saniye" j --arg g "$G1" '(.gorevler[]|select(.id==$g)) | .durum=="teklif" and .teklifKalanSn > 0'
for G in "$G1" "$G2" "$G3"; do
  api POST "/api/gorev/$G/kabul" '{}'
  kontrol "$G teklifKabul → atandi" j '.gorev.durum=="atandi" and .gorev.teklifKalanSn==null'
done
api POST "/api/gorev/$G1/kabul" '{}'
kontrol "atanmış göreve tekrar kabul → 400" test "$KOD" = 400
api POST "/api/gorev/$G1/reddet" '{}'
kontrol "atanmış göreve ret → 400" test "$KOD" = 400
api POST "/api/gorev/G999/kabul" '{}'
kontrol "olmayan göreve kabul → 404" test "$KOD" = 404

echo "6) Yanlış ret yok (Alex / 'sevimli' kelimeleri)"
api POST /api/siparis '{"gonderen":"Alex","hedefAd":"Sevil","notlar":"çok sevimli biri, kafede ders çalışır","duraklar":[{"elId":"E2","jest":"ikram","tur":"dogal","dilim":"15:00-15:20"}]}'
kontrol "kabul (kural motoru 'evi'/'ex' alt dizgisine takılmadı)" j '.siparis.durum == "kabul"'
SID2=$(jq -r .siparis.id "$TMP/out")
G4=$(jq -r '.siparis.gorevler[0]' "$TMP/out")

echo "6b) El teklifi reddeder → görev başka ele teklif edilir"
api GET /api/sahne
kontrol "$G4 önce Selin'e (E2) teklif" j --arg g "$G4" '[.siparisler[].gorevler[]|select(.id==$g)][0] | .durum=="teklif" and .elId=="E2"'
api POST "/api/gorev/$G4/reddet" '{}'
kontrol "reddet → ok" j '.ok==true'
api GET /api/sahne
kontrol "$G4 başka ele (aynı noktadaki Barış, E1) teklif edildi, süre yenilendi" j --arg g "$G4" '[.siparisler[].gorevler[]|select(.id==$g)][0] | .durum=="teklif" and .elId=="E1" and .elAd=="Barış" and .denenen==2 and .teklifKalanSn > 50'
kontrol "olay akışında devir kaydı" j --arg g "$G4" '[.olaylar[].metin] | any(startswith($g + ": tesadüfçü reddetti"))'
api GET /api/el/E2
kontrol "reddeden elin listesinde görev yok" j --arg g "$G4" '[.gorevler[].id] | index($g) == null'
api GET /api/el/E1
kontrol "yeni elin listesinde teklif olarak var" j --arg g "$G4" '(.gorevler[]|select(.id==$g)).durum=="teklif"'
api POST "/api/gorev/$G4/kabul" '{}'
kontrol "yeni el kabul etti → atandi" j '.gorev.durum=="atandi"'
api POST "/api/gorev/$G4/reddet" '{}'
kontrol "kabul edilmiş göreve ret → 400" test "$KOD" = 400

echo "7) El E1 — Buradayım ve tanıma bilgisi"
api GET /api/el/E1
kontrol "önce: tanıma kilitli" j --arg g "$G1" '(.gorevler[]|select(.id==$g)) | .tanima==null and .tanimaKilitli==true'
api POST /api/el/E1/burada '{"burada":true,"lat":41.0312,"lng":29.2601}'
kontrol "konumlu: konumDogrulandi true, mesafe<200" j '.el.burada==true and .el.konumDogrulandi==true and .el.mesafe < 200'
api GET /api/el/E1
kontrol "tanıma açıldı (metin + fotoUrl + filigran)" j --arg g "$G1" '(.gorevler[]|select(.id==$g)) | .tanima.metin != null and (.tanima.fotoUrl|startswith("/foto/")) and (.tanima.filigran|length)>0 and .tanimaKilitli==false'
FURL=$(jq -r --arg g "$G1" '.gorevler[]|select(.id==$g)|.tanima.fotoUrl' "$TMP/out")
kontrol "gizlilik: elGetir'de gönderen adı yok" sh -c "! grep -q 'Oktaytest' '$TMP/out'"
kontrol "gizlilik: elGetir'de telefon yok" sh -c "! grep -q '5559998877' '$TMP/out'"
kontrol "gizlilik: elGetir'de kart metni yok" sh -c "! grep -qi 'tesadüflerin hepsi' '$TMP/out'"
FKOD=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' "$URL$FURL")
kontrol "hedef fotoğrafı sunuluyor ($FKOD)" test "${FKOD%% *}" = 200
api POST /api/el/E1/burada '{"burada":true}'
kontrol "konumsuz: burada true, konum doğrulanmadı" j '.el.burada==true and .el.konumDogrulandi==false'
api GET /api/el/E1
kontrol "konumsuz da tanıma açık (demo modu)" j --arg g "$G1" '(.gorevler[]|select(.id==$g)) | .tanima != null'
api POST /api/el/E1/burada '{"burada":false}'
api GET /api/el/E1
kontrol "ayrılınca tanıma kapandı" j --arg g "$G1" '(.gorevler[]|select(.id==$g)) | .tanima == null'
api POST /api/el/E1/burada '{"burada":true}'

echo "8) Suç ortağı"
api GET "/api/ortak/$KODU"
kontrol "ortakGetir: 3 görev, gönderen yok" j '(.siparis.gorevler|length)==3 and (has("gonderen")|not) and (.siparis|has("gonderen")|not)'
api GET /api/ortak/0000
[ "$KODU" = "0000" ] || kontrol "yanlış kod → 404" test "$KOD" = 404
api POST "/api/ortak/$KODU/sinyal" "{\"gorevId\":\"$G3\",\"sinyal\":\"geliyoruz\"}"
kontrol "geliyoruz → görev hedef_geliyor + sinyal" j '.ok==true and .gorev.durum=="hedef_geliyor" and (.gorev.sinyal|length)>0'
api POST "/api/ortak/$KODU/sinyal" "{\"gorevId\":\"$G3\",\"sinyal\":\"gecik\"}"
kontrol "ilk gecik 200, uzatildi true" j '.gorev.uzatildi==true'
api POST "/api/ortak/$KODU/sinyal" "{\"gorevId\":\"$G3\",\"sinyal\":\"gecik\"}"
kontrol "ikinci gecik → 400" test "$KOD" = 400
api POST "/api/ortak/$KODU/sinyal" "{\"gorevId\":\"$G3\",\"sinyal\":\"uydurma\"}"
kontrol "geçersiz sinyal → 400" test "$KOD" = 400
api POST "/api/ortak/$KODU/sinyal" "{\"gorevId\":\"G999\",\"sinyal\":\"geliyoruz\"}"
kontrol "başka siparişin/olmayan görev → 404" test "$KOD" = 404

echo "9) Kanıt + elle onay + teslim + zincir"
api POST "/api/gorev/$G1/kanit" '{}'
kontrol "fotoğrafsız kanıt → 400" test "$KOD" = 400
api POST "/api/gorev/$G1/kanit" "{\"foto\":\"$FOTO\"}"
kontrol "AI yok → elle_onay_bekliyor" j '.gorev.durum=="elle_onay_bekliyor" and (.gorev.aiKarar|length)>0'
api POST "/api/gorev/$G1/durum" '{"durum":"elle_onay"}'
kontrol "elle_onay → onaylandi" j '.gorev.durum=="onaylandi"'
api GET /api/sahne
kontrol "sahne: onayTuru manuel onay" j --arg g "$G1" '[.siparisler[].gorevler[]|select(.id==$g)][0].onayTuru=="manuel onay (operatör)"'
api POST "/api/gorev/$G1/durum" '{"durum":"teslim"}'
kontrol "teslim" j '.gorev.durum=="teslim"'
api GET /api/el/E1
kontrol "teslim sonrası tanıma kapandı" j --arg g "$G1" '(.gorevler[]|select(.id==$g)) | .tanima==null'
kontrol "E1 cüzdan 50 TL" j '.el.cuzdan==5000'
api GET /api/el/E5
kontrol "zincir: sonraki görevde (E5) zincir sinyali" j --arg g "$G2" '(.gorevler[]|select(.id==$g)) | (.sinyal // "" | test("Zincir"))'
api POST "/api/gorev/$G1/durum" '{"durum":"teslim"}'
kontrol "çift teslim reddedilir (400)" test "$KOD" = 400
api GET /api/el/E1
kontrol "çift teslim cüzdanı şişirmedi" j '.el.cuzdan==5000'
api POST "/api/gorev/$G1/durum" '{"durum":"uydurma"}'
kontrol "geçersiz durum → 400" test "$KOD" = 400

echo "10) İkinci görevde hedef istemedi → kalan iade, kart açılır"
api POST "/api/gorev/$G2/durum" '{"durum":"istemedi"}'
kontrol "G2 istemedi" j '.gorev.durum=="istemedi"'
api GET "/api/siparis/$SID"
kontrol "sipariş bitti, kart açıldı, 1/3 ulaştı" j '.siparis.durum=="bitti" and .siparis.kartAcildi==true and .siparis.ulasti==1'
kontrol "G3 iade" j --arg g "$G3" '(.siparis.gorevler[]|select(.id==$g)).durum=="iade"'
api GET /api/sahne
kontrol "sahne: kart dolu, hedef/gönderen açıldı" j --arg s "$SID" '(.siparisler[]|select(.id==$s)) | (.kart|length)>0 and .hedefMaske=="Elif" and .gonderen=="Oktaytest"'
kontrol "olay akışında kart olayı" j '[.olaylar[].tur] | index("kart") != null'
api POST "/api/ortak/$KODU/sinyal" "{\"gorevId\":\"$G3\",\"sinyal\":\"gelmiyoruz\"}"
kontrol "kapanmış göreve 'gelmiyoruz' → 400 (çift muhasebe yok)" test "$KOD" = 400
api POST "/api/gorev/$G3/kanit" "{\"foto\":\"$FOTO\"}"
kontrol "iade görevine kanıt → 400 (yeniden açılmaz)" test "$KOD" = 400

echo "11) Kasa tutarlılığı"
# İkinci (Alex→Sevil) siparişi kapat ki tüm defter bitmiş olsun
curl -s -X POST -H 'content-type: application/json' --data '{"durum":"teslim"}' "$URL/api/gorev/$G4/durum" >/dev/null
api GET /api/sahne
jq -c .kasa "$TMP/out" | sed 's/^/   kasa: /'
kontrol "giren = 29900 + 9900" j '.kasa.giren == 39800'
kontrol "giren = ellere + iade + şirket + emanette" j '.kasa | .giren == (.ellere + .iade + .sirket + .emanette)'
kontrol "biten siparişlerde emanette 0 (kuruş yuvarlaması kaybolmuyor)" j '.kasa.emanette == 0'
kontrol "ellere = 3 × 50 TL" j '.kasa.ellere == 15000'
kontrol "komisyon teslimde yazılır, şirkete kalan eksi değil" j '.kasa.komisyon > 0 and .kasa.sirketNet >= 0'
kontrol "sirketNet = sirket − komisyon" j '.kasa | .sirketNet == (.sirket - .komisyon)'
kontrol "eller listesinde cüzdanlar toplamı = ellere" j '([.eller[].cuzdan]|add) == .kasa.ellere'
kontrol "sahne.ai alanı var" j 'has("ai")'

echo "12) Yeni el kaydı"
api POST /api/el/kayit '{"ad":"Test El","tip":"gezen","nokta":{"ad":"Ana meydan"},"jestler":["alkis"],"takvim":"Cmt 14-18"}'
kontrol "elKayit → id döner" j '.el.id | test("^E[0-9]+$")'
api GET /api/eller
kontrol "elListesi 9 el" j '(.eller|length)==9'

echo "13) Yönetim paneli"
PKOD=$(curl -s -o "$TMP/out" -w '%{http_code} %{content_type}' "$URL/panel")
kontrol "/panel 200 + text/html ($PKOD)" sh -c "[ '${PKOD%% *}' = 200 ] && echo '$PKOD' | grep -q text/html"
kontrol "panel sayfası /api/sahne'yi okuyor" grep -q '/api/sahne' "$TMP/out"
PKOD=$(curl -s -o /dev/null -w '%{http_code}' "$URL/panel/")
kontrol "/panel/ de 200" test "$PKOD" = 200
PKOD=$(curl -s -o /dev/null -w '%{http_code}' "$URL/panel/yok.html")
kontrol "olmayan panel dosyası → 404" test "$PKOD" = 404

echo "14) İngilizce sunucu (DIL=en, ayrı kopya, port $PORT_EN)"
mkdir -p "$TMP/srv_en"
cp server.js package.json "$TMP/srv_en/"
cp -R panel "$TMP/srv_en/panel"
ln -s "$PWD/node_modules" "$TMP/srv_en/node_modules"
env -u ANTHROPIC_API_KEY DIL=en SIM=0 PORT="$PORT_EN" node "$TMP/srv_en/server.js" > "$TMP/sunucu_en.log" 2>&1 &
SPID_EN=$!
for _ in $(seq 1 40); do curl -s "$URL_EN/api/saglik" >/dev/null 2>&1 && break; sleep 0.25; done
URL_TR="$URL"; URL="$URL_EN"
api GET /api/noktalar
kontrol "en: jestAd.notlu_bardak == Note on a cup" j '.jestAd.notlu_bardak == "Note on a cup"'
api POST /api/siparis '{"gonderen":"Hidden","hedefAd":"Elif","anonim":true,"duraklar":[{"elId":"E1","jest":"notlu_bardak","tur":"dogal","dilim":"19:00-19:20"}]}'
kontrol "en: anonim sipariş reddedildi, gerekçe İngilizce" j '.siparis.durum == "reddedildi" and (.siparis.gerekce|length) > 5 and (.siparis.gerekce|test("[ğüşıöçİĞÜŞÖÇ]")|not)'
api GET /api/sahne
kontrol "en: demo yüklendi olayı İngilizce" j '[.olaylar[].metin] | any(startswith("Demo data loaded"))'
URL="$URL_TR"

echo
if grep -qiE 'error|hata' "$TMP/sunucu.log"; then echo "Sunucu günlüğünde hata:"; sed 's/^/   /' "$TMP/sunucu.log" | head -20; fi
echo "SONUÇ: $GECTI ✓  /  $KALDI ✗"
[ "$KALDI" -eq 0 ]
