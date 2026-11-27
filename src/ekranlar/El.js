import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, View } from "react-native";
import * as Location from "expo-location";
import { buradayim, elGetir, elListesi, noktalar, tl, usePoll } from "../api";
import { Ekran, B, Y, Btn, R } from "../ui";
import Map from "../tasarim/Harita";
import Gorev from "./el/Gorev";
import Kayit from "./el/Kayit";
import Cuzdan from "./el/Cuzdan";
import Basvuru from "./el/Basvuru";
import { kapali, useIslem, IslemHatasi } from "./el/ortak";
import { t, tv } from "../dil";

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

function Panel({ id, cik }) {
  const { veri, hata, hataKod, yenile } = usePoll(() => elGetir(id), 2000, [id]);
  // Demo sıfırlandıysa bu tesadüfçü artık yok: hesap seçimine dön.
  useEffect(() => {
    if (hataKod === 404 && !veri?.el) cik();
  }, [hataKod]);
  const islem = useIslem();
  const [sonuc, setSonuc] = useState("");
  const [ben, setBen] = useState(null);
  const konumuTazele = async () => {
    const k = await konumAl();
    if (k) setBen(k);
  };
  const el = veri?.el;
  function yoklama() {
    islem.calistir("yoklama", async () => {
      const burada = !el.burada;
      const konum = burada ? await konumAl() : null;
      if (konum) setBen(konum);
      const yanit = await buradayim(id, konum, burada);
      setSonuc(
        !burada
          ? ""
          : !konum
            ? "k.konumsuz"
            : yanit.el.konumDogrulandi
              ? "k.dogrulandi"
              : "mesafe:" + yanit.el.mesafe,
      );
      await yenile();
    });
  }
  const { veri: places } = usePoll(noktalar, 30000, []);
  const jobs = veri?.gorevler || [],
    active = jobs.filter((g) => !kapali(g.durum)),
    history = jobs.filter((g) => kapali(g.durum));
  const [historical, showHistory] = useState(false);
  const offers = active.filter((g) => g.durum === "teklif"),
    offerIds = offers.map((g) => g.id).join(",");
  useEffect(() => {
    if (offerIds) showHistory(false);
  }, [offerIds]);
  const current = active.find((g) => g.durum !== "teklif");
  const benimNokta = places?.noktalar.find((n) => n.ad === el?.nokta);
  const yoldakiler = active.filter((g) => g.yolda && Number.isFinite(g.lat) && Number.isFinite(g.lng));
  const baslangicNoktasi = ben || (benimNokta && { lat: benimNokta.lat, lng: benimNokta.lng });
  const rota =
    yoldakiler.length && baslangicNoktasi
      ? [baslangicNoktasi, ...yoldakiler.map((g) => ({ lat: g.lat, lng: g.lng }))]
      : undefined;
  const tasks = offers.length ? offers : active;
  const instruction =
    current && !offers.length && !historical
      ? t(current.durum === "onaylandi" ? "k.talimat.teslim" : "k.talimat." + current.jest)
      : "";
  const overlay = el && (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("k.cuzdan")}
        onPress={() => showHistory((v) => !v)}
        style={{
          position: "absolute",
          top: 16,
          alignSelf: "center",
          backgroundColor: "black",
          borderRadius: 24,
          paddingVertical: 10,
          paddingHorizontal: 22,
        }}
      >
        <B style={{ color: R.yesil, fontSize: 22 }}>{tl(el.cuzdan)}</B>
      </Pressable>
      {!!instruction && (
        <View
          pointerEvents="none"
          style={{
            alignSelf: "center",
            position: "absolute",
            top: 72,
            paddingHorizontal: 16,
            paddingVertical: 9,
            backgroundColor: "white",
            borderRadius: 8,
            maxWidth: "90%",
          }}
        >
          <B style={{ fontSize: 16, color: "#000" }}>{instruction}</B>
        </View>
      )}
    </>
  );
  return (
    <Map
      points={places?.noktalar.filter((n) => n.ad === el?.nokta)}
      selected={el?.nokta}
      overlay={overlay}
      ben={ben}
      rota={rota}
    >
      <Ekran>
        <IslemHatasi hata={hata || islem.hata} />
        {!el && !hata && <ActivityIndicator />}
        {!el && !!hata && <Btn title={t("k.degistir")} tur="acik" onPress={cik} />}
        {el &&
          (historical ? (
            <>
              <Cuzdan el={el} yenile={yenile} geri={() => showHistory(false)} />
              <B style={{ fontSize: 22, marginTop: 12 }}>{t("k.gecmis")}</B>
              {history.length === 0 && <Y soluk>{t("k.gecmisBos")}</Y>}
              {history.map((g) => (
                <Gorev key={g.id} g={g} yenile={yenile} />
              ))}
              <Btn title={t("k.gorevlereDon")} onPress={() => showHistory(false)} />
            </>
          ) : (
            <>
              {tasks.map((g) => (
                <Gorev
                  key={g.id}
                  g={g}
                  yenile={yenile}
                  basla={!el.burada ? yoklama : null}
                  basliyor={!!islem.mesgul}
                  yoldaDegisti={konumuTazele}
                />
              ))}
              {!tasks.length && (
                <>
                  <Y soluk>{el.ad}</Y>
                  <B style={{ fontSize: 28, letterSpacing: -1 }}>
                    {el.burada ? t("k.cevrimici", { nokta: el.nokta }) : t("k.cevrimdisi")}
                  </B>
                  {!el.burada && <Y soluk>{el.nokta}</Y>}
                  {!!sonuc && el.burada && (
                    <Y soluk>{sonuc.startsWith("mesafe:") ? t("k.mesafe", { m: sonuc.slice(7) }) : t(sonuc)}</Y>
                  )}
                  {el.dogrulama && el.dogrulama.durum !== "onaylandi" ? (
                    <Basvuru el={el} yenile={yenile} />
                  ) : el.burada ? (
                    <Btn title={t("k.cevrimdisiOl")} tur="acik" onPress={yoklama} yukleniyor={!!islem.mesgul} />
                  ) : (
                    <Btn
                      style={{ width: 104, height: 104, borderRadius: 52, alignSelf: "center", marginVertical: 10 }}
                      title={t("k.basla")}
                      onPress={yoklama}
                      yukleniyor={!!islem.mesgul}
                    />
                  )}
                  <Btn title={t("k.degistir")} tur="acik" onPress={cik} />
                </>
              )}
            </>
          ))}
      </Ekran>
    </Map>
  );
}
function Giris({ sec, kaydol }) {
  const { veri, hata } = usePoll(elListesi, 5000, []);
  return (
    <Map>
      <Ekran baslik={t("k.benKimim")} alt={t("app.kazan")}>
        <IslemHatasi hata={hata} />
        {!veri && !hata && <ActivityIndicator />}
        {veri?.eller.map((e) => (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            onPress={() => sec(e.id)}
            style={{
              paddingVertical: 9,
              borderBottomWidth: 1,
              borderColor: "#1F1F1F",
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <View style={{ flex: 1 }}>
              <B>{e.ad}</B>
              <Y soluk>{e.nokta}</Y>
            </View>
            <Y soluk>{tv("tip." + e.tip, e.tip)}</Y>
          </Pressable>
        ))}
        <Btn title={t("k.ol")} onPress={kaydol} />
      </Ekran>
    </Map>
  );
}

// Seçilen tesadüfçü mod değişince (ekran yeniden kurulunca) unutulmasın. undefined: hiç seçilmedi, "": çıkış yapıldı.
let secilenEl;
const ELKEY = "tesadufEl";
function elOku() {
  if (secilenEl !== undefined) return secilenEl;
  if (Platform.OS === "web")
    try {
      const v = localStorage.getItem(ELKEY);
      if (v && /^E\d+$/.test(v)) return v;
    } catch {}
  return undefined;
}
function elYaz(v) {
  secilenEl = v;
  if (Platform.OS === "web")
    try {
      if (v) localStorage.setItem(ELKEY, v);
      else localStorage.removeItem(ELKEY);
    } catch {}
}

export default function El({ baslangic, rolDegistir }) {
  const [ilk] = useState(() => {
    if (secilenEl !== undefined) return secilenEl;
    const u = baslangic?.rol === "el" && /^(E\d+|yeni)$/.test(baslangic?.id || "") ? baslangic.id : "";
    if (u === "yeni") secilenEl = ""; // kayıt linki bir kez açılır; sonra hesap seçimine döner
    return u || elOku() || "";
  });
  const yeni = ilk === "yeni";
  const [id, setIdHam] = useState(yeni ? "" : ilk);
  const [kayit, setKayit] = useState(yeni);
  const setId = (v) => {
    elYaz(v);
    setIdHam(v);
  };
  const sec = (elId) => {
    setKayit(false);
    setId(elId);
  };
  if (id) return <Panel key={id} id={id} cik={() => setId("")} />;
  if (kayit) return <Kayit sec={sec} geri={() => setKayit(false)} />;
  return <Giris sec={sec} kaydol={() => setKayit(true)} />;
}
