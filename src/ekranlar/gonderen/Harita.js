import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { tl, yolTarifiUrl } from "../../api";
import { B, Btn, Cip, Girdi, R, Y } from "../../ui";

import { Bolum, Uyari } from "./Gorunum";
import { t, tv } from "../../dil";

const ortakJest = (jest) => ["alkis", "sarki", "parola"].includes(jest);
export const satir = { flexDirection: "row", flexWrap: "wrap", alignItems: "center" };
export const baglantiHatasi = "";
export function fiyat(duraklar) {
  const n = duraklar.length;
  return (n === 3 ? 29900 : n * 9900) + duraklar.filter((d) => d.ozelSarki).length * 5000;
}

// Dilimler 09:00-21:00 içinde kalsın (AI gece kuralı açık yiyecek/içecek ve temasa ret verir).
// Akşam geç saatte liste ertesi sabah 09:00'dan devam eder; sunucudaki simSiparis ile aynı sınır.
function saatler() {
  const aralik = 20 * 60 * 1000;
  const ilk = Math.ceil(Date.now() / aralik) * aralik;
  const iki = (n) => String(n).padStart(2, "0");
  const saat = (zaman) => {
    const d = new Date(zaman);
    return iki(d.getHours()) + ":" + iki(d.getMinutes());
  };
  const gunduz = (zaman) => {
    const d = new Date(zaman);
    const dk = d.getHours() * 60 + d.getMinutes();
    return dk >= 9 * 60 && dk + 20 <= 20 * 60 + 40;
  };
  const liste = [];
  for (let i = 0; i < 80 && liste.length < 6; i++) {
    const z = ilk + i * aralik;
    if (gunduz(z)) liste.push(saat(z) + "-" + saat(z + aralik));
  }
  return liste;
}

function ElSecimi({ nokta, adlar, sucOrtagi, ekle, dolu }) {
  const [secim, sec] = useState(null);
  const [dilimler] = useState(saatler);
  const [dilim, dilimSec] = useState(dilimler[0]);
  const [sarki, sarkiSec] = useState("");
  const [ozel, ozelSec] = useState(false);
  const [ozelAd, ozelAdYaz] = useState("");
  const sarkili = secim?.jest === "sarki";
  const sarkiAdi = ozelAd.trim(); // gönderen şarkıyı kendisi yazar

  function jestSec(el, jest) {
    sec({ el, jest });
    sarkiSec("");
    ozelSec(false);
    ozelAdYaz("");
  }
  function ekleSecimi() {
    const { el, jest } = secim;
    ekle({
      elId: el.id,
      jest,
      tur: ortakJest(jest) ? "ortak" : "dogal",
      dilim,
      ...(sarkili && { sarki: sarkiAdi, ozelSarki: false }),
      nokta: nokta.ad,
      lat: nokta.lat,
      lng: nokta.lng,
      jestAd: adlar[jest] || jest,
    });
    sec(null);
  }
  return (
    <Bolum>
      <B style={{ fontSize: 22 }}>{nokta.ad}</B>
      {!nokta.eller.length && <Y soluk>{t("g.noktaBos")}</Y>}
      {nokta.eller.map((el) => (
        <View key={el.id} style={st.el}>
          {el.jestler.map((j) => {
            const kilitli = ortakJest(j) && !sucOrtagi,
              aktif = secim?.el.id === el.id && secim.jest === j;
            return (
              <Pressable
                accessibilityRole="button"
                key={j}
                disabled={kilitli}
                onPress={() => jestSec(el, j)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 12,
                  paddingHorizontal: 12,
                  marginHorizontal: -12,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: aktif ? "#000" : "transparent",
                  backgroundColor: "white",
                  opacity: kilitli ? 0.45 : 1,
                }}
              >
                <View style={{ flex: 1 }}>
                  <B>{adlar[j] || j}</B>
                  <Y soluk>
                    {tv("tip." + el.tip, el.tip)}, {el.takvim}
                  </Y>
                </View>
                <B>{tl(9900)}</B>
              </Pressable>
            );
          })}
          {!sucOrtagi && el.jestler.some(ortakJest) && <Y soluk>{t("g.sarkiOrtak")}</Y>}
        </View>
      ))}
      {secim && (
        <View>
          {sarkili && (
            <>
              <B>{t("g.sarki")}</B>
              <Girdi value={ozelAd} onChangeText={ozelAdYaz} placeholder={t("g.sarkiYaz")} autoCapitalize="words" />
            </>
          )}
          <B>{t("g.dilim")}</B>
          <View style={satir}>
            {dilimler.map((d) => (
              <Cip key={d} title={d} secili={dilim === d} onPress={() => dilimSec(d)} />
            ))}
          </View>
          <Btn
            title={dolu ? t("g.dolu") : t("g.ekle")}
            disabled={dolu || (sarkili && !sarkiAdi)}
            onPress={ekleSecimi}
          />
        </View>
      )}
    </Bolum>
  );
}

export function KonumaGit({ lat, lng }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => Linking.openURL(yolTarifiUrl(lat, lng)).catch(() => {})}
      style={{ alignSelf: "flex-start", minHeight: 36, justifyContent: "center" }}
    >
      <Y style={{ fontWeight: "600", color: R.mavi, fontSize: 14 }}>{t("genel.konumaGit")}</Y>
    </Pressable>
  );
}

export function Sepet({ duraklar, degistir }) {
  function tasi(i, yon) {
    const yeni = [...duraklar];
    [yeni[i], yeni[i + yon]] = [yeni[i + yon], yeni[i]];
    degistir(yeni);
  }
  return (
    <Bolum>
      <B>{t("g.duraklar", { n: duraklar.length })}</B>
      {!duraklar.length && <Y soluk>{t("g.durakBos")}</Y>}
      {duraklar.map((d, i) => (
        <View key={i} style={st.el}>
          <B>
            {i + 1}. {d.jestAd}
          </B>
          <Y>
            {d.nokta}, {d.dilim}
          </Y>
          {d.sarki && (
            <Y>
              {d.sarki}
              {d.ozelSarki ? " (+" + tl(5000) + ")" : ""}
            </Y>
          )}
          {Number.isFinite(d.lat) && <KonumaGit lat={d.lat} lng={d.lng} />}
          {degistir && (
            <View style={satir}>
              {i > 0 && <Cip title={t("g.yukari")} onPress={() => tasi(i, -1)} />}
              {i < duraklar.length - 1 && <Cip title={t("g.asagi")} onPress={() => tasi(i, 1)} />}
              <Cip title={t("g.sil")} onPress={() => degistir(duraklar.filter((_, n) => n !== i))} />
            </View>
          )}
        </View>
      ))}
      <B>{t("g.toplam", { fiyat: tl(fiyat(duraklar)) })}</B>
      <Y soluk>{t("g.fiyatNot")}</Y>
    </Bolum>
  );
}

export default function Harita({ veri, hata, yenile, ad, sec, sucOrtagi, duraklar, degistir }) {
  const yer = veri?.noktalar.find((n) => n.ad === ad);
  return (
    <>
      {hata && (
        <>
          <Uyari metin={t("genel.baglanti")} />
          <Btn title={t("genel.tekrar")} onPress={yenile} />
        </>
      )}
      {veri ? (
        <View>
          {veri.noktalar.map((n, i) => (
            <Pressable
              key={n.ad}
              accessibilityRole="button"
              accessibilityState={{ selected: ad === n.ad }}
              onPress={() => sec(n.ad)}
              style={st.nokta}
            >
              <View style={[st.no, ad === n.ad && { backgroundColor: R.mavi }]}>
                <Y style={{ color: "white", fontWeight: "700", fontSize: 14 }}>{i + 1}</Y>
              </View>
              <B style={{ flex: 1, fontSize: 17 }}>{n.ad}</B>
              <Y soluk>{n.eller.length === 1 ? t("g.noktaSayi1") : t("g.noktaSayi", { n: n.eller.length })}</Y>
            </Pressable>
          ))}
        </View>
      ) : (
        <Y soluk>{t("g.noktalarYukleniyor")}</Y>
      )}
      {yer && (
        <ElSecimi
          key={yer.ad}
          nokta={yer}
          adlar={veri.jestAd}
          sucOrtagi={sucOrtagi}
          dolu={duraklar.length >= 8}
          ekle={(d) => degistir((eski) => (eski.length < 8 ? [...eski, d] : eski))}
        />
      )}
      <Sepet duraklar={duraklar} degistir={degistir} />
    </>
  );
}

const st = StyleSheet.create({
  el: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: R.cizgi, marginVertical: 4, paddingTop: 8, gap: 4 },
  nokta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: R.cizgi,
  },
  no: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#000", alignItems: "center", justifyContent: "center" },
});
