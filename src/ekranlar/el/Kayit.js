import React, { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { noktalar, elKayit, usePoll } from "../../api";
import { Ekran, B, Btn, Girdi, Cip } from "../../ui";
import { useIslem, IslemHatasi } from "./ortak";

function Secimler({ baslik, children }) {
  return <View style={{ marginBottom: 10 }}>
    <B>{baslik}</B>
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{children}</View>
  </View>;
}

export default function Kayit({ sec, geri }) {
  const { veri, hata } = usePoll(noktalar, 30000, []);
  const islem = useIslem();
  const [ad, setAd] = useState("");
  const [tip, setTip] = useState("barista");
  const [nokta, setNokta] = useState("");
  const [jestler, setJestler] = useState([]);
  const [takvim, setTakvim] = useState("");
  const [sarkilar, setSarkilar] = useState("");
  const kaydet = () => islem.calistir("kayit", async () => {
    const n = veri.noktalar.find(p => p.ad === nokta.trim());
    const sonuc = await elKayit({
      ad: ad.trim(), tip, nokta: n ? { ad: n.ad, lat: n.lat, lng: n.lng, x: n.x, y: n.y } : { ad: nokta.trim() },
      jestler, takvim: takvim.trim(),
      repertuvar: tip === "müzisyen" ? sarkilar.split(",").map(s => s.trim()).filter(Boolean) : [],
    });
    sec(sonuc.el.id);
  });
  return <Ekran baslik="El kaydı" sag={<Btn title="Geri" tur="acik" disabled={!!islem.mesgul} onPress={geri} />}>
    <View>
      <Girdi etiket="Adın" value={ad} onChangeText={setAd} maxLength={30} />
      <Secimler baslik="El tipi">
        {["barista", "kantin", "müzisyen", "gezen"].map(t => <Cip key={t} title={t} secili={t === tip} onPress={() => setTip(t)} />)}
      </Secimler>
      <Secimler baslik="Nokta seç">
        {veri?.noktalar.map(n => <Cip key={n.ad} title={n.ad} secili={nokta === n.ad} onPress={() => setNokta(n.ad)} />)}
      </Secimler>
      <Girdi etiket="Nokta adı" placeholder="Seç veya yeni bir nokta yaz" value={nokta} onChangeText={setNokta} />
      <Secimler baslik="Yapabildiğin jestler">
        {Object.entries(veri?.jestAd || {}).map(([k, v]) => <Cip key={k} title={v} secili={jestler.includes(k)}
          onPress={() => setJestler(js => js.includes(k) ? js.filter(j => j !== k) : [...js, k])} />)}
      </Secimler>
      <Girdi etiket="Takvim" placeholder="Cmt-Paz 14:00-18:00" value={takvim} onChangeText={setTakvim} />
      {tip === "müzisyen" && <Girdi etiket="Repertuvar (virgülle ayır)" value={sarkilar} onChangeText={setSarkilar} />}
      {!veri && !hata && <ActivityIndicator />}
      <IslemHatasi hata={islem.hata || hata} />
      <Btn title="Kaydol" onPress={kaydet} yukleniyor={!!islem.mesgul}
        disabled={!ad.trim() || !nokta.trim() || !jestler.length || !takvim.trim()} />
    </View>
  </Ekran>;
}
