import React from "react";
import { View } from "react-native";
import { siparisDurum, usePoll } from "../../api";
import { B, Btn, Ekran, Y, R } from "../../ui";
import { durumAdi, kapali, IslemHatasi } from "../el/ortak";
export default function Takip({ id, yeni }) {
  const { veri, hata } = usePoll(() => siparisDurum(id), 2000, [id]);
  const s = veri?.siparis,
    current = s?.gorevler.find((g) => !kapali(g.durum));
  const title =
    s?.ulasti || s?.durum === "bitti"
      ? s.ulasti + "/" + s.toplam + " ulaştı"
      : durumAdi[current?.durum] || "Sipariş takibi";
  return (
    <Ekran baslik={title} alt={s?.hedefAd}>
      <IslemHatasi hata={hata} />
      {s?.kartAcildi && (
        <>
          <Y soluk>Gün sonu kartı</Y>
          <B style={{ fontSize: 30 }}>{s.kart}</B>
          <Y>Sen kime göndereceksin?</Y>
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
            <Y>{durumAdi[g.durum] || g.durum}</Y>
          </View>
        </View>
      ))}
      {s?.sucOrtagi && !s.kartAcildi && (
        <>
          <Y soluk>Suç ortağı kodu</Y>
          <B style={{ fontSize: 36, letterSpacing: 5 }}>{s.ortakKod}</B>
        </>
      )}
      {s && <Btn title="Yeni tesadüf" tur={s.kartAcildi ? "ana" : "acik"} onPress={yeni} />}
    </Ekran>
  );
}
