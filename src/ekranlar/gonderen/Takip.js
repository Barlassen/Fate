import React from "react";
import { View } from "react-native";
import { siparisDurum, tl, usePoll } from "../../api";
import { B, Btn, Ekran, Kart, R, Y } from "../../ui";
import { baglantiHatasi } from "./Harita";

import { Bolum, Karar, Uyari } from "./Gorunum";

const etiket = {
  atandi: "Bekliyor", el_burada: "Bekliyor", hedef_geliyor: "Hedef yolda",
  kanit_inceleniyor: "Hazırlanıyor", kanit_ret: "Hazırlanıyor", elle_onay_bekliyor: "Hazırlanıyor",
  onaylandi: "Hazır", teslim: "Ulaştı", istemedi: "Hedef istemedi", gelmedi: "Gelmedi (iade)", iade: "İade"
};

export default function Takip({ id, ilk, yeni }) {
  const { veri, hata, yenile } = usePoll(() => siparisDurum(id), 2000, [id]);
  const durum = veri?.siparis;
  const karar = durum || ilk;
  return <Ekran baslik="Sipariş takibi" alt={id}>
    {karar && <>
      <Karar baslik="Kabul edildi" gerekce={karar.gerekce} kaynak={karar.kaynak} />
      <Bolum><B>Toplam {tl(karar.fiyat)}</B>
      {karar.sucOrtagi && <><B style={{ fontSize: 36, letterSpacing: 5 }}>{karar.ortakKod}</B>
        <Y>Bu kodu suç ortağınla paylaş.</Y></>}
    </Bolum></>}
    {hata && <Bolum><Uyari metin={hata + ". " + baglantiHatasi} /><Btn tur="acik" title="Tekrar dene" onPress={yenile} /></Bolum>}
    {durum ? <Bolum>
      <B>{durum.ulasti}/{durum.toplam} ulaştı</B>
      <View style={{ backgroundColor: R.cizgi, borderRadius: 6, height: 10, marginVertical: 10, overflow: "hidden" }}>
        <View style={{ width: (100 * durum.ulasti / (durum.toplam || 1)) + "%", height: 10, backgroundColor: R.yesil }} />
      </View>
      {durum.gorevler.map((g, i) => <View key={g.id} style={{ borderTopWidth: 1, borderColor: R.cizgi, paddingVertical: 10 }}>
        <B>{i + 1}. {g.jestAd}</B><Y>{g.nokta}, {g.dilim}</Y>
        <View style={{ backgroundColor: g.durum === "teslim" ? "#D6F3E0" : R.bg, alignSelf: "flex-start", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, marginTop: 6 }}>
          <Y>{etiket[g.durum] || "Güncelleniyor"}</Y>
        </View>
      </View>)}
    </Bolum> : !hata && <Y soluk>Duraklar yükleniyor…</Y>}
    {durum?.kartAcildi && <Kart style={{ backgroundColor: R.ana2, padding: 22 }}>
      <Y>Gün sonu kartı</Y><B style={{ fontSize: 26, marginVertical: 12 }}>{durum.kart}</B>
      <Btn title="Yeni sipariş" onPress={yeni} />
    </Kart>}
    {!durum?.kartAcildi && <Btn title="Yeni sipariş" tur="acik" onPress={yeni} />}
  </Ekran>;
}
