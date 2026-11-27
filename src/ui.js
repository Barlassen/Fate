import React, { createContext, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
  Vibration,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

export const R = {
  bg: "#F6F6F6",
  kart: "#FFF",
  yazi: "#000",
  soluk: "#545454",
  ana: "#000",
  ana2: "#FFC043",
  yesil: "#05A357",
  kirmizi: "#E11900",
  mavi: "#276EF1",
  cizgi: "#E2E2E2",
};
export const Theme = createContext(false);
export const MapPanel = createContext(false);
export const useDark = () => useContext(Theme);
export function B({ children, style }) {
  const dark = useDark();
  return (
    <Text
      style={[
        { fontSize: 18, fontWeight: "700", letterSpacing: -0.45, color: dark ? "white" : "black" },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Y({ children, soluk, style }) {
  const dark = useDark();
  return (
    <Text
      style={[
        {
          fontSize: soluk ? 14 : 16,
          lineHeight: soluk ? 20 : 23,
          color: dark ? (soluk ? "#AFAFAF" : "white") : soluk ? R.soluk : "black",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Ekran({ children, baslik, alt, sag }) {
  const dark = useDark(),
    panel = useContext(MapPanel);
  return (
    <View
      style={[
        {
          width: "100%",
          alignSelf: "center",
          maxWidth: panel ? 600 : 760,
          backgroundColor: dark ? "#141414" : "white",
        },
        panel
          ? { maxHeight: "100%", borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: "hidden" }
          : { flex: 1 },
      ]}
    >
      {panel && (
        <View
          style={{
            alignSelf: "center",
            width: 36,
            height: 4,
            borderRadius: 2,
            marginTop: 9,
            backgroundColor: dark ? "#545454" : "#AFAFAF",
          }}
        />
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: Platform.OS === "ios" ? 28 : 22, gap: 10 }}
      >
        {(baslik || sag) && (
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
            <View style={{ flex: 1 }}>
              {!!alt && <Y soluk>{alt}</Y>}
              <B style={{ fontSize: 32, letterSpacing: -1.4, lineHeight: 36 }}>{baslik}</B>
            </View>
            {sag}
          </View>
        )}
        {children}
      </ScrollView>
    </View>
  );
}
export const Kart = ({ children, style }) => (
  <View style={[{ paddingVertical: 10, gap: 8 }, style]}>{children}</View>
);
export function Btn({ title, onPress, tur = "ana", disabled, yukleniyor, style, kucuk }) {
  const dark = useDark(),
    primary = tur !== "acik",
    renkli = { yesil: R.yesil, kirmizi: R.kirmizi, mavi: R.mavi }[tur],
    bg = renkli || (dark ? (primary ? "#FFF" : "#1F1F1F") : primary ? "#000" : "#EEE"),
    ink = renkli ? "#FFF" : dark === primary ? "#000" : "#FFF";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || yukleniyor}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: "center",
          justifyContent: "center",
          minHeight: 48,
          paddingHorizontal: 16,
          marginVertical: 3,
          borderRadius: 8,
          backgroundColor: bg,
          opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
        },
        style,
      ]}
    >
      {yukleniyor ? (
        <ActivityIndicator color={ink} />
      ) : (
        <Text numberOfLines={kucuk ? 1 : undefined} style={{ fontSize: kucuk ? 14 : 16, fontWeight: "700", color: ink }}>{title}</Text>
      )}
    </Pressable>
  );
}
export function Girdi({ etiket, style, ...p }) {
  const dark = useDark();
  return (
    <View style={{ gap: 6, marginVertical: 5 }}>
      {!!etiket && <Y soluk>{etiket}</Y>}
      <TextInput
        accessibilityLabel={etiket || p.placeholder}
        placeholderTextColor={dark ? "#AFAFAF" : "#757575"}
        {...p}
        style={[
          {
            fontSize: 17,
            color: dark ? "white" : "black",
            backgroundColor: dark ? "#1F1F1F" : "#F6F6F6",
            borderRadius: 8,
            padding: 13,
            minHeight: p.multiline ? 74 : 48,
          },
          style,
        ]}
      />
    </View>
  );
}
export function Cip({ title, secili, onPress }) {
  const dark = useDark();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!secili }}
      onPress={onPress}
      style={{
        paddingHorizontal: 13,
        paddingVertical: 9,
        marginRight: 6,
        marginBottom: 6,
        borderRadius: 18,
        backgroundColor: dark ? (secili ? "white" : "#1F1F1F") : secili ? "black" : "#EEE",
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: "600", color: dark === !!secili ? "black" : "white" }}>
        {title}
      </Text>
    </Pressable>
  );
}
export const Hata = ({ metin }) => (metin ? <Y style={{ color: R.kirmizi }}>{metin}</Y> : null);
export const Bant = ({ metin, renk = R.ana2 }) =>
  metin ? (
    <View style={{ paddingVertical: 12, paddingHorizontal: 14, backgroundColor: renk, borderRadius: 8 }}>
      <Text style={{ fontSize: 16, fontWeight: "700", color: "#000" }}>{metin}</Text>
    </View>
  ) : null;
export function titret() {
  if (Platform.OS === "web") {
    try {
      navigator.vibrate?.([200, 100, 200]);
    } catch {}
  } else Vibration.vibrate([0, 300, 150, 300]);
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
