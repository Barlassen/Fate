import React, { useState } from "react";
import {
  Platform,
  Pressable,
  View,
  Text,
  StatusBar as NativeStatus,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Theme, B, Y } from "./src/ui";
import Gonderen from "./src/ekranlar/Gonderen";
import El from "./src/ekranlar/El";
import SucOrtagi from "./src/ekranlar/SucOrtagi";
import Ayar from "./src/ekranlar/Ayar";

const screens = { gonderen: Gonderen, el: El, ortak: SucOrtagi, ayar: Ayar };
function initial() {
  if (Platform.OS !== "web") return {};
  const q = new URLSearchParams(window.location.search);
  return { rol: q.get("rol"), id: q.get("id"), kod: q.get("kod") };
}
function Link({ label, onPress, dark = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: "center" }}
    >
      <Text style={{ fontWeight: "600", color: dark ? "white" : "#545454" }}>{label}</Text>
    </Pressable>
  );
}
function Arrow({ dark }) {
  const color = dark ? "white" : "black";
  return (
    <View style={{ width: 30, height: 24, justifyContent: "center" }}>
      <View style={{ height: 2, backgroundColor: color }} />
      <View
        style={{
          position: "absolute",
          right: 1,
          width: 13,
          height: 13,
          borderRightWidth: 2,
          borderTopWidth: 2,
          borderColor: color,
          transform: [{ rotate: "45deg" }],
        }}
      />
    </View>
  );
}
// A stop-to-stop route and a stack of coins identify the two sides.
function Mark({ dark }) {
  if (dark)
    return (
      <View style={{ width: 65, height: 50 }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              top: 24 - i * 7,
              left: i * 2,
              width: 47,
              height: 18,
              borderRadius: 24,
              borderColor: "white",
              borderWidth: 2,
              backgroundColor: "black",
            }}
          />
        ))}
      </View>
    );
  return (
    <View style={{ width: 70, height: 50 }}>
      <View
        style={{
          position: "absolute",
          left: 7,
          top: 22,
          width: 47,
          height: 18,
          borderLeftWidth: 2,
          borderTopWidth: 2,
          borderColor: "black",
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 1,
          top: 32,
          width: 14,
          height: 14,
          borderRadius: 8,
          borderWidth: 3,
        }}
      />
      <View
        style={{ position: "absolute", left: 51, top: 16, width: 13, height: 13, backgroundColor: "black" }}
      />
    </View>
  );
}
function Opening({ go, last }) {
  const wide = useWindowDimensions().width >= 720;
  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        padding: 24,
        width: "100%",
        maxWidth: 960,
        alignSelf: "center",
        gap: 18,
      }}
    >
      <B style={{ fontSize: 34, letterSpacing: -1.5 }}>Modunu seç</B>
      <View style={{ flexDirection: wide ? "row" : "column", gap: 12 }}>
        {["gonderen", "el"].map((id, i) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => go(id)}
            style={{
              flexGrow: 1,
              flexBasis: wide ? 0 : "auto",
              padding: 22,
              minHeight: 184,
              backgroundColor: i ? "black" : "#F6F6F6",
              borderRadius: 8,
              justifyContent: "space-between",
              gap: 17,
            }}
          >
            <Mark dark={i} />
            <View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <B style={{ fontSize: 36, letterSpacing: -1.7, color: i ? "white" : "black" }}>
                  {i ? "Kazan" : "Gönder"}
                </B>
                <Arrow dark={i} />
              </View>
              <Y style={{ color: i ? "#AFAFAF" : "#545454" }}>
                {i ? "Bir görev yap, ücretini al." : "Birine tesadüf gönder."}
              </Y>
            </View>
          </Pressable>
        ))}
      </View>
      <View style={{ alignItems: "flex-start" }}>
        <Link label="Suç ortağıyım" onPress={() => go("ortak")} />
        {last && (
          <Link label={"Son modun: " + (last === "el" ? "Kazan" : "Gönder")} onPress={() => go(last)} />
        )}
      </View>
    </ScrollView>
  );
}
export default function App() {
  const [params] = useState(initial),
    [last, remember] = useState(() => {
      try {
        return ["gonderen", "el"].find((v) => v === localStorage.getItem("tesadufMod"));
      } catch {
        return null;
      }
    }),
    [role, setRole] = useState(Object.hasOwn(screens, params.rol) ? params.rol : ""),
    dark = role === "el";
  function go(r) {
    setRole(r);
    if (["el", "gonderen"].includes(r)) {
      remember(r);
      try {
        localStorage.setItem("tesadufMod", r);
      } catch {}
    }
  }
  const Screen = screens[role];
  return (
    <Theme.Provider value={dark}>
      <View
        style={{
          flex: 1,
          paddingTop: Platform.OS === "android" ? NativeStatus.currentHeight : 0,
          paddingBottom: Platform.OS === "android" ? 24 : 0,
          backgroundColor: dark ? "black" : "white",
        }}
      >
        <StatusBar style={dark ? "light" : "dark"} />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 12,
            minHeight: 58,
            borderBottomWidth: 1,
            borderColor: dark ? "#1F1F1F" : "#E2E2E2",
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mod seçimine dön"
            onPress={() => go("")}
            style={{ flex: 1, paddingLeft: 8 }}
          >
            <B style={{ fontSize: 24, letterSpacing: -1.35 }}>Tesadüf</B>
          </Pressable>
          {["el", "gonderen"].includes(role) && (
            <Link
              dark={dark}
              label={dark ? "Gönder’e geç" : "Kazan’a geç"}
              onPress={() => go(dark ? "gonderen" : "el")}
            />
          )}
          <Link
            dark={dark}
            label={role === "ayar" ? "Mod seç" : "Ayar"}
            onPress={() => go(role === "ayar" ? "" : "ayar")}
          />
        </View>
        {Screen ? <Screen baslangic={params} /> : <Opening go={go} last={last} />}
      </View>
    </Theme.Provider>
  );
}
