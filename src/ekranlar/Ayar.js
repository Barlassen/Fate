import React, { useState } from "react";
import { View } from "react-native";
import { Ekran, B, Y, Btn, Girdi, Cip, R } from "../ui";
import { sunucuAdresi, sunucuAyarla, saglik, sifirla } from "../api";
import { useIslem, IslemHatasi, Onay } from "./el/ortak";
import { t, useDil } from "../dil";

export default function Ayar() {
  const { dil, dilAyarla } = useDil();
  const [adres, setAdres] = useState(sunucuAdresi()),
    [durum, setDurum] = useState(null),
    [onay, setOnay] = useState(false);
  const { mesgul, hata, calistir } = useIslem();
  function baglan() {
    calistir("baglan", async () => {
      setDurum(null);
      sunucuAyarla(adres.trim());
      const s = await saglik();
      setDurum(s.ai ? ["a.baglandiAI", { model: s.model }] : ["a.baglandiYedek"]);
    });
  }
  return (
    <Ekran baslik={t("a.baslik")}>
      <B>{t("a.dil")}</B>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        <Cip title="Türkçe" secili={dil === "tr"} onPress={() => dilAyarla("tr")} />
        <Cip title="English" secili={dil === "en"} onPress={() => dilAyarla("en")} />
      </View>
      <View style={{ marginTop: 14, paddingTop: 18, borderTopWidth: 1, borderColor: R.cizgi, gap: 8 }}>
        <Girdi
          etiket={t("a.sunucu")}
          value={adres}
          onChangeText={setAdres}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Btn title={t("a.kaydet")} onPress={baglan} yukleniyor={mesgul === "baglan"} />
        {!!durum && <Y>{t(durum[0], durum[1])}</Y>}
        <IslemHatasi hata={hata} />
      </View>
      <View style={{ marginTop: 14, paddingTop: 18, borderTopWidth: 1, borderColor: R.cizgi, gap: 8 }}>
        <B>{t("a.demo")}</B>
        <Y soluk>{t("a.demoAlt")}</Y>
        {onay ? (
          <Onay
            soru={t("a.sifirlaSoru")}
            disabled={!!mesgul}
            vazgec={() => setOnay(false)}
            onayla={() =>
              calistir("sifirla", async () => {
                await sifirla();
                setDurum(["a.sifirlandi"]);
                setOnay(false);
              })
            }
          />
        ) : (
          <Btn title={t("a.sifirla")} tur="acik" onPress={() => setOnay(true)} />
        )}
      </View>
      <Y soluk style={{ marginTop: 18 }}>{t("a.surum")}</Y>
    </Ekran>
  );
}
