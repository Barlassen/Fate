import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Linking, StyleSheet, Switch, View } from "react-native";
import { fotoUrl, gidiyorum, gorevDurum, kanitGonder, tl, teklifKabul, teklifReddet, yolTarifiUrl } from "../../api";
import { B, Bant, Btn, Kart, R, Y, fotoCek, titret } from "../../ui";
import { kapali, durumAdi, sinyalMetni, useIslem, IslemHatasi, Onay } from "./ortak";
import { t } from "../../dil";

function Tanima({ g }) {
  if (g.tanimaKilitli) return <Y soluk>{t("k.kilitli")}</Y>;
  if (!g.tanima) return null;
  const { metin, fotoUrl: yol, filigran } = g.tanima;
  return (
    <View style={{ gap: 6 }}>
      <Y>{metin?.replace(/\s*\u00b7\s*/g, ", ")}</Y>
      {!!yol && (
        <View style={{ height: 220, backgroundColor: R.yazi, overflow: "hidden", borderRadius: 12 }}>
          <Image source={{ uri: fotoUrl(yol) }} resizeMode="contain" style={StyleSheet.absoluteFillObject} />
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFillObject, { justifyContent: "space-evenly" }]}
          >
            {[0, 1, 2].map((i) => (
              <B
                key={i}
                style={{
                  color: "#ffffffaf",
                  textAlign: "center",
                  backgroundColor: "#00000040",
                  transform: [{ rotate: "-14deg" }],
                }}
              >
                {[filigran, filigran, filigran].join("     ")}
              </B>
            ))}
          </View>
        </View>
      )}
      {!!yol && <Y soluk>{t("k.silinir")}</Y>}
    </View>
  );
}

export default function Gorev({ g, yenile, basla, basliyor, yoldaDegisti }) {
  const bitti = kapali(g.durum);
  const { hata, mesgul, calistir } = useIslem();
  const [onay, setOnay] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const sonSinyal = useRef(null);
  useEffect(() => {
    if (g.sinyal && g.sinyalZaman && sonSinyal.current !== g.sinyalZaman) {
      sonSinyal.current = g.sinyalZaman;
      if (!bitti || g.durum === "gelmedi") titret();
    }
  }, [g.sinyal, g.sinyalZaman, bitti, g.durum]);

  const durum = (d) =>
    calistir(d, async () => {
      setOnay("");
      await gorevDurum(g.id, d);
      await yenile();
    });
  const kanit = () =>
    calistir("kanit", async () => {
      const f = await fotoCek({ kamera: true });
      if (!f?.base64) throw new Error(t("k.fotoYok"));
      setGonderiliyor(true);
      try {
        await kanitGonder(g.id, f.base64);
        await yenile();
      } finally {
        setGonderiliyor(false);
      }
    });
  const inceleniyor = g.durum === "kanit_inceleniyor" || gonderiliyor;
  const kilitli = !!mesgul || inceleniyor;
  const hazir = ["atandi", "el_burada", "hedef_geliyor", "kanit_ret"].includes(g.durum);
  const fotografli = ["notlu_bardak", "ikram", "iltifat_karti", "odenmis_hesap", "tek_dal_cicek", "bulunan_zarf", "kitap_ayraci"].includes(g.jest);
  const bant = g.sinyal && (!bitti || g.durum === "gelmedi") ? <Bant metin={sinyalMetni(g.sinyal)} /> : null;
  useEffect(() => {
    if (g.durum === "teklif") titret();
  }, [g.id, g.durum]);
  if (g.durum === "teklif") {
    const cevap = (fn) =>
      calistir("teklif", async () => {
        await fn(g.id);
        await yenile();
      });
    return (
      <Kart>
        <Y soluk>{t("k.teklif")}</Y>
        <B style={{ fontSize: 34, letterSpacing: -1.2, lineHeight: 38 }}>{g.jestAd}</B>
        <Y>{g.nokta}, {g.dilim}</Y>
        <B style={{ fontSize: 44, letterSpacing: -1.5, color: R.yesil, marginTop: 6 }}>{tl(g.ucret)}</B>
        
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View />
          <B style={{ fontVariant: ["tabular-nums"] }}>{t("k.kalan", { sn: g.teklifKalanSn ?? 0 })}</B>
        </View>
        <View style={{ height: 4, backgroundColor: "#545454" }}>
          <View
            style={{
              height: 4,
              width: Math.min(100, (g.teklifKalanSn / 60) * 100) + "%",
              backgroundColor: "white",
            }}
          />
        </View>
        <Btn title={t("k.kabul")} disabled={!!mesgul} onPress={() => cevap(teklifKabul)} style={{ minHeight: 60, marginTop: 10 }} />
        <Btn title={t("k.reddet")} tur="acik" disabled={!!mesgul} onPress={() => cevap(teklifReddet)} />
        <IslemHatasi hata={hata} />
      </Kart>
    );
  }
  if (bitti) {
    const kazanc = g.durum === "gelmedi" ? 2000 : g.durum === "iade" ? 0 : g.ucret;
    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderColor: "#1F1F1F",
          gap: 8,
        }}
      >
        <View style={{ flex: 1 }}>
          <B>{g.jestAd}</B>
          <Y soluk>{g.nokta}</Y>
          <Y soluk>
            {durumAdi[g.durum]}, {g.dilim}
          </Y>
        </View>
        <B style={{ color: kazanc ? R.yesil : "white" }}>{tl(kazanc)}</B>
      </View>
    );
  }
  return (
    <Kart style={{ gap: 8 }}>
      {bant}
      <Y soluk>
        {g.nokta}, {g.dilim}
      </Y>
      <B style={{ fontSize: 25 }}>{g.jestAd}</B>
      {!!g.hedefAd && <B>{t("k.hedef", { ad: g.hedefAd })}</B>}
      <Y>{g.metin}</Y>
      {!!g.yazi && <B style={{ fontSize: 30 }}>{g.yazi.replace(/^[“"«]|[”"»]$/g, "")}</B>}
      {!!g.sarki && <B>{g.sarki}</B>}
      <Y soluk>{t("k.ucret", { ucret: tl(g.ucret) })}</Y>
      {!["onaylandi", "elle_onay_bekliyor", "kanit_inceleniyor"].includes(g.durum) && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 }}>
          <View style={{ flex: 1 }}>
            <B style={{ fontSize: 17 }}>{t("k.gidiyorum")}</B>
            <Y soluk>{t("k.gidiyorumAlt")}</Y>
          </View>
          <Switch
            accessibilityLabel={t("k.gidiyorum")}
            value={!!g.yolda}
            disabled={!!mesgul}
            trackColor={{ true: R.yesil, false: "#545454" }}
            onValueChange={(v) =>
              calistir("yolda", async () => {
                await gidiyorum(g.id, v);
                if (v && yoldaDegisti) yoldaDegisti();
                await yenile();
              })
            }
          />
        </View>
      )}
      {Number.isFinite(g.lat) && Number.isFinite(g.lng) && (
        <Btn
          title={t("genel.konumaGit")}
          tur="acik"
          onPress={() => Linking.openURL(yolTarifiUrl(g.lat, g.lng)).catch(() => {})}
        />
      )}
      <Tanima g={g} />
      {g.tanimaKilitli && basla && <Btn title={t("k.basla")} onPress={basla} yukleniyor={basliyor} />}
      <B>{inceleniyor ? t("k.aiBakiyor") : durumAdi[g.durum]}</B>
      {["kanit_ret", "kanit_inceleniyor"].includes(g.durum) && !!g.aiKarar && <Y>{g.aiKarar}</Y>}
      {inceleniyor && <ActivityIndicator color={R.ana} />}
      {hazir && !g.tanimaKilitli && (
        <>
          {g.tur === "dogal" && g.tanima && !["kanit_ret", "hedef_geliyor"].includes(g.durum) && (
            <Btn title={t("k.gordum")} tur="mavi" disabled={kilitli} onPress={() => durum("hedef_geldi")} />
          )}
          <Btn
            title={fotografli ? (g.durum === "kanit_ret" ? t("k.tekrarCek") : t("k.fotoCek")) : t("k.yaptim")}
            disabled={kilitli}
            onPress={fotografli ? kanit : () => durum("yaptim")}
          />
        </>
      )}
      {g.durum === "elle_onay_bekliyor" && (
        <>
          {!!g.aiKarar && <Y soluk>{g.aiKarar}</Y>}
        </>
      )}
      {g.durum === "onaylandi" && (
        <Btn title={t("k.teslim")} tur="yesil" style={{ minHeight: 60 }} disabled={kilitli} onPress={() => durum("teslim")} />
      )}
      {onay ? (
        <Onay
          soru={
            onay === "istemedi"
              ? t("k.istemediSoru")
              : t("k.gelmediSoru")
          }
          onayla={() => durum(onay)}
          disabled={kilitli}
          vazgec={() => setOnay("")}
        />
      ) : (
        <>
          <Btn tur="acik" title={t("k.istemedi")} disabled={kilitli} onPress={() => setOnay("istemedi")} />
          <Btn tur="acik" title={t("k.gelmedi")} disabled={kilitli} onPress={() => setOnay("gelmedi")} />
        </>
      )}
      <IslemHatasi hata={hata} />
    </Kart>
  );
}
