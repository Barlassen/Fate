import React, { useRef, useState } from "react";
import { View } from "react-native";
import { B, Btn, R, Y } from "../../ui";
import { t, tv } from "../../dil";

export const kapali = (durum) => ["teslim", "istemedi", "gelmedi", "iade"].includes(durum);
// durumAdi[durum] → o anki dilde görünen ad (sözlükte yoksa durum kodu).
export const durumAdi = new Proxy({}, { get: (_, k) => (typeof k === "string" ? tv("durum." + k, k) : undefined) });

export const sinyalMetni = (metin) => metin?.replace(/!/g, "").replace(/^El\b:?\s*/, t("k.sinyalOnek"));

export function IslemHatasi({ hata }) {
  const baglanti = /network|fetch|bağlan|internet|timeout|load failed/i.test(hata || "");
  return hata ? (
    <Y style={{ color: R.kirmizi, marginVertical: 6 }}>
      {baglanti ? t("genel.baglanti") : hata}
    </Y>
  ) : null;
}

export function useIslem() {
  const kilit = useRef(false);
  const [mesgul, setMesgul] = useState(null);
  const [hata, setHata] = useState(null);
  async function calistir(ad, is) {
    if (kilit.current) return;
    kilit.current = true;
    setMesgul(ad);
    setHata(null);
    try {
      await is();
    } catch (e) {
      setHata(e.message || t("genel.islem"));
    } finally {
      kilit.current = false;
      setMesgul(null);
    }
  }
  return { mesgul, hata, calistir };
}

export function Onay({ soru, onayla, vazgec, disabled }) {
  return (
    <View>
      <B>{soru}</B>
      <Btn title={t("genel.onayla")} tur="kirmizi" disabled={disabled} onPress={onayla} />
      <Btn title={t("genel.vazgec")} tur="acik" onPress={vazgec} />
    </View>
  );
}
