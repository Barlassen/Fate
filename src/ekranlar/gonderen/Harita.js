import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { tl } from "../../api";
import { B, Btn, Cip, Girdi, R, Y } from "../../ui";

import { Bolum, Uyari } from "./Gorunum";

const ortakJest = (jest) => ["alkis", "sarki"].includes(jest);
export const satir = { flexDirection: "row", flexWrap: "wrap", alignItems: "center" };
export const baglantiHatasi = "Ayar’dan sunucu adresini kontrol et.";
export function fiyat(duraklar) {
  const n = duraklar.length;
  return (n === 3 ? 29900 : n * 9900) + duraklar.filter((d) => d.ozelSarki).length * 5000;
}

function saatler() {
  const aralik = 20 * 60 * 1000;
  const ilk = Math.ceil(Date.now() / aralik) * aralik;
  const saat = (zaman) =>
    new Date(zaman).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", hour12: false });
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
    ekle({
      elId: el.id,
      jest,
      tur: ortakJest(jest) ? "ortak" : "dogal",
      dilim,
      ...(sarkili && { sarki: sarkiAdi, ozelSarki: ozel }),
      nokta: nokta.ad,
      jestAd: adlar[jest] || jest,
    });
    sec(null);
  }
  return (
    <Bolum>
      <B>{nokta.ad}</B>
      {nokta.eller.map((el) => (
        <View key={el.id} style={st.el}>
          {el.jestler.map((j) => {
            const kilitli = ortakJest(j) && !sucOrtagi,
              aktif = secim?.el.id === el.id && secim.jest === j;
            return (
              <Pressable
                accessibilityRole="button"
                key={j}
                disabled={kilitli}
                onPress={() => jestSec(el, j)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 12,
                  backgroundColor: aktif ? "#EEE" : "white",
                  opacity: kilitli ? 0.45 : 1,
                }}
              >
                <View style={{ flex: 1 }}>
                  <B>{adlar[j] || j}</B>
                  <Y soluk>
                    {el.tip}, {el.takvim}
                  </Y>
                </View>
                <B>99 TL</B>
              </Pressable>
            );
          })}
          {!sucOrtagi && el.jestler.some(ortakJest) && <Y soluk>Alkış ve şarkı için suç ortağı gerekir.</Y>}
        </View>
      ))}
      {secim && (
        <View>
          {sarkili && (
            <>
              <B>Şarkı</B>
              <View style={satir}>
                {secim.el.repertuvar?.map((ad) => (
                  <Cip
                    key={ad}
                    title={ad}
                    secili={!ozel && sarki === ad}
                    onPress={() => {
                      ozelSec(false);
                      sarkiSec(ad);
                    }}
                  />
                ))}
                <Cip title="Repertuvar dışı şarkı (+50 TL)" secili={ozel} onPress={() => ozelSec(true)} />
              </View>
              {ozel && <Girdi etiket="Özel şarkının adı" value={ozelAd} onChangeText={ozelAdYaz} />}
            </>
          )}
          <B>Saat dilimi</B>
          <View style={satir}>
            {dilimler.map((d) => (
              <Cip key={d} title={d} secili={dilim === d} onPress={() => dilimSec(d)} />
            ))}
          </View>
          <Btn
            title={dolu ? "8 durak seçtin" : "Ekle"}
            disabled={dolu || (sarkili && !sarkiAdi)}
            onPress={ekleSecimi}
          />
        </View>
      )}
    </Bolum>
  );
}

export function Sepet({ duraklar, degistir }) {
  function tasi(i, yon) {
    const yeni = [...duraklar];
    [yeni[i], yeni[i + yon]] = [yeni[i + yon], yeni[i]];
    degistir(yeni);
  }
  return (
    <Bolum>
      <B>Duraklar ({duraklar.length}/8)</B>
      {!duraklar.length && <Y soluk>Haritadan ilk durağını seç.</Y>}
      {duraklar.map((d, i) => (
        <View key={i} style={st.el}>
          <B>
            {i + 1}. {d.jestAd}
          </B>
          <Y>
            {d.nokta}, {d.dilim}
          </Y>
          {d.sarki && (
            <Y>
              {d.sarki}
              {d.ozelSarki ? " (+50 TL)" : ""}
            </Y>
          )}
          {degistir && (
            <View style={satir}>
              {i > 0 && <Cip title="Yukarı taşı" onPress={() => tasi(i, -1)} />}
              {i < duraklar.length - 1 && <Cip title="Aşağı taşı" onPress={() => tasi(i, 1)} />}
              <Cip title="Sil" onPress={() => degistir(duraklar.filter((_, n) => n !== i))} />
            </View>
          )}
        </View>
      ))}
      <B>Toplam {tl(fiyat(duraklar))}</B>
    </Bolum>
  );
}

export default function Harita({ veri, hata, yenile, ad, sec, sucOrtagi, duraklar, degistir }) {
  const yer = veri?.noktalar.find((n) => n.ad === ad);
  return (
    <>
      {hata && (
        <>
          <Uyari metin={baglantiHatasi} />
          <Btn title="Tekrar dene" onPress={yenile} />
        </>
      )}
      {veri ? (
        <View style={satir}>
          {veri.noktalar.map((n, i) => (
            <Cip key={n.ad} title={i + 1 + ". " + n.ad} secili={ad === n.ad} onPress={() => sec(n.ad)} />
          ))}
        </View>
      ) : (
        <Y soluk>Noktalar yükleniyor…</Y>
      )}
      {yer && (
        <ElSecimi
          key={yer.ad}
          nokta={yer}
          adlar={veri.jestAd}
          sucOrtagi={sucOrtagi}
          dolu={duraklar.length >= 8}
          ekle={(d) => degistir((eski) => (eski.length < 8 ? [...eski, d] : eski))}
        />
      )}
      <Sepet duraklar={duraklar} degistir={degistir} />
    </>
  );
}

const st = StyleSheet.create({
  el: { borderTopWidth: 1, borderColor: R.cizgi, marginVertical: 8, paddingTop: 10, gap: 4 },
});
