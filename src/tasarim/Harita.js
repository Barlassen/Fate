import React, { useState } from "react";
import { Image, Platform, Pressable, Text, View, StyleSheet } from "react-native";
import { MapPanel, useDark } from "../ui";
import { t, tv, useDil } from "../dil";

const SURPRIZ_TR = { notlu_bardak: "Notlu bardak", ikram: "İkram", iltifat_karti: "İltifat kartı", alkis: "Alkış", sarki: "Şarkı", odenmis_hesap: "Ödenmiş hesap", tek_dal_cicek: "Tek dal çiçek", bulunan_zarf: "Bulunan zarf", kitap_ayraci: "Kitap ayracı", parola: "Parola" };
const SURPRIZ_EN = { notlu_bardak: "Note on a cup", ikram: "Treat", iltifat_karti: "Compliment card", alkis: "Applause", sarki: "Song", odenmis_hesap: "Paid bill", tek_dal_cicek: "Single flower", bulunan_zarf: "Found envelope", kitap_ayraci: "Bookmark", parola: "Password line" };
const buyukHarf = (x) => (x ? x.charAt(0).toLocaleUpperCase("tr") + x.slice(1) : x);
function etiket(n) {
  const tipler = [...new Set((n.eller || []).map((e) => e.tip))];
  if (!tipler.length) return n.ad;
  return tipler.map((tp) => buyukHarf(tv("tip." + tp, tp))).join(", ");
}

// Harita: CARTO karoları (Web Mercator, zoom 17). Native'de filtre, boyut yoklaması ve
// OSM yedeği yok; bunlar Android/iOS'ta çökmeye ya da boş haritaya yol açıyordu.
const ZOOM = 17;
const TILE = 256;
const WORLD = TILE * 2 ** ZOOM;
const MERKEZ = { lat: 41.0306, lng: 29.2598 };

function piksel(lat, lng) {
  const sin = Math.sin((lat * Math.PI) / 180);
  return [((lng + 180) / 360) * WORLD, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * WORLD];
}
function konum(px, py) {
  const lng = (px / WORLD) * 360 - 180;
  const n = Math.PI * (1 - (2 * py) / WORLD);
  const lat = (Math.atan(Math.sinh(n)) * 180) / Math.PI;
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
}
// Esri gri tuval karoları anahtarsız çalışıyor (CARTO artık anahtar istiyor, OSM telefondan gelen isteği engelliyor).
// Bu katman zoom 16'ya kadar veri veriyor; z16 karolarını 2 kat büyük (512 px) çizerek z17 görünümü elde ediyoruz.
const KARO_Z = 16;
const KARO = 512;
const karoAdresi = (dark, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${dark ? "Dark" : "Light"}_Gray_Base/MapServer/tile/${KARO_Z}/${y}/${x}`;

class HataSiniri extends React.Component {
  constructor(p) { super(p); this.state = { hata: false }; }
  static getDerivedStateFromError() { return { hata: true }; }
  componentDidCatch() {}
  render() {
    if (this.state.hata) return <View style={{ flex: 1, backgroundColor: this.props.dark ? "#1F1F1F" : "#EEE" }}>{this.props.yedek}</View>;
    return this.props.children;
  }
}

function HaritaIc({ points = [], selected, onSelect, children, overlay, pin, onPin, merkez, rota, ben }) {
  const dark = useDark();
  const { dil } = useDil();
  const [acik, setAcik] = useState(null);
  const [boyut, setBoyut] = useState({ width: 0, height: 0 });
  const [panel, setPanel] = useState(0);
  const [cx, cy] = piksel(merkez?.lat ?? MERKEZ.lat, merkez?.lng ?? MERKEZ.lng);
  const { width, height } = boyut;
  const gorunen = Math.max(0, height - panel);
  const sol = cx - width / 2;
  const ust = cy - gorunen / 2;

  const karolar = [];
  if (width > 0 && height > 0) {
    for (let y = Math.floor(ust / KARO); y <= Math.floor((ust + gorunen + 16) / KARO); y++) {
      for (let x = Math.floor(sol / KARO); x <= Math.floor((sol + width) / KARO); x++) {
        karolar.push(
          <Image
            key={`${dark ? "d" : "l"}${x},${y}`}
            accessible={false}
            source={{ uri: karoAdresi(dark, x, y) }}
            style={{ position: "absolute", left: x * KARO - sol, top: y * KARO - ust, width: KARO, height: KARO }}
          />
        );
      }
    }
  }

  const dokun = (e) => {
    if (acik) { setAcik(null); return; }
    if (!onPin) return;
    const { locationX, locationY } = e.nativeEvent;
    if (!Number.isFinite(locationX) || !Number.isFinite(locationY)) return;
    onPin(konum(sol + locationX, ust + locationY));
  };

  const isaret = (lat, lng) => {
    const [x, y] = piksel(lat, lng);
    return { left: x - sol, top: y - ust };
  };

  return (
    <View onLayout={(e) => setBoyut(e.nativeEvent.layout)} style={{ flex: 1, overflow: "hidden", backgroundColor: dark ? "#1F1F1F" : "#EEE" }}>
      <Pressable disabled={!onPin && !acik} onPress={dokun} style={StyleSheet.absoluteFill}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>{karolar}</View>
      </Pressable>

      {Array.isArray(rota) && rota.length > 1
        ? rota.slice(1).map((b, i) => {
            const a = rota[i];
            if (!a || !b || !Number.isFinite(a.lat) || !Number.isFinite(b.lat)) return null;
            const p1 = isaret(a.lat, a.lng), p2 = isaret(b.lat, b.lng);
            const dx = p2.left - p1.left, dy = p2.top - p1.top;
            const uz = Math.sqrt(dx * dx + dy * dy);
            if (uz < 1) return null;
            return (
              <View
                key={"r" + i}
                pointerEvents="none"
                style={{ position: "absolute", left: (p1.left + p2.left) / 2 - uz / 2, top: (p1.top + p2.top) / 2 - 2, width: uz, height: 4, borderRadius: 2, backgroundColor: dark ? "#FFFFFF" : "#000000", transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }] }}
              />
            );
          })
        : null}

      {ben && Number.isFinite(ben.lat) && Number.isFinite(ben.lng) ? (
        <View pointerEvents="none" style={{ position: "absolute", left: isaret(ben.lat, ben.lng).left - 9, top: isaret(ben.lat, ben.lng).top - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: "#276EF1", borderWidth: 3, borderColor: "#FFFFFF" }} />
      ) : null}

      {points
        .filter((n) => Number.isFinite(n.lat) && Number.isFinite(n.lng))
        .map((n) => {
          const p = isaret(n.lat, n.lng);
          const aktif = selected === n.ad || acik === n.ad;
          const yazi = etiket(n);
          return (
            <Pressable
              key={n.ad}
              onPress={() => { setAcik(acik === n.ad ? null : n.ad); if (onSelect) onSelect(n.ad); }}
              accessibilityLabel={n.ad}
              style={{ position: "absolute", alignItems: "center", left: p.left - 70, top: p.top - 38, width: 140 }}
            >
              <View style={{ paddingHorizontal: 10, height: 30, borderRadius: 15, backgroundColor: aktif ? "#276EF1" : dark ? "#FFFFFF" : "#000000", borderColor: dark ? "#000000" : "#FFFFFF", borderWidth: 2, alignItems: "center", justifyContent: "center", maxWidth: 140 }}>
                <Text numberOfLines={1} style={{ color: aktif || !dark ? "#FFFFFF" : "#000000", fontWeight: "700", fontSize: 13 }}>{yazi}</Text>
              </View>
              <View style={{ height: 6, width: 2, backgroundColor: aktif ? "#276EF1" : dark ? "#FFFFFF" : "#000000" }} />
            </Pressable>
          );
        })}

      {(() => {
        const n = acik && points.find((x) => x.ad === acik);
        if (!n || !Number.isFinite(n.lat)) return null;
        const p = isaret(n.lat, n.lng);
        const en = dil === "en";
        const genislik = Math.min(260, Math.max(200, width - 24));
        const solK = Math.max(12, Math.min(width - genislik - 12, p.left - genislik / 2));
        const ustK = Math.max(8, p.top - 46 - 12 - 40 - 64 * Math.min(3, (n.eller || []).length));
        return (
          <View style={{ position: "absolute", left: solK, top: ustK, width: genislik, backgroundColor: dark ? "#141414" : "#FFFFFF", borderRadius: 8, borderWidth: 1, borderColor: dark ? "#2A2A2A" : "#E2E2E2", padding: 12 }}>
            <Text style={{ fontWeight: "800", fontSize: 16, color: dark ? "#FFFFFF" : "#000000" }}>{n.ad}</Text>
            {(n.eller || []).slice(0, 3).map((e) => (
              <View key={e.id} style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: dark ? "#2A2A2A" : "#EEEEEE" }}>
                <Text style={{ fontWeight: "700", color: dark ? "#FFFFFF" : "#000000" }}>
                  {buyukHarf(tv("tip." + e.tip, e.tip))}{e.burada ? (en ? ", online" : ", şu an burada") : ""}
                </Text>
                <Text style={{ color: dark ? "#AFAFAF" : "#545454", marginTop: 2 }}>
                  {(e.jestler || []).map((j) => (en ? SURPRIZ_EN : SURPRIZ_TR)[j] || j).join(", ")}
                </Text>
                {e.takvim ? <Text style={{ color: dark ? "#757575" : "#757575", fontSize: 12, marginTop: 2 }}>{e.takvim}</Text> : null}
              </View>
            ))}
            {(n.eller || []).length > 3 ? <Text style={{ color: "#757575", marginTop: 6, fontSize: 12 }}>+{n.eller.length - 3}</Text> : null}
          </View>
        );
      })()}

      {pin && Number.isFinite(pin.lat) && Number.isFinite(pin.lng) ? (
        <View pointerEvents="none" style={{ position: "absolute", alignItems: "center", width: 24, left: isaret(pin.lat, pin.lng).left - 12, top: isaret(pin.lat, pin.lng).top - 30 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#276EF1", borderWidth: 3, borderColor: "#FFFFFF" }} />
          <View style={{ height: 8, width: 2, backgroundColor: "#276EF1" }} />
        </View>
      ) : null}

      <Text style={{ position: "absolute", bottom: panel + 4, right: 5, fontSize: 10, color: dark ? "#FFFFFF" : "#545454", backgroundColor: dark ? "#141414" : "#FFFFFF" }}>
        Harita: Esri
      </Text>
      {overlay}
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: "flex-end" }]}>
        <View pointerEvents="box-none" onLayout={(e) => setPanel(e.nativeEvent.layout.height)} style={{ maxHeight: height ? height * 0.7 : "70%", width: "100%", alignItems: "center" }}>
          <MapPanel.Provider value={true}>{children}</MapPanel.Provider>
        </View>
      </View>
    </View>
  );
}

// Props: points [{ad,lat,lng}], selected, onSelect(ad), children (alt panel), overlay,
// pin {lat,lng} (mavi işaret), onPin({lat,lng}) (haritaya dokununca), merkez {lat,lng},
// rota [{lat,lng}, ...] (sırayla çizgiyle bağlanır), ben {lat,lng} (kullanıcının konumu, mavi nokta).
export default function Harita(props) {
  const dark = useDark();
  return (
    <HataSiniri dark={dark} yedek={<View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: "flex-end", alignItems: "center" }]}><MapPanel.Provider value={true}>{props.children}</MapPanel.Provider></View>}>
      <HaritaIc {...props} />
    </HataSiniri>
  );
}

export { piksel, konum, MERKEZ };
