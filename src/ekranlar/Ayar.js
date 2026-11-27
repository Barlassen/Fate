import React, { useState } from "react";
import { View } from "react-native";
import { Ekran, B, Y, Btn, Girdi, R } from "../ui";
import { sunucuAdresi, sunucuAyarla, saglik, sifirla } from "../api";
import { useIslem, IslemHatasi, Onay } from "./el/ortak";
export default function Ayar() {
  const [adres, setAdres] = useState(sunucuAdresi()),
    [durum, setDurum] = useState(""),
    [onay, setOnay] = useState(false);
  const { mesgul, hata, calistir } = useIslem();
  function baglan() {
    calistir("baglan", async () => {
      setDurum("");
      sunucuAyarla(adres.trim());
      const s = await saglik();
      setDurum(s.ai ? "Bağlandı. " + s.model : "Bağlandı. Yedek kurallar çalışıyor.");
    });
  }
  return (
    <Ekran baslik="Ayar">
      <Girdi
        etiket="Sunucu adresi"
        value={adres}
        onChangeText={setAdres}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Btn title="Kaydet ve dene" onPress={baglan} yukleniyor={mesgul === "baglan"} />
      {!!durum && <Y>{durum}</Y>}
      <IslemHatasi hata={hata} />
      <View style={{ marginTop: 24, paddingTop: 20, borderTopWidth: 1, borderColor: R.cizgi, gap: 8 }}>
        <B>Demo verisi</B>
        <Y soluk>Sıfırladığında siparişler, görevler ve kasa silinir.</Y>
        {onay ? (
          <Onay
            soru="Demo verisini sıfırlayalım mı?"
            disabled={!!mesgul}
            vazgec={() => setOnay(false)}
            onayla={() =>
              calistir("sifirla", async () => {
                await sifirla();
                setDurum("Demo verisi sıfırlandı.");
                setOnay(false);
              })
            }
          />
        ) : (
          <Btn title="Sıfırla" tur="acik" onPress={() => setOnay(true)} />
        )}
      </View>
    </Ekran>
  );
}
