import React, { useRef, useState } from "react";
import { ActivityIndicator, Image, Pressable, Switch, View } from "react-native";
import { siparisVer, sunucuAdresi } from "../api";
import { B, Btn, Cip, Ekran, fotoCek, Girdi, R, Y } from "../ui";
import Harita, { baglantiHatasi, satir, Sepet } from "./gonderen/Harita";
import { Bolum, Karar, Uyari } from "./gonderen/Gorunum";
import Takip from "./gonderen/Takip";

const adimlar = ["Kime?", "Durak seçimi", "Tanıma bilgisi", "Sipariş özeti"];
const bos = { gonderen: "", hedefAd: "", hedefTel: "", iliski: "arkadaş", ton: "sıcak", anonim: false, sucOrtagi: false, notlar: "" };
const alanlar = [
  ["saat", "Tahmini geliş saati", "19:10 civarı"],
  ["kiyafet", "Kıyafeti veya görünüşü", "Sarı atkı, siyah sırt çantası"],
  ["aliskanlik", "Alışkanlık", "Latte söyler"],
  ["not", "Diğer ayrıntılar", "Adını yüksek sesle söyleme"]
];
// Sekme değişince kabul edilen siparişe aynı oturumda dönebilmek için.
let sonSiparis = null;

function Secenekler({ baslik, liste, secili, sec }) {
  return <><B>{baslik}</B><View style={satir}>{liste.map(s => <Cip key={s} title={s} secili={secili === s} onPress={() => sec(s)} />)}</View></>;
}
function Kutu({ metin, deger, degistir }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: deger }} onPress={() => degistir(!deger)}
    style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 }}>
    <View style={{ width: 24, height: 24, borderWidth: 1, borderColor: R.soluk, borderRadius: 5, alignItems: "center", justifyContent: "center", backgroundColor: R.kart }}>
      {deger && <View style={{ width: 14, height: 14, borderRadius: 2, backgroundColor: R.yazi }} />}
    </View><Y style={{ flex: 1 }}>{metin}</Y>
  </Pressable>;
}

export default function Gonderen({ baslangic, rolDegistir }) {
  const [sirasi, sifirla] = useState(0);
  return <Sihirbaz key={sirasi} yeni={() => { sonSiparis = null; sifirla(s => s + 1); }} />;
}

function Sihirbaz({ yeni }) {
  const [adim, adimSec] = useState(0);
  const [form, formYaz] = useState(bos);
  const [tanima, tanimaYaz] = useState({ saat: "", kiyafet: "", aliskanlik: "", not: "" });
  const [duraklar, sepetYaz] = useState([]);
  const [foto, fotoYaz] = useState(null);
  const [onay, onayVer] = useState(false);
  const [hata, hataYaz] = useState("");
  const [bekliyor, beklet] = useState(false);
  const kilit = useRef(false);
  const [sonuc, sonucYaz] = useState(() => sonSiparis?.adres === sunucuAdresi() ? sonSiparis.karar : null);
  const alan = (ad, deger) => formYaz(f => ({ ...f, [ad]: deger }));
  function git(adim) { hataYaz(""); adimSec(adim); }
  function ileri() {
    if (adim === 0 && (!form.gonderen.trim() || !form.hedefAd.trim())) return hataYaz("Adını ve hedefin ilk adını gir.");
    if (adim === 1 && !duraklar.length) return hataYaz("Sepete en az bir durak ekle.");
    if (adim === 1 && !form.sucOrtagi && duraklar.some(d => d.tur === "ortak"))
      return hataYaz("Sepette suç ortağı gerektiren durak var. Durağı sil veya önceki adımdan suç ortağını aç.");
    if (adim === 2 && !Object.values(tanima).some(v => v.trim()) && !(foto?.base64 && onay))
      return hataYaz("En az bir tanıma alanı doldur veya paylaşımını onayladığın bir fotoğraf seç.");
    git(adim + 1);
  }
  async function fotografSec() {
    const f = await fotoCek({ kamera: false });
    if (!f) return;
    if (!f.base64) return hataYaz("Fotoğraf okunamadı. Başka bir fotoğraf seç.");
    fotoYaz(f); onayVer(false); hataYaz("");
  }
  async function gonder() {
    if (kilit.current) return;
    kilit.current = true; beklet(true); hataYaz("");
    try {
      const adres = sunucuAdresi();
      const { siparis } = await siparisVer({ ...form, gonderen: form.gonderen.trim(), hedefAd: form.hedefAd.trim(),
        tanima, ...(onay && foto && { foto: foto.base64 }),
        duraklar: duraklar.map(({ nokta, jestAd, ...d }) => d) });
      if (!siparis?.id || !["kabul", "reddedildi"].includes(siparis.durum)) throw Error("Sipariş yanıtı okunamadı.");
      const karar = { ...siparis, sucOrtagi: form.sucOrtagi };
      if (siparis.durum === "kabul") sonSiparis = { adres, karar: { id: siparis.id, durum: "kabul" } };
      sonucYaz(karar);
    } catch (e) { hataYaz("Sipariş gönderilemedi. " + e.message + ". " + baglantiHatasi); }
    finally { kilit.current = false; beklet(false); }
  }

  if (bekliyor) return <Ekran baslik="Sipariş inceleniyor"><ActivityIndicator size="large" color={R.ana} /></Ekran>;
  if (sonuc?.durum === "reddedildi") return <Ekran>
    <Karar baslik="Reddedildi" gerekce={sonuc.gerekce} kaynak={sonuc.kaynak} />
    <Btn title="Düzelt" onPress={() => { sonucYaz(null); git(0); }} /><Btn title="Yeni sipariş" tur="acik" onPress={yeni} />
  </Ekran>;
  if (sonuc) return <Takip id={sonuc.id} ilk={sonuc.gerekce ? sonuc : null} yeni={yeni} />;

  return <Ekran key={adim} baslik={adimlar[adim]} alt={`Adım ${adim + 1} / 4`}>
    {adim === 0 && <>
      <Bolum>
        <Girdi etiket="Adın (zorunlu)" value={form.gonderen} onChangeText={v => alan("gonderen", v)} />
        <Y soluk>Kart gün sonunda adınla açılır.</Y>
      </Bolum>
      <Bolum>
        <Girdi etiket="Hedefin ilk adı (zorunlu)" value={form.hedefAd} onChangeText={v => alan("hedefAd", v)} />
        <Girdi etiket="Hedefin telefonu" keyboardType="phone-pad" value={form.hedefTel} onChangeText={v => alan("hedefTel", v)} />
        <Secenekler baslik="Yakınlığınız" liste={["partner", "aile", "arkadaş", "iş arkadaşı", "diğer"]} secili={form.iliski} sec={v => alan("iliski", v)} />
        <Secenekler baslik="Jestin tonu" liste={["sıcak", "komik", "şiirsel"]} secili={form.ton} sec={v => alan("ton", v)} />
      </Bolum>
      <Bolum><View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ flex: 1 }}><B>Suç ortağım var</B><Y soluk>Hedefe eşlik edecek kişi.</Y></View>
        <Switch accessibilityLabel="Suç ortağım var" value={form.sucOrtagi} onValueChange={v => alan("sucOrtagi", v)} />
      </View><Kutu metin="Anonim kalmak istiyorum" deger={form.anonim} degistir={v => alan("anonim", v)} /></Bolum>
    </>}
    {adim === 1 && <Harita sucOrtagi={form.sucOrtagi} duraklar={duraklar} degistir={sepetYaz} />}
    {adim === 2 && <>
      <Bolum><Y>El bu bilgiyi yalnızca noktaya vardığında görür, görev bitince silinir.</Y></Bolum>
      <Bolum><B>{form.hedefAd} nasıl tanınır?</B><Y soluk>En az bir tanıma bilgisi ekle.</Y>
        {alanlar.map(([ad, etiket, ornek]) => <Girdi key={ad} etiket={etiket} placeholder={ornek} value={tanima[ad]}
          onChangeText={v => tanimaYaz(eski => ({ ...eski, [ad]: v }))} />)}
      </Bolum>
      <Bolum><B>Fotoğraf (isteğe bağlı)</B>
        {foto && <Image accessibilityLabel="Seçilen fotoğraf" source={{ uri: foto.uri }} resizeMode="contain" style={{ height: 160, width: "100%" }} />}
        <Btn title={foto ? "Fotoğrafı değiştir" : "Fotoğraf seç"} tur="acik" onPress={fotografSec} />
        {foto && <><Kutu metin="Bu kişiyi tanıyorum ve fotoğrafı paylaşma hakkım var." deger={onay} degistir={onayVer} />
          <Btn title="Fotoğrafı kaldır" tur="acik" onPress={() => { fotoYaz(null); onayVer(false); }} /></>}
      </Bolum>
    </>}
    {adim === 3 && <>
      <Bolum><B>Gönderen: {form.gonderen}</B><B>Hedef: {form.hedefAd}</B>
        <Y>Yakınlık: {form.iliski}</Y><Y>Ton: {form.ton}</Y><Y>{form.sucOrtagi ? "Suç ortağı var" : "Doğal tanıma"}</Y>
        {form.hedefTel.trim() !== "" && <Y>{form.hedefTel}</Y>}{form.anonim && <Y>Anonim kalma isteği var.</Y>}
      </Bolum><Sepet duraklar={duraklar} />
      <Bolum><B>Tanıma bilgisi</B>{alanlar.filter(([ad]) => tanima[ad].trim()).map(([ad, etiket]) => <Y key={ad}>{etiket}: {tanima[ad]}</Y>)}
        {foto && <Y>{onay ? "Onaylı fotoğraf eklenecek." : "Paylaşım onayı verilmedi, fotoğraf gönderilmeyecek."}</Y>}
      </Bolum><Bolum><Girdi etiket="Sipariş notu (isteğe bağlı)" multiline value={form.notlar} onChangeText={v => alan("notlar", v)} /></Bolum>
    </>}
    <Uyari metin={hata} />
    <Btn title={adim === 3 ? "Gönder" : "Devam"} onPress={adim === 3 ? gonder : ileri} />
    {adim > 0 && <Btn title="Geri" tur="acik" onPress={() => git(adim - 1)} />}
  </Ekran>;
}
