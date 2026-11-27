import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";
import { fotoUrl, gorevDurum, kanitGonder, tl, teklifKabul, teklifReddet } from "../../api";
import { B, Bant, Btn, Kart, R, Y, fotoCek, titret } from "../../ui";
import { kapali, durumAdi, sinyalMetni, useIslem, IslemHatasi, Onay } from "./ortak";

function Tanima({ g }) {
  if (g.tanimaKilitli) return <Y soluk>Tanıma bilgisi Başla’ya basınca açılır.</Y>;
  if (!g.tanima) return null;
  const { metin, fotoUrl: yol, filigran } = g.tanima;
  return (
    <View style={{ gap: 6 }}>
      <B>Hedef: {g.hedefAd}</B>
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
      {!!yol && <Y soluk>Görev bitince silinir.</Y>}
    </View>
  );
}

export default function Gorev({ g, yenile, basla, basliyor }) {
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
      if (!f?.base64) throw new Error("Fotoğraf alınamadı. Kamera iznini kontrol edip tekrar çekebilirsin.");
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
  const fotografli = ["notlu_bardak", "ikram", "iltifat_karti"].includes(g.jest);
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
        <Y soluk>Görev teklifi</Y>
        <B style={{ fontSize: 32 }}>{g.jestAd}</B>
        <Y>{g.nokta}</Y>
        <Y soluk>{g.dilim}</Y>
        <B style={{ fontSize: 36, color: R.yesil }}>{tl(g.ucret)}</B>
        <Y soluk>{g.teklifKalanSn} sn kaldı</Y>
        <View style={{ height: 4, backgroundColor: "#545454" }}>
          <View
            style={{
              height: 4,
              width: Math.min(100, (g.teklifKalanSn / 60) * 100) + "%",
              backgroundColor: "white",
            }}
          />
        </View>
        <Btn title="Kabul et" disabled={!!mesgul} onPress={() => cevap(teklifKabul)} />
        <Btn title="Reddet" tur="acik" disabled={!!mesgul} onPress={() => cevap(teklifReddet)} />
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
      <Y>{g.metin}</Y>
      {!!g.yazi && <B style={{ fontSize: 30 }}>{g.yazi.replace(/^[“"«]|[”"»]$/g, "")}</B>}
      {!!g.sarki && <B>{g.sarki}</B>}
      <Y soluk>Görev ücreti {tl(g.ucret)}</Y>
      <Tanima g={g} />
      {g.tanimaKilitli && basla && <Btn title="Başla" onPress={basla} yukleniyor={basliyor} />}
      <B>{inceleniyor ? "AI bakıyor" : durumAdi[g.durum] || g.durum}</B>
      {g.durum !== "elle_onay_bekliyor" && !!g.aiKarar && <Y>{g.aiKarar}</Y>}
      {inceleniyor && <ActivityIndicator color={R.ana} />}
      {hazir && !g.tanimaKilitli && (
        <>
          {g.tur === "dogal" && g.tanima && g.durum !== "kanit_ret" && g.sinyal !== "El: hedefi gördüm" && (
            <Btn title="Hedefi gördüm" tur="mavi" disabled={kilitli} onPress={() => durum("hedef_geldi")} />
          )}
          <Btn
            title={fotografli ? (g.durum === "kanit_ret" ? "Tekrar çek" : "Fotoğraf çek") : "Yaptım"}
            disabled={kilitli}
            onPress={fotografli ? kanit : () => durum("yaptim")}
          />
        </>
      )}
      {g.durum === "elle_onay_bekliyor" && (
        <>
          <Y>Operatör onayı bekleniyor</Y>
          {!!g.aiKarar && <Y soluk>{g.aiKarar}</Y>}
        </>
      )}
      {g.durum === "onaylandi" && (
        <Btn title="Teslim ettim" tur="yesil" disabled={kilitli} onPress={() => durum("teslim")} />
      )}
      {onay ? (
        <Onay
          soru={
            onay === "istemedi"
              ? "Hedef istemedi mi? Kalan duraklar da durdurulur."
              : "Hedef gelmedi mi? Bekleme ücreti 20 TL alırsın."
          }
          onayla={() => durum(onay)}
          disabled={kilitli}
          vazgec={() => setOnay("")}
        />
      ) : (
        <>
          <Btn tur="acik" title="Hedef istemedi" disabled={kilitli} onPress={() => setOnay("istemedi")} />
          <Btn tur="acik" title="Hedef gelmedi" disabled={kilitli} onPress={() => setOnay("gelmedi")} />
        </>
      )}
      <IslemHatasi hata={hata} />
    </Kart>
  );
}
