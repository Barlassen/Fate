import React, { useRef, useState } from "react";
import { View } from "react-native";
import { B, Btn, R, Y } from "../../ui";

export const kapali = (durum) => ["teslim", "istemedi", "gelmedi", "iade"].includes(durum);
export const durumAdi = {
  teklif: "El aranıyor",
  atandi: "El bulundu",
  el_burada: "El noktada",
  hedef_geliyor: "Hedef yolda",
  kanit_inceleniyor: "AI bakıyor",
  kanit_ret: "Kanıt reddedildi",
  elle_onay_bekliyor: "Onay bekliyor",
  onaylandi: "Hazır",
  teslim: "Ulaştı",
  istemedi: "Hedef istemedi",
  gelmedi: "Gelmedi",
  iade: "Durduruldu",
};

export const sinyalMetni = (metin) => metin?.replace(/!/g, "");

export function IslemHatasi({ hata }) {
  const baglanti = /network|fetch|bağlan|internet|timeout|load failed/i.test(hata || "");
  return hata ? (
    <Y style={{ color: R.kirmizi, marginVertical: 6 }}>
      {baglanti ? "Sunucuya ulaşılamadı. Ayar'dan adresi kontrol et." : hata}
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
      setHata(e.message || "İşlem tamamlanamadı.");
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
      <Btn title="Onayla" tur="kirmizi" disabled={disabled} onPress={onayla} />
      <Btn title="Vazgeç" tur="acik" onPress={vazgec} />
    </View>
  );
}
