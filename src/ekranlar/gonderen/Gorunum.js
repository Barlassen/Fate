import React from "react";
import { StyleSheet, View } from "react-native";
import { B, R, Y } from "../../ui";

export const Bolum = ({ children }) => <View style={st.bolum}>{children}</View>;
export const Uyari = ({ metin }) => (metin ? <Y style={st.uyari}>{metin}</Y> : null);

export function Karar({ baslik, gerekce, kaynak }) {
  const tur = kaynak?.split(" (")[0];
  const ad = { AI: "AI kararı", yedek: "yedek kurallar", kural: "kural" }[tur] || tur;
  return (
    <Bolum>
      <B style={st.baslik}>{baslik}</B>
      <Y>{gerekce}</Y>
      {ad && (
        <Y soluk style={st.kaynak}>
          {ad}
        </Y>
      )}
    </Bolum>
  );
}

const st = StyleSheet.create({
  bolum: {
    marginBottom: 18,
    paddingBottom: 12,
    borderBottomColor: R.cizgi,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  baslik: { color: R.kirmizi, fontSize: 32, marginBottom: 8 },
  kaynak: { fontSize: 13, marginTop: 6 },
  uyari: { marginVertical: 8, color: R.kirmizi },
});
