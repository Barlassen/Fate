import React, { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { ortakGetir, ortakSinyal, usePoll } from "../api";
import { Ekran, B, Y, Btn, Girdi, Bant, R } from "../ui";
import { kapali, durumAdi, sinyalMetni, useIslem, IslemHatasi, Onay } from "./el/ortak";

const sinyaller = [
  ["geliyoruz", "Geliyoruz (2 dk)", "ana"],
  ["geldik", "Geldik", "yesil"],
  ["gecik", "15 dk gecikiyoruz", "acik"],
  ["gelmiyoruz", "Bugün gelmiyoruz", "kirmizi"],
  ["bu_o", "Bu o", "acik"],
];

function Durak({ g, kod, yenile }) {
  const { mesgul, hata, calistir } = useIslem();
  const [onay, setOnay] = useState(false);
  const bitti = kapali(g.durum);
  const bildir = (s) => calistir(s, async () => {
    setOnay(false);
    await ortakSinyal(kod, g.id, s);
    await yenile();
  });
  if (bitti) return <Y soluk style={{ paddingVertical: 8 }}>{g.jestAd}, {durumAdi[g.durum]}</Y>;
  return <View style={{ marginBottom: 24, gap: 4 }}>
    <B>{g.jestAd}</B>
    <Y>{g.nokta}, {g.dilim}</Y>
    <Y>{durumAdi[g.durum] || g.durum}</Y>
    <Y soluk>Son sinyal: {sinyalMetni(g.sinyal) || "Henüz yok"}</Y>
    {sinyaller.map(([id, ad, tur]) => <Btn key={id} tur={tur}
      title={id === "gecik" && g.uzatildi ? "Gecikme kullanıldı" : ad}
      disabled={bitti || !!mesgul || onay || (id === "gecik" && g.uzatildi)}
      yukleniyor={mesgul === id} onPress={() => id === "gelmiyoruz" ? setOnay(true) : bildir(id)} />)}
    {onay && !bitti && <Onay soru="Bugün gelmeyeceğinizi bildirip bu durağı kapatalım mı?"
      onayla={() => bildir("gelmiyoruz")} vazgec={() => setOnay(false)} disabled={!!mesgul} />}
    <IslemHatasi hata={hata} />
  </View>;
}

function Panel({ kod, cik }) {
  const { veri, hata, yenile } = usePoll(() => ortakGetir(kod), 2000, [kod]);
  const s = veri?.siparis;
  return <Ekran baslik={s ? "Hedef: " + s.hedefAd : "Suç ortağı"} sag={<Btn title="Çık" tur="acik" onPress={cik} />}>
    <Bant metin="Telefonun sesini kapat." />
    <IslemHatasi hata={hata} />
    {!s && !hata && <ActivityIndicator />}
    {s?.gorevler.map(g => <Durak key={g.id} g={g} kod={kod} yenile={yenile} />)}
  </Ekran>;
}

export default function SucOrtagi({ baslangic, rolDegistir }) {
  const [kod, setKod] = useState(/^\d{4}$/.test(baslangic?.kod) ? baslangic.kod : "");
  const [girdi, setGirdi] = useState("");
  const { hata, mesgul, calistir } = useIslem();
  const gir = () => girdi.length === 4 && calistir("gir", async () => {
    await ortakGetir(girdi);
    setKod(girdi);
    setGirdi("");
  });
  if (kod) return <Panel key={kod} kod={kod} cik={() => setKod("")} />;
  return <Ekran baslik="Suç ortağı">
    <View style={{ gap: 10 }}>
      <Y>Konumun paylaşılmaz. Tuşa bastığında ele tek bildirim gider.</Y>
      <Girdi etiket="Dört haneli kod" keyboardType="number-pad" maxLength={4} value={girdi}
        placeholder="0000" editable={!mesgul} onSubmitEditing={gir}
        style={{ fontSize: 34, letterSpacing: 8, textAlign: "center", padding: 14, backgroundColor: R.kart, borderRadius: 12 }}
        onChangeText={v => setGirdi(v.replace(/\D/g, ""))} />
      <IslemHatasi hata={hata} />
      <Btn title="Durakları aç" disabled={girdi.length !== 4} yukleniyor={!!mesgul} onPress={gir} />
    </View>
  </Ekran>;
}
