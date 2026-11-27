// ORTAK DOSYA — sahibi: koordinatör. Ekran ajanları bu dosyayı DEĞİŞTİRMEZ; ekrana özel stil kendi dosyalarında.
import React from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Platform, StatusBar, Vibration, ActivityIndicator } from "react-native";
import * as ImagePicker from "expo-image-picker";

export const R = {
  bg: "#FFF8EF", kart: "#FFFFFF", yazi: "#1E1B18", soluk: "#7A6F66", ana: "#E8553A", ana2: "#FFD23F",
  yesil: "#2E9E5B", kirmizi: "#C8372D", mavi: "#2F6FDE", cizgi: "#EFE3D3",
};

export function Ekran({ children, baslik, alt, sag }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: R.bg }} contentContainerStyle={st.ekran} keyboardShouldPersistTaps="handled">
      {baslik ? (
        <View style={st.ust}>
          <View style={{ flex: 1 }}>
            <Text style={st.baslik}>{baslik}</Text>
            {alt ? <Text style={st.alt}>{alt}</Text> : null}
          </View>
          {sag}
        </View>
      ) : null}
      {children}
    </ScrollView>
  );
}

export const Kart = ({ children, style, renk }) => <View style={[st.kart, renk && { borderLeftWidth: 5, borderLeftColor: renk }, style]}>{children}</View>;
export const B = ({ children, style }) => <Text style={[st.b, style]}>{children}</Text>;
export const Y = ({ children, style, soluk }) => <Text style={[st.y, soluk && { color: R.soluk }, style]}>{children}</Text>;

export function Btn({ title, onPress, tur = "ana", disabled, yukleniyor, style }) {
  const renk = { ana: R.ana, yesil: R.yesil, kirmizi: R.kirmizi, mavi: R.mavi, acik: "#EEE6DA" }[tur] || R.ana;
  return (
    <Pressable onPress={disabled || yukleniyor ? undefined : onPress} style={({ pressed }) => [st.btn, { backgroundColor: renk, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}>
      {yukleniyor ? <ActivityIndicator color="#fff" /> : <Text style={[st.btnYazi, tur === "acik" && { color: R.yazi }]}>{title}</Text>}
    </Pressable>
  );
}

export function Girdi({ etiket, ...p }) {
  return (
    <View style={{ marginBottom: 10 }}>
      {etiket ? <Text style={st.etiket}>{etiket}</Text> : null}
      <TextInput placeholderTextColor="#B3A79B" style={[st.girdi, p.multiline && { minHeight: 70, textAlignVertical: "top" }]} {...p} />
    </View>
  );
}

export function Cip({ title, secili, onPress }) {
  return (
    <Pressable onPress={onPress} style={[st.cip, secili && { backgroundColor: R.yazi, borderColor: R.yazi }]}>
      <Text style={[st.cipYazi, secili && { color: "#fff" }]}>{title}</Text>
    </Pressable>
  );
}

export const Hata = ({ metin }) => (metin ? <Text style={st.hata}>{metin}</Text> : null);

// Uyarı bandı (ör. "Hedef geliyor, dikkat!")
export const Bant = ({ metin, renk = R.ana2, yaziRenk = R.yazi }) => (metin ? <View style={[st.bant, { backgroundColor: renk }]}><Text style={[st.bantYazi, { color: yaziRenk }]}>{metin}</Text></View> : null);

export function titret() {
  if (Platform.OS === "web") { try { navigator.vibrate?.([200, 100, 200]); } catch {} }
  else Vibration.vibrate([0, 300, 150, 300]);
}

// Kamera ya da galeri → base64 jpeg (küçültülmüş). Web'de dosya seçici açılır.
export async function fotoCek({ kamera = true } = {}) {
  const ayar = { mediaTypes: ["images"], base64: true, quality: 0.35, allowsEditing: false };
  try {
    if (kamera && Platform.OS !== "web") {
      const izin = await ImagePicker.requestCameraPermissionsAsync();
      if (!izin.granted) return null;
      const r = await ImagePicker.launchCameraAsync(ayar);
      return r.canceled ? null : { uri: r.assets[0].uri, base64: r.assets[0].base64 };
    }
    const r = await ImagePicker.launchImageLibraryAsync(ayar);
    if (r.canceled) return null;
    const a = r.assets[0];
    let b64 = a.base64;
    if (!b64 && a.uri?.startsWith("data:")) b64 = a.uri.split(",")[1];
    return { uri: a.uri, base64: b64 };
  } catch {
    return null;
  }
}

const st = StyleSheet.create({
  ekran: { padding: 16, paddingTop: (Platform.OS === "android" ? StatusBar.currentHeight || 24 : 12) + 8, paddingBottom: 60, maxWidth: 720, width: "100%", alignSelf: "center" },
  ust: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  baslik: { fontSize: 26, fontWeight: "800", color: R.yazi },
  alt: { fontSize: 14, color: R.soluk, marginTop: 2 },
  kart: { backgroundColor: R.kart, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: R.cizgi },
  b: { fontSize: 17, fontWeight: "700", color: R.yazi, marginBottom: 4 },
  y: { fontSize: 15, color: R.yazi, lineHeight: 21 },
  btn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, alignItems: "center", marginVertical: 5 },
  btnYazi: { color: "#fff", fontWeight: "800", fontSize: 16 },
  etiket: { fontSize: 13, fontWeight: "700", color: R.soluk, marginBottom: 4 },
  girdi: { backgroundColor: "#fff", borderWidth: 1, borderColor: R.cizgi, borderRadius: 12, padding: 12, fontSize: 16, color: R.yazi },
  cip: { borderWidth: 1, borderColor: R.cizgi, backgroundColor: "#fff", borderRadius: 20, paddingVertical: 7, paddingHorizontal: 12, marginRight: 6, marginBottom: 6 },
  cipYazi: { fontSize: 14, color: R.yazi, fontWeight: "600" },
  hata: { color: R.kirmizi, marginVertical: 6, fontWeight: "600" },
  bant: { borderRadius: 14, padding: 14, marginBottom: 12 },
  bantYazi: { fontSize: 18, fontWeight: "800", textAlign: "center" },
});
