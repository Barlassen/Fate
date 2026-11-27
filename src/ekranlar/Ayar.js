// Sahibi: koordinatör. Sunucu adresi, sağlık kontrolü, demo sıfırlama.
import React, { useState } from "react";
import { Ekran, Kart, B, Y, Btn, Girdi, Hata } from "../ui";
import { sunucuAdresi, sunucuAyarla, saglik, sifirla } from "../api";

export default function Ayar() {
  const [adres, setAdres] = useState(sunucuAdresi());
  const [durum, setDurum] = useState("");
  const [hata, setHata] = useState("");
  const kontrol = async () => {
    sunucuAyarla(adres); setHata(""); setDurum("Bağlanıyor");
    try { const s = await saglik(); setDurum(`Bağlandı. AI: ${s.ai ? s.model : "kapalı, yedek kurallar çalışıyor"}`); }
    catch (e) { setDurum(""); setHata(`Bağlanamadı: ${e.message}`); }
  };
  return (
    <Ekran baslik="Ayar">
      <Kart>
        <Girdi etiket="Sunucu adresi" value={adres} onChangeText={setAdres} autoCapitalize="none" autoCorrect={false} />
        <Btn title="Kaydet ve dene" onPress={kontrol} />
        {durum ? <Y>{durum}</Y> : null}
        <Hata metin={hata} />
      </Kart>
      <Kart>
        <B>Demo verisini sıfırla</B>
        <Y soluk>Siparişler, görevler ve kasa silinir. Örnek eller geri gelir.</Y>
        <Btn title="Sıfırla" tur="kirmizi" onPress={async () => { try { await sifirla(); setDurum("Sıfırlandı"); } catch (e) { setHata(e.message); } }} />
      </Kart>
    </Ekran>
  );
}
