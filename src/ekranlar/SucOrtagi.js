import React, { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { ortakGetir, ortakSinyal, usePoll } from "../api";
import { Ekran, B, Y, Btn, Girdi, R } from "../ui";
import { kapali, durumAdi, sinyalMetni, useIslem, IslemHatasi, Onay } from "./el/ortak";

function Durak({ g, kod, yenile, index }) {
  const { mesgul, hata, calistir } = useIslem(),
    [onay, setOnay] = useState(false);
  const bekle = g.durum === "teklif",
    disabled = bekle || !!mesgul || onay;
  const bildir = (s) =>
    calistir(s, async () => {
      setOnay(false);
      await ortakSinyal(kod, g.id, s);
      await yenile();
    });
  return (
    <View style={{ borderTopWidth: 1, borderColor: R.cizgi, paddingTop: 18, paddingBottom: 8, gap: 5 }}>
      <Y soluk>{index + 1}. durak</Y>
      <B style={{ fontSize: 23 }}>{g.nokta}</B>
      <Y>{g.jestAd}</Y>
      <Y soluk>{g.dilim}</Y>
      {kapali(g.durum) ? (
        <B>{durumAdi[g.durum]}</B>
      ) : (
        <>
          <Y style={{ marginVertical: 5 }}>{sinyalMetni(g.sinyal) || durumAdi[g.durum]}</Y>
          <Btn title="Geliyoruz (2 dk)" onPress={() => bildir("geliyoruz")} disabled={disabled} />
          <Btn title="Geldik" tur="acik" onPress={() => bildir("geldik")} disabled={disabled} />
          <Btn
            title={g.uzatildi ? "Gecikme bildirildi" : "15 dk gecikiyoruz"}
            tur="acik"
            onPress={() => bildir("gecik")}
            disabled={disabled || g.uzatildi}
          />
          <Btn title="Bugün gelmiyoruz" tur="acik" onPress={() => setOnay(true)} disabled={disabled} />
          {onay && (
            <Onay
              soru="Bu durağı iptal edelim mi?"
              onayla={() => bildir("gelmiyoruz")}
              vazgec={() => setOnay(false)}
              disabled={!!mesgul}
            />
          )}
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={() => bildir("bu_o")}
            style={{ alignSelf: "flex-start", padding: 12, opacity: disabled ? 0.45 : 1 }}
          >
            <B style={{ fontSize: 15 }}>Bu o</B>
          </Pressable>
        </>
      )}
      <IslemHatasi hata={hata} />
    </View>
  );
}
function Panel({ kod, cik }) {
  const { veri, hata, yenile } = usePoll(() => ortakGetir(kod), 2000, [kod]);
  const s = veri?.siparis;
  return (
    <Ekran
      alt="Suç ortağı"
      baslik={s?.hedefAd || "Duraklar"}
      sag={<Btn title="Çık" tur="acik" onPress={cik} />}
    >
      <Y soluk>Telefonun sesini kapat.</Y>
      <IslemHatasi hata={hata} />
      {!s && !hata && <ActivityIndicator />}
      {s?.gorevler.map((g, i) => (
        <Durak key={g.id} index={i} g={g} kod={kod} yenile={yenile} />
      ))}
    </Ekran>
  );
}
export default function SucOrtagi({ baslangic }) {
  const [kod, setKod] = useState(/^\d{4}$/.test(baslangic?.kod) ? baslangic.kod : ""),
    [girdi, setGirdi] = useState("");
  const { hata, mesgul, calistir } = useIslem();
  const gir = () =>
    girdi.length === 4 &&
    calistir("gir", async () => {
      await ortakGetir(girdi);
      setKod(girdi);
      setGirdi("");
    });
  if (kod) return <Panel key={kod} kod={kod} cik={() => setKod("")} />;
  return (
    <Ekran alt="Suç ortağı" baslik="Kodu gir">
      <Girdi
        etiket="Gönderenin paylaştığı dört haneli kod"
        keyboardType="number-pad"
        maxLength={4}
        value={girdi}
        placeholder="0000"
        onSubmitEditing={gir}
        style={{ fontSize: 34, letterSpacing: 8 }}
        onChangeText={(v) => setGirdi(v.replace(/\D/g, ""))}
      />
      <IslemHatasi hata={hata} />
      <Btn title="Durakları aç" disabled={girdi.length !== 4} yukleniyor={!!mesgul} onPress={gir} />
    </Ekran>
  );
}
