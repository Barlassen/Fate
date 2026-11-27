import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { noktalar, tl } from "../../api";
import { B, Btn, Cip, Girdi, R, Y } from "../../ui";

import { Bolum, Uyari } from "./Gorunum";

const ortakJest = jest => ["alkis", "sarki"].includes(jest);
export const satir = { flexDirection: "row", flexWrap: "wrap", alignItems: "center" };
export const baglantiHatasi = "Ayar sekmesinden sunucu adresini kontrol et.";
export function fiyat(duraklar) {
  const n = duraklar.length;
  return (n === 3 ? 29900 : n * 9900) + duraklar.filter(d => d.ozelSarki).length * 5000;
}

function saatler() {
  const aralik = 20 * 60 * 1000;
  const ilk = Math.ceil(Date.now() / aralik) * aralik;
  const saat = zaman => new Date(zaman).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", hour12: false });
  return Array.from({ length: 6 }, (_, i) => saat(ilk + i * aralik) + "-" + saat(ilk + (i + 1) * aralik));
}

function ElSecimi({ nokta, adlar, sucOrtagi, ekle, dolu }) {
  const [secim, sec] = useState(null);
  const [dilimler] = useState(saatler);
  const [dilim, dilimSec] = useState(dilimler[0]);
  const [sarki, sarkiSec] = useState("");
  const [ozel, ozelSec] = useState(false);
  const [ozelAd, ozelAdYaz] = useState("");
  const sarkili = secim?.jest === "sarki";
  const sarkiAdi = ozel ? ozelAd.trim() : sarki;

  function jestSec(el, jest) {
    sec({ el, jest });
    sarkiSec(el.repertuvar?.[0] || "");
    ozelSec(false);
    ozelAdYaz("");
  }
  function ekleSecimi() {
    const { el, jest } = secim;
    ekle({ elId: el.id, jest, tur: ortakJest(jest) ? "ortak" : "dogal", dilim,
      ...(sarkili && { sarki: sarkiAdi, ozelSarki: ozel }), nokta: nokta.ad, jestAd: adlar[jest] || jest });
    sec(null);
  }
  return <Bolum>
    <B>{nokta.ad}</B>
    {nokta.eller.map(el => <View key={el.id} style={st.el}>
      <B style={{ textTransform: "capitalize" }}>{el.tip}</B>
      <Y>Puan {el.puan}</Y>
      <Y soluk>{el.takvim}</Y><Y soluk>{el.burada ? "Burada" : "Şu an burada değil"}</Y>
      <View style={satir}>{el.jestler.map(j => {
        const kilitli = ortakJest(j) && !sucOrtagi;
        return <Pressable key={j} accessibilityRole="button" disabled={kilitli}
          accessibilityState={{ disabled: kilitli, selected: secim?.el.id === el.id && secim.jest === j }}
          onPress={() => jestSec(el, j)} style={[st.jest, kilitli && { opacity: 0.45 },
            secim?.el.id === el.id && secim.jest === j && { backgroundColor: R.ana2 }]}>
          <Y>{adlar[j] || j}</Y></Pressable>;
      })}</View>
      {!sucOrtagi && el.jestler.some(ortakJest) && <Y soluk>Alkış ve şarkı için suç ortağı gerekir.</Y>}
    </View>)}
    {secim && <View>
      {sarkili && <>
        <B>Şarkı</B><View style={satir}>{secim.el.repertuvar?.map(ad => <Cip key={ad} title={ad}
          secili={!ozel && sarki === ad} onPress={() => { ozelSec(false); sarkiSec(ad); }} />)}
          <Cip title="Repertuvar dışı şarkı (+50 TL, 24 saat önceden)" secili={ozel} onPress={() => ozelSec(true)} /></View>
        {ozel && <Girdi etiket="Özel şarkının adı" value={ozelAd} onChangeText={ozelAdYaz} />}
      </>}
      <B>{ozel ? "Saat dilimi (en erken yarın)" : "Saat dilimi"}</B>
      <View style={satir}>{dilimler.map(d => <Cip key={d} title={d} secili={dilim === d} onPress={() => dilimSec(d)} />)}</View>
      <Btn title={dolu ? "8 durak seçtin" : "Ekle"} disabled={dolu || (sarkili && !sarkiAdi)} onPress={ekleSecimi} />
    </View>}
  </Bolum>;
}

export function Sepet({ duraklar, degistir }) {
  function tasi(i, yon) {
    const yeni = [...duraklar];
    [yeni[i], yeni[i + yon]] = [yeni[i + yon], yeni[i]];
    degistir(yeni);
  }
  return <Bolum>
    <B>Duraklar ({duraklar.length}/8)</B>
    {!duraklar.length && <Y soluk>Haritadan ilk durağını seç.</Y>}
    {duraklar.map((d, i) => <View key={i} style={st.el}>
      <B>{i + 1}. {d.jestAd}</B><Y>{d.nokta}, {d.dilim}</Y>
      {d.sarki && <Y>{d.sarki}{d.ozelSarki ? " (+50 TL, 24 saat önceden)" : ""}</Y>}
      {degistir && <View style={satir}>
        {i > 0 && <Cip title="Yukarı taşı" onPress={() => tasi(i, -1)} />}
        {i < duraklar.length - 1 && <Cip title="Aşağı taşı" onPress={() => tasi(i, 1)} />}
        <Cip title="Sil" onPress={() => degistir(duraklar.filter((_, n) => n !== i))} />
      </View>}
    </View>)}
    <B>Toplam {tl(fiyat(duraklar))}</B>
  </Bolum>;
}

export default function Harita({ sucOrtagi, duraklar, degistir }) {
  const [veri, kaydet] = useState(null);
  const [hata, hataYaz] = useState("");
  const [deneme, dene] = useState(0);
  const [ad, sec] = useState("");
  useEffect(() => {
    let aktif = true;
    hataYaz("");
    noktalar().then(v => {
      if (!Array.isArray(v.noktalar)) throw Error();
      if (aktif) kaydet(v);
    }).catch(() => { if (aktif) hataYaz("Noktalar yüklenemedi. " + baglantiHatasi); });
    return () => { aktif = false; };
  }, [deneme]);
  const yer = veri?.noktalar.find(n => n.ad === ad) || veri?.noktalar[0];
  return <>
    {hata ? <Bolum><Uyari metin={hata} /><Btn title="Tekrar dene" onPress={() => dene(n => n + 1)} /></Bolum>
      : !veri ? <Bolum><Y>Noktalar yükleniyor…</Y></Bolum> : <Bolum>
        <View style={st.harita}>
          <View style={st.cim} /><View style={st.yol} /><View style={[st.yol, { transform: [{ rotate: "55deg" }] }]} />
          {veri.noktalar.map((n, i) => <Pressable key={n.ad} accessibilityRole="button" accessibilityLabel={n.ad}
            onPress={() => sec(n.ad)} style={[st.pin, { left: n.x * 100 + "%", top: n.y * 100 + "%",
              backgroundColor: yer?.ad === n.ad ? R.ana2 : R.kart }]}>
            <B>{i + 1}</B></Pressable>)}
        </View>
        <View style={satir}>{veri.noktalar.map((n, i) => <Cip key={n.ad} title={i + 1 + ". " + n.ad}
          secili={yer?.ad === n.ad} onPress={() => sec(n.ad)} />)}</View>
        {!yer && <Y>Henüz kayıtlı nokta yok.</Y>}
      </Bolum>}
    {yer && <ElSecimi key={yer.ad} nokta={yer} adlar={veri.jestAd} sucOrtagi={sucOrtagi}
      dolu={duraklar.length >= 8} ekle={d => degistir(eski => eski.length < 8 ? [...eski, d] : eski)} />}
    <Sepet duraklar={duraklar} degistir={degistir} />
  </>;
}

const st = StyleSheet.create({
  harita: { height: 190, backgroundColor: "#F3EBD8", borderRadius: 14, overflow: "hidden", marginBottom: 12 },
  cim: { position: "absolute", top: 14, left: "8%", width: "66%", height: 144, borderRadius: 56, backgroundColor: "#C8DDBF" },
  yol: { position: "absolute", top: "48%", left: "-10%", width: "120%", height: 13, backgroundColor: "#FFFCF5", transform: [{ rotate: "-22deg" }] },
  pin: { position: "absolute", marginLeft: -20, marginTop: -20, width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: R.yazi, alignItems: "center", justifyContent: "center" },
  el: { borderTopWidth: 1, borderColor: R.cizgi, marginVertical: 8, paddingTop: 10, gap: 4 },
  jest: { padding: 12, backgroundColor: R.kart, borderWidth: 1, borderColor: R.cizgi, margin: 3, borderRadius: 12 }
});
