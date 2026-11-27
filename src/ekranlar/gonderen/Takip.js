import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { ortakSinyal, siparisDurum, usePoll } from "../../api";
import { B, Btn, Ekran, Y, R } from "../../ui";
import { durumAdi, kapali, IslemHatasi, Onay, useIslem } from "../el/ortak";
import { t } from "../../dil";
// Gönderenin durak başına bildirdiği an: tesadüfçünün Kazan ekranına sarı bant olarak düşer.
function Sinyaller({ kod, g, uzatildi, yenile }) {
  const { mesgul, hata, calistir } = useIslem();
  const [onay, setOnay] = useState(false);
  const [bildirildi, setBildirildi] = useState(false);
  const [gecikti, setGecikti] = useState(false);
  const pasif = !!mesgul;
  const bildir = (sinyal) =>
    calistir(sinyal, async () => {
      setOnay(false);
      setBildirildi(false);
      await ortakSinyal(kod, g.id, sinyal);
      if (sinyal === "gecik") setGecikti(true);
      setBildirildi(true);
      await yenile();
    });
  const gecikmeVar = uzatildi || gecikti;
  return (
    <View style={{ gap: 2, marginTop: 6 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn kucuk style={{ flex: 1, paddingHorizontal: 8 }} title={t("g.sGeliyor")} disabled={pasif} yukleniyor={mesgul === "geliyoruz"} onPress={() => bildir("geliyoruz")} />
        <Btn kucuk style={{ flex: 1, paddingHorizontal: 8 }} title={t("g.sKonumda")} tur="acik" disabled={pasif} yukleniyor={mesgul === "geldik"} onPress={() => bildir("geldik")} />
      </View>
      {onay ? (
        <Onay soru={t("g.sGelmiyorSoru")} disabled={pasif} onayla={() => bildir("gelmiyoruz")} vazgec={() => setOnay(false)} />
      ) : (
        <View style={{ flexDirection: "row", gap: 18 }}>
          <Kucuk
            metin={gecikmeVar ? t("o.gecikti") : t("g.sGecik")}
            disabled={pasif || gecikmeVar}
            onPress={() => bildir("gecik")}
          />
          <Kucuk metin={t("g.sGelmiyor")} disabled={pasif} onPress={() => setOnay(true)} />
        </View>
      )}
      {bildirildi && !hata && <Y style={{ color: R.yesil, fontWeight: "600" }}>{t("g.sBildirildi")}</Y>}
      <IslemHatasi hata={hata} />
    </View>
  );
}
function Kucuk({ metin, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: 40, justifyContent: "center", opacity: disabled ? 0.4 : 1 }}
    >
      <Y style={{ fontWeight: "600", textDecorationLine: "underline", color: R.soluk }}>{metin}</Y>
    </Pressable>
  );
}

// Sinyal yalnız tesadüfçü atanmışken ve kanıt öncesinde anlamlı: "teklif"te kimse yok, kanıttan sonra iptal yanlış öder.
const sinyalAcik = (g) => ["atandi", "el_burada", "hedef_geliyor"].includes(g.durum);
const yoldaMi = (g) => g.yolda && ["atandi", "el_burada"].includes(g.durum);
const gorunenDurum = (g) => (yoldaMi(g) ? t("durum.yolda") : durumAdi[g.durum]);

export default function Takip({ id, yeni, rotaYaz, beklenen }) {
  const { veri, hata, hataKod, yenile } = usePoll(() => siparisDurum(id), 2000, [id]);
  // Demo sıfırlanınca aynı id ya yok (404) ya da başka birinin siparişi: bu takipten çık.
  const yabanci =
    !!veri?.siparis &&
    !!beklenen &&
    ((!!beklenen.hedefAd && veri.siparis.hedefAd !== beklenen.hedefAd) ||
      (!!beklenen.ortakKod && veri.siparis.ortakKod !== beklenen.ortakKod));
  useEffect(() => {
    if (hataKod === 404 || yabanci) yeni();
  }, [hataKod, yabanci]);
  const rota = (veri?.siparis?.gorevler || [])
    .filter((g) => Number.isFinite(g.lat) && Number.isFinite(g.lng))
    .map((g) => ({ lat: g.lat, lng: g.lng, ad: g.nokta }));
  const rotaAnahtar = JSON.stringify(rota);
  useEffect(() => {
    if (rotaYaz) rotaYaz(JSON.parse(rotaAnahtar));
  }, [rotaAnahtar]);
  const hepsiniYenile = yenile;
  const s = yabanci ? undefined : veri?.siparis,
    current = s?.gorevler.find((g) => !kapali(g.durum));
  const title =
    s?.ulasti || s?.durum === "bitti"
      ? t("durum.ulasti", { n: s.ulasti, toplam: s.toplam })
      : current
        ? gorunenDurum(current)
        : t("durum.takip");
  return (
    <Ekran baslik={title} alt={s?.hedefAd}>
      <IslemHatasi hata={hata} />
      {s?.kartAcildi && (
        <>
          <View style={{ backgroundColor: "#000", borderRadius: 8, padding: 20, gap: 10, marginBottom: 8 }}>
            <Y style={{ color: "#AFAFAF" }}>{t("g.kart")}</Y>
            <B style={{ fontSize: 28, lineHeight: 33, color: "white", letterSpacing: -0.8 }}>{s.kart}</B>
          </View>
          <B style={{ fontSize: 22 }}>{t("g.kimeSen")}</B>
        </>
      )}
      {s?.gorevler.map((g, i) => (
        <View key={g.id} style={{ flexDirection: "row", gap: 14 }}>
          <View style={{ width: 14, alignItems: "center" }}>
            <View
              style={{
                marginTop: 5,
                width: 12,
                height: 12,
                borderRadius: i === s.toplam - 1 ? 1 : 6,
                backgroundColor: g.durum === "teslim" ? R.yesil : "black",
              }}
            />
            {i < s.toplam - 1 && (
              <View style={{ flex: 1, width: 2, backgroundColor: R.cizgi, marginBottom: -14 }} />
            )}
          </View>
          <View style={{ flex: 1, paddingBottom: 12 }}>
            <B>{g.jestAd}</B>
            <Y>{g.nokta}</Y>
            <Y soluk>{g.dilim}</Y>
            <Y style={{ fontWeight: "600", color: g.durum === "teslim" ? R.yesil : kapali(g.durum) ? R.kirmizi : "black" }}>
              {gorunenDurum(g)}
            </Y>
            {!!s.ortakKod && sinyalAcik(g) && (
              <Sinyaller kod={s.ortakKod} g={g} uzatildi={!!g.uzatildi} yenile={hepsiniYenile} />
            )}
          </View>
        </View>
      ))}
      {s?.sucOrtagi && !s.kartAcildi && (
        <>
          <View style={{ borderTopWidth: 1, borderColor: R.cizgi, paddingTop: 14 }}>
            <Y soluk>{t("g.ortakKod")}</Y>
            <B style={{ fontSize: 44, letterSpacing: 8, lineHeight: 52 }}>{s.ortakKod}</B>
            <Y soluk>{t("g.ortakKodAlt")}</Y>
          </View>
        </>
      )}
      {(s || hata) && <Btn title={t("g.yeni")} tur={s?.kartAcildi ? "ana" : "acik"} onPress={yeni} />}
    </Ekran>
  );
}
