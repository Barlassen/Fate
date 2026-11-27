// Sahne / projeksiyon ekranı. Sahibi: Oktay-B. Canlı kasa, siparişler, olay akışı.
import React from "react";
import { View, Text, ScrollView, StyleSheet, useWindowDimensions, Platform, StatusBar } from "react-native";
import { sahne, tl, usePoll } from "../api";

// Bu ekrana özel koyu tema: arka plan, metin, bir vurgu, kırmızı, yeşil.
const K = {
  bg: "#111111", yazi: "#F2EEE8", soluk: "#8E8880", cizgi: "#2A2826",
  vurgu: "#F2C94C", kirmizi: "#F0624D", yesil: "#4CC27A",
};

// Görev durumu: tek kelime, renk yalnızca anlam taşıyorsa.
const DURUM = {
  atandi: ["Atandı", K.soluk], hedef_geliyor: ["Geliyor", K.vurgu], kanit_inceleniyor: ["İnceleniyor", K.soluk],
  onaylandi: ["Onaylandı", K.yazi], kanit_ret: ["Reddedildi", K.kirmizi], elle_onay_bekliyor: ["Bekliyor", K.soluk],
  teslim: ["Teslim", K.yesil], istemedi: ["İstemedi", K.kirmizi], gelmedi: ["Gelmedi", K.kirmizi], iade: ["İade", K.soluk],
};
const SIP_DURUM = { inceleniyor: ["İnceleniyor", K.soluk], kabul: ["Kabul", K.yazi], reddedildi: ["Reddedildi", K.kirmizi], bitti: ["Bitti", K.yesil] };

function kaynakEtiket(k) {
  const s = String(k || "");
  if (!s) return null;
  if (s.startsWith("AI")) return "AI kararı";
  if (s.startsWith("kural")) return "kural";
  if (s.startsWith("yedek")) return "yedek kurallar";
  return s;
}

// Sunucudan gelen olay metnindeki süs işaretlerini ekranda sadeleştirir.
function temiz(m) {
  return String(m || "")
    .replace(/\s*[\u2713\u2714]/g, "")
    .replace(/\s+\u2014\s+/g, ": ")
    .replace(/\u2014/g, "-")
    .replace(/REDDEDİLDİ/g, "reddedildi")
    .replace(/KABUL/g, "kabul")
    .replace(/"([^"]*)"/g, "$1")
    .replace(/!/g, "");
}

const Bolum = ({ baslik, children, style }) => (
  <View style={[st.bolum, style]}>
    {baslik ? <Text style={st.bolumBaslik}>{baslik}</Text> : null}
    {children}
  </View>
);

function Kasa({ kasa, genis }) {
  const kucuk = [
    ["Ellere ödenen", kasa.ellere],
    ["Komisyon", kasa.komisyon],
    ["İade", kasa.iade],
    ["Emanette", kasa.emanette],
  ];
  return (
    <View style={st.kasa}>
      <View style={[st.kasaBuyukSatir, !genis && { flexDirection: "column" }]}>
        <View style={st.kasaBuyuk}>
          <Text style={st.kasaAd}>Giren</Text>
          <Text style={[st.kasaBuyukDeger, !genis && { fontSize: 40 }]} numberOfLines={1} adjustsFontSizeToFit>{tl(kasa.giren)}</Text>
        </View>
        <View style={[st.kasaBuyuk, genis ? { marginLeft: 48 } : { marginTop: 8 }]}>
          <Text style={st.kasaAd}>Şirkete kalan</Text>
          <Text style={[st.kasaBuyukDeger, { color: K.vurgu }, !genis && { fontSize: 40 }]} numberOfLines={1} adjustsFontSizeToFit>{tl(kasa.sirketNet)}</Text>
        </View>
      </View>
      <View style={st.kasaTablo}>
        {kucuk.map(([ad, v]) => (
          <View key={ad} style={[st.kasaHucre, { width: genis ? "25%" : "50%" }]}>
            <Text style={st.kasaAd}>{ad}</Text>
            <Text style={st.kasaDeger} numberOfLines={1}>{tl(v)}</Text>
          </View>
        ))}
      </View>
      <Text style={st.dipnot}>Vergi öncesi, sanki para.</Text>
    </View>
  );
}

function Siparis({ s, ilk }) {
  const [dAd, dRenk] = SIP_DURUM[s.durum] || [s.durum, K.soluk];
  const kay = kaynakEtiket(s.kaynak);
  const ret = s.durum === "reddedildi";
  return (
    <View style={[st.siparis, !ilk && st.ayrac]}>
      <View style={st.satir}>
        <Text style={st.sipId}>{s.id}</Text>
        <Text style={st.sipYazi}><Text style={st.etiket}>Hedef </Text>{s.hedefMaske}</Text>
        <Text style={st.sipYazi}><Text style={st.etiket}>Gönderen </Text>{s.gonderen}</Text>
        <View style={{ flex: 1 }} />
        {s.fiyat ? <Text style={st.fiyat}>{tl(s.fiyat)}</Text> : null}
      </View>
      {ret ? (
        <Text style={st.ret}>Reddedildi</Text>
      ) : (
        <Text style={[st.sipDurum, { color: dRenk }]}>{dAd}</Text>
      )}
      {s.gerekce ? <Text style={[st.gerekce, ret && st.retGerekce]}>{s.gerekce}</Text> : null}
      {kay ? <Text style={st.kaynak}>{kay}</Text> : null}
      {(s.gorevler || []).map((g) => {
        const [gAd, gRenk] = DURUM[g.durum] || [g.durum, K.soluk];
        return (
          <View key={g.id} style={st.gorev}>
            <View style={st.satir}>
              <Text style={st.gorevAd}>{g.jestAd}</Text>
              <Text style={st.gorevNokta}>{g.nokta || "nokta yok"}</Text>
              <View style={{ flex: 1 }} />
              <Text style={[st.gorevDurum, { color: gRenk }]}>{gAd}</Text>
            </View>
            {g.onayTuru || g.sinyal ? (
              <Text style={st.kaynak}>
                {[g.sinyal ? `Sinyal: ${g.sinyal}` : null, g.onayTuru].filter(Boolean).join(", ")}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function Olaylar({ olaylar }) {
  if (!olaylar?.length) return <Text style={st.bos}>Henüz olay yok.</Text>;
  return olaylar.slice(0, 18).map((o, i) => (
    <View key={i} style={st.olay}>
      <Text style={st.olayZ}>{o.z}</Text>
      <Text style={[st.olayMetin, o.tur === "ret" ? { color: K.kirmizi } : o.tur === "bilgi" ? { color: K.soluk } : null]}>{temiz(o.metin)}</Text>
    </View>
  ));
}

function Defter({ defter }) {
  if (!defter?.length) return <Text style={st.bos}>Defter boş.</Text>;
  return (
    <View>
      {defter.slice(0, 10).map((d, i) => (
        <View key={i} style={st.defterSatir}>
          <Text style={[st.defterHucre, { width: 76, color: K.soluk }]}>{d.z}</Text>
          <Text style={[st.defterHucre, { width: 92 }]}>{d.tur}</Text>
          <Text style={[st.defterHucre, { width: 100, textAlign: "right" }]}>{tl(d.tutar)}</Text>
          <Text style={[st.defterHucre, { flex: 1, marginLeft: 12, color: K.soluk }]} numberOfLines={1}>{d.aciklama}</Text>
        </View>
      ))}
    </View>
  );
}

function Eller({ eller }) {
  if (!eller?.length) return <Text style={st.bos}>Kayıtlı el yok.</Text>;
  return eller.map((e) => (
    <View key={e.id} style={st.elSatir}>
      <Text style={st.elAd}>{e.ad}</Text>
      <Text style={st.elTip}>{e.tip}</Text>
      {e.burada ? <Text style={st.elBurada}>burada</Text> : null}
      <View style={{ flex: 1 }} />
      <Text style={st.elCuzdan}>{tl(e.cuzdan)}</Text>
    </View>
  ));
}

export default function Sahne({ baslangic, rolDegistir }) {
  const { width } = useWindowDimensions();
  const genis = width > 900;
  const { veri, hata } = usePoll(() => sahne(), 1500);

  const aiAcik = veri ? String(veri.ai).startsWith("açık") || veri.ai === true : null;
  const siparisler = veri?.siparisler || [];
  const kartli = siparisler.find((s) => s.kart);

  const sol = (
    <Bolum baslik="Siparişler">
      {siparisler.length ? siparisler.slice(0, 4).map((s, i) => <Siparis key={s.id} s={s} ilk={i === 0} />) : <Text style={st.bos}>Sipariş bekleniyor.</Text>}
    </Bolum>
  );
  const sag = (
    <>
      <Bolum baslik="Olaylar"><Olaylar olaylar={veri?.olaylar} /></Bolum>
      <Bolum baslik="Eller"><Eller eller={veri?.eller} /></Bolum>
      <Bolum baslik="Defter"><Defter defter={veri?.defter} /></Bolum>
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: K.bg }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[st.ekran, genis && { paddingHorizontal: 40 }]}>
        <View style={st.ust}>
          <Text style={[st.baslik, !genis && { fontSize: 28 }]}>Tesadüf A.Ş.</Text>
          <View style={{ flex: 1 }} />
          {veri ? (
            <Text style={[st.aiYazi, !aiAcik && { color: K.vurgu }]}>{aiAcik ? "AI açık" : "AI kapalı, yedek kurallar"}</Text>
          ) : null}
        </View>

        {hata ? <Text style={st.hata}>Sunucuya ulaşılamadı ({hata}). Ayar'dan adresi kontrol et.</Text> : null}
        {veri ? <Kasa kasa={veri.kasa || {}} genis={genis} /> : !hata ? <Text style={st.bos}>Yükleniyor.</Text> : null}

        {genis ? (
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <View style={{ flex: 1.1, marginRight: 40 }}>{sol}</View>
            <View style={{ flex: 1 }}>{sag}</View>
          </View>
        ) : (
          <View>{sol}{sag}</View>
        )}
      </ScrollView>
      {kartli ? (
        <View style={[st.kartBant, !genis && { paddingVertical: 14, paddingHorizontal: 16 }]}>
          <Text style={[st.kartBantMetin, !genis && { fontSize: 22, lineHeight: 28 }]}>{kartli.kart}</Text>
          <Text style={[st.kartBantSoru, !genis && { fontSize: 18, marginTop: 6 }]}>Sen kime göndereceksin?</Text>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { padding: 16, paddingTop: (Platform.OS === "android" ? StatusBar.currentHeight || 24 : 12) + 8, paddingBottom: 60, width: "100%", maxWidth: 1600, alignSelf: "center" },
  ust: { flexDirection: "row", alignItems: "baseline", marginBottom: 20 },
  baslik: { fontSize: 40, fontWeight: "800", color: K.yazi },
  aiYazi: { fontSize: 18, color: K.soluk, marginLeft: 12 },
  hata: { color: K.kirmizi, fontSize: 18, marginBottom: 12 },
  bos: { color: K.soluk, fontSize: 18, paddingVertical: 8 },

  kasa: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: K.cizgi, paddingVertical: 18, marginBottom: 28 },
  kasaBuyukSatir: { flexDirection: "row" },
  kasaBuyuk: { flexShrink: 1 },
  kasaBuyukDeger: { fontSize: 64, fontWeight: "800", color: K.yazi, fontVariant: ["tabular-nums"] },
  kasaAd: { fontSize: 16, color: K.soluk },
  kasaTablo: { flexDirection: "row", flexWrap: "wrap", marginTop: 16 },
  kasaHucre: { paddingVertical: 6, paddingRight: 12 },
  kasaDeger: { fontSize: 24, fontWeight: "600", color: K.yazi, fontVariant: ["tabular-nums"], marginTop: 2 },
  dipnot: { fontSize: 14, color: K.soluk, marginTop: 10 },

  bolum: { marginBottom: 32 },
  bolumBaslik: { fontSize: 16, fontWeight: "700", color: K.soluk, marginBottom: 10, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: K.cizgi },

  siparis: { paddingVertical: 14 },
  ayrac: { borderTopWidth: 1, borderTopColor: K.cizgi },
  satir: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap" },
  sipId: { fontSize: 22, fontWeight: "800", color: K.yazi, marginRight: 16 },
  sipYazi: { fontSize: 20, color: K.yazi, marginRight: 18 },
  etiket: { color: K.soluk },
  fiyat: { fontSize: 20, fontWeight: "600", color: K.yazi, fontVariant: ["tabular-nums"] },
  sipDurum: { fontSize: 20, fontWeight: "700", marginTop: 6 },
  ret: { fontSize: 48, fontWeight: "800", color: K.kirmizi, marginTop: 8 },
  gerekce: { fontSize: 18, color: K.soluk, marginTop: 6, lineHeight: 25 },
  retGerekce: { color: K.yazi, fontSize: 22, lineHeight: 30 },
  kaynak: { fontSize: 14, color: K.soluk, marginTop: 4 },
  gorev: { marginTop: 10, paddingLeft: 16 },
  gorevAd: { fontSize: 19, fontWeight: "600", color: K.yazi },
  gorevNokta: { fontSize: 17, color: K.soluk, marginLeft: 12 },
  gorevDurum: { fontSize: 18, fontWeight: "700", marginLeft: 12 },

  kartBant: { backgroundColor: K.vurgu, paddingVertical: 22, paddingHorizontal: 40 },
  kartBantMetin: { fontSize: 34, fontWeight: "700", color: K.bg, lineHeight: 42 },
  kartBantSoru: { fontSize: 22, fontWeight: "600", color: K.bg, marginTop: 12 },

  olay: { flexDirection: "row", paddingVertical: 5 },
  olayZ: { fontSize: 15, color: K.soluk, width: 78, fontVariant: ["tabular-nums"] },
  olayMetin: { fontSize: 17, flex: 1, lineHeight: 23, color: K.yazi },

  defterSatir: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: K.cizgi, paddingVertical: 5 },
  defterHucre: { fontSize: 15, color: K.yazi, fontVariant: ["tabular-nums"] },

  elSatir: { flexDirection: "row", alignItems: "baseline", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: K.cizgi },
  elAd: { fontSize: 18, fontWeight: "700", color: K.yazi },
  elTip: { fontSize: 15, color: K.soluk, marginLeft: 10 },
  elBurada: { fontSize: 15, color: K.yesil, marginLeft: 10 },
  elCuzdan: { fontSize: 18, fontWeight: "600", color: K.yazi, fontVariant: ["tabular-nums"] },
});
