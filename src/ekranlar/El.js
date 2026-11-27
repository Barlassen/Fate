import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import * as Location from "expo-location";
import { buradayim, elGetir, elListesi, noktalar, tl, usePoll } from "../api";
import { Ekran, B, Y, Btn, R } from "../ui";
import Map from "../tasarim/Harita";
import Gorev from "./el/Gorev";
import Kayit from "./el/Kayit";
import { kapali, useIslem, IslemHatasi } from "./el/ortak";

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
  const { veri, hata, yenile } = usePoll(() => elGetir(id), 2000, [id]);
  const islem = useIslem();
  const [sonuc, setSonuc] = useState("");
  const el = veri?.el;
  function yoklama() {
    islem.calistir("yoklama", async () => {
      const burada = !el.burada;
      const konum = burada ? await konumAl() : null;
      const yanit = await buradayim(id, konum, burada);
      setSonuc(
        !burada
          ? ""
          : !konum
            ? "Konumsuz"
            : yanit.el.konumDogrulandi
              ? "Konum doğrulandı"
              : "Noktaya " + yanit.el.mesafe + " m",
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
  const tasks = offers.length ? offers : active;
  const instruction =
    current &&
    !offers.length &&
    !historical &&
    {
      notlu_bardak: "Notu bardağa yaz.",
      ikram: "İkramın etiketini hazırla.",
      iltifat_karti: "Notu karta yaz.",
      alkis: "Sinyali bekle, sonra alkışla.",
      sarki: "Sinyali bekle, sonra şarkıyı çal.",
    }[current.jest];
  const overlay = el && (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kazanç geçmişi"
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
            backgroundColor: "#141414",
            borderRadius: 8,
          }}
        >
          <Y>{current.durum === "onaylandi" ? "Jesti teslim et." : instruction}</Y>
        </View>
      )}
    </>
  );
  return (
    <Map points={places?.noktalar.filter((n) => n.ad === el?.nokta)} selected={el?.nokta} overlay={overlay}>
      <Ekran>
        <IslemHatasi hata={hata || islem.hata} />
        {!el && !hata && <ActivityIndicator />}
        {el &&
          (historical ? (
            <>
              <B style={{ fontSize: 30 }}>Kazanç geçmişi</B>
              {history.length === 0 && <Y soluk>Henüz kapanan görev yok.</Y>}
              {history.map((g) => (
                <Gorev key={g.id} g={g} yenile={yenile} />
              ))}
              <Btn title="Görevlere dön" onPress={() => showHistory(false)} />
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
                />
              ))}
              {!tasks.length && (
                <>
                  <Y soluk>{el.ad}</Y>
                  <B style={{ fontSize: 28 }}>{el.burada ? "Çevrimiçisin" : "Çevrimdışısın"}</B>
                  <Y>{el.nokta}</Y>
                  {!!sonuc && el.burada && <Y soluk>{sonuc}</Y>}
                  <Btn
                    style={!el.burada && { width: 86, height: 86, borderRadius: 43, alignSelf: "center" }}
                    title={el.burada ? "Çevrimdışı ol" : "Başla"}
                    onPress={yoklama}
                    yukleniyor={!!islem.mesgul}
                  />
                  <Btn title="El değiştir" tur="acik" onPress={cik} />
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
      <Ekran baslik="Ben kimim?" alt="Kazan">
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
            <Y soluk>{e.tip}</Y>
          </Pressable>
        ))}
        <Btn title="Yeni el ol" onPress={kaydol} />
      </Ekran>
    </Map>
  );
}

export default function El({ baslangic, rolDegistir }) {
  const [id, setId] = useState(baslangic?.id || "");
  const [kayit, setKayit] = useState(false);
  const sec = (elId) => {
    setKayit(false);
    setId(elId);
  };
  if (id) return <Panel key={id} id={id} cik={() => setId("")} />;
  if (kayit) return <Kayit sec={sec} geri={() => setKayit(false)} />;
  return <Giris sec={sec} kaydol={() => setKayit(true)} />;
}
