import React, { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import * as Location from "expo-location";
import { buradayim, elGetir, elListesi, tl, usePoll } from "../api";
import { Ekran, B, Y, Btn, R } from "../ui";
import Gorev from "./el/Gorev";
import Kayit from "./el/Kayit";
import { kapali, useIslem, IslemHatasi } from "./el/ortak";

async function konumAl() {
  try {
    const izin = await Location.requestForegroundPermissionsAsync();
    if (!izin.granted) return null;
    const { coords } = await Location.getCurrentPositionAsync({});
    return { lat: coords.latitude, lng: coords.longitude };
  } catch { return null; }
}

function Panel({ id, cik }) {
  const { veri, hata, yenile } = usePoll(() => elGetir(id), 2000, [id]);
  const islem = useIslem();
  const [sonuc, setSonuc] = useState("");
  const el = veri?.el;
  function yoklama() {
    islem.calistir("yoklama", async () => {
      const burada = !el.burada;
      const konum = burada ? await konumAl() : null;
      const yanit = await buradayim(id, konum, burada);
      setSonuc(!burada ? "" : !konum ? "Konumsuz" : yanit.el.konumDogrulandi
        ? "Konum doğrulandı" : "Noktaya " + yanit.el.mesafe + " m");
      await yenile();
    });
  }
  return <Ekran baslik={el?.ad || "El paneli"} alt={el?.nokta} sag={<Btn title="Çık" tur="acik" onPress={cik} disabled={!!islem.mesgul} />}>
    <IslemHatasi hata={hata} />
    {!el && !hata && <ActivityIndicator />}
    {el && <>
      <View style={{ marginBottom: 24 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 20 }}>
          <B>Puan {el.puan}</B>
          <B>Cüzdan {tl(el.cuzdan)}</B>
        </View>
        <Y soluk>{el.takvim}</Y>
        <Btn title={el.burada ? "Noktadan ayrıl" : "Buradayım"} tur={el.burada ? "yesil" : "ana"}
          yukleniyor={!!islem.mesgul} onPress={yoklama} />
        {el.burada && <Y>{sonuc || (el.konumDogrulandi ? "Konum doğrulandı" : "Noktadasın")}</Y>}
        <IslemHatasi hata={islem.hata} />
      </View>
      <B>Görevlerim</B>
      {!veri.gorevler.length && <Y soluk>Görev yok.</Y>}
      {[...veri.gorevler].sort((a, b) => Number(kapali(a.durum)) - Number(kapali(b.durum)))
        .map(g => <Gorev key={g.id} g={g} yenile={yenile} />)}
    </>}
  </Ekran>;
}

function Giris({ sec, kaydol }) {
  const { veri, hata } = usePoll(elListesi, 5000, []);
  return <Ekran baslik="El seç">
    <Btn title="Kaydol" onPress={kaydol} />
    <IslemHatasi hata={hata} />
    {!veri && !hata && <ActivityIndicator />}
    {veri?.eller.map(e => <View key={e.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: R.cizgi }}>
      <B>{e.ad}</B>
      <Y>{e.tip}, {e.nokta}</Y>
      <Btn title={e.ad + " olarak gir"} tur="acik" onPress={() => sec(e.id)} />
    </View>)}
  </Ekran>;
}

export default function El({ baslangic, rolDegistir }) {
  const [id, setId] = useState(baslangic?.id || "");
  const [kayit, setKayit] = useState(false);
  const sec = (elId) => { setKayit(false); setId(elId); };
  if (id) return <Panel key={id} id={id} cik={() => setId("")} />;
  if (kayit) return <Kayit sec={sec} geri={() => setKayit(false)} />;
  return <Giris sec={sec} kaydol={() => setKayit(true)} />;
}
