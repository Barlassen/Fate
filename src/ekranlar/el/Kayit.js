import React, { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import * as Location from "expo-location";
import { noktalar, elKayit, usePoll } from "../../api";
import { Ekran, B, Y, Btn, Girdi, Cip } from "../../ui";
import Map from "../../tasarim/Harita";
import { useIslem, IslemHatasi } from "./ortak";
import { t, tv } from "../../dil";

function Secimler({ baslik, children }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <B>{baslik}</B>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>{children}</View>
    </View>
  );
}

async function konumAl() {
  try {
    const izin = await Location.requestForegroundPermissionsAsync();
    if (!izin.granted) return null;
    const { coords } = await Location.getCurrentPositionAsync({});
    return { lat: coords.latitude, lng: coords.longitude };
  } catch {
    return null;
  }
}

export default function Kayit({ sec, geri }) {
  const { veri, hata } = usePoll(noktalar, 30000, []);
  const islem = useIslem();
  const [ad, setAd] = useState("");
  const [tip, setTip] = useState("barista");
  const [nokta, setNokta] = useState("");
  const [konum, setKonum] = useState(null);
  const [konumHata, setKonumHata] = useState("");
  const [jestler, setJestler] = useState([]);
  const [takvim, setTakvim] = useState("");
  const [sarkilar, setSarkilar] = useState("");

  const noktaSec = (n) => {
    setNokta(n.ad);
    if (Number.isFinite(n.lat) && Number.isFinite(n.lng)) setKonum({ lat: n.lat, lng: n.lng });
  };
  const konumumu = () =>
    islem.calistir("konum", async () => {
      setKonumHata("");
      const k = await konumAl();
      if (!k) return setKonumHata(t("k.konumYok"));
      setKonum(k);
    });
  const kaydet = () =>
    islem.calistir("kayit", async () => {
      const sonuc = await elKayit({
        ad: ad.trim(),
        tip,
        nokta: { ad: nokta.trim() || t("k.secilenKonum"), lat: konum.lat, lng: konum.lng },
        jestler,
        takvim: takvim.trim(),
        repertuvar:
          tip === "müzisyen"
            ? sarkilar
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
      });
      sec(sonuc.el.id);
    });
  const eksikKonum = !konum;
  return (
    <Map
      points={veri?.noktalar}
      selected={nokta}
      onSelect={(adi) => {
        const n = veri?.noktalar.find((p) => p.ad === adi);
        if (n) noktaSec(n);
      }}
      pin={konum}
      onPin={(k) => {
        setKonum(k);
        setKonumHata("");
      }}
    >
      <Ekran
        baslik={t("k.kayit")}
        sag={<Btn title={t("genel.geri")} tur="acik" disabled={!!islem.mesgul} onPress={geri} />}
      >
        <B>{t("k.bolge")}</B>
        <Y soluk>
          {konum ? t("k.konumSecildi", { lat: konum.lat.toFixed(4), lng: konum.lng.toFixed(4) }) : t("k.haritayaDokun")}
        </Y>
        <Btn
          title={t("k.konumumu")}
          tur="acik"
          onPress={konumumu}
          yukleniyor={islem.mesgul === "konum"}
        />
        {!!konumHata && <Y style={{ color: "#E11900" }}>{konumHata}</Y>}
        <Girdi etiket={t("k.ad")} value={ad} onChangeText={setAd} maxLength={30} />
        <Secimler baslik={t("k.tip")}>
          {["barista", "kantin", "müzisyen", "çiçekçi", "kütüphane", "gezen"].map((x) => (
            <Cip key={x} title={tv("tip." + x, x)} secili={x === tip} onPress={() => setTip(x)} />
          ))}
        </Secimler>
        <Secimler baslik={t("k.nokta")}>
          {veri?.noktalar.map((n) => (
            <Cip key={n.ad} title={n.ad} secili={nokta === n.ad} onPress={() => noktaSec(n)} />
          ))}
        </Secimler>
        <Girdi
          etiket={t("k.noktaAd")}
          placeholder={t("k.noktaOrnek")}
          value={nokta}
          onChangeText={setNokta}
        />
        <Secimler baslik={t("k.surprizler")}>
          {Object.entries(veri?.jestAd || {}).map(([k, v]) => (
            <Cip
              key={k}
              title={v}
              secili={jestler.includes(k)}
              onPress={() => setJestler((js) => (js.includes(k) ? js.filter((j) => j !== k) : [...js, k]))}
            />
          ))}
        </Secimler>
        <Girdi
          etiket={t("k.takvim")}
          placeholder={t("k.takvimOrnek")}
          value={takvim}
          onChangeText={setTakvim}
        />
        {tip === "müzisyen" && (
          <Girdi etiket={t("k.repertuvar")} value={sarkilar} onChangeText={setSarkilar} />
        )}
        {!veri && !hata && <ActivityIndicator />}
        <IslemHatasi hata={islem.hata || hata} />
        {eksikKonum && <Y soluk>{t("k.konumGerekli")}</Y>}
        <Btn
          title={t("k.kaydol")}
          onPress={kaydet}
          yukleniyor={islem.mesgul === "kayit"}
          disabled={eksikKonum || !ad.trim() || !jestler.length || !takvim.trim()}
        />
      </Ekran>
    </Map>
  );
}
