// ORTAK DOSYA — sahibi: koordinatör. Rol seçici + ekran yönlendirme.
// Web'de doğrudan açmak için: ?rol=gonderen | ?rol=el&id=E1 | ?rol=ortak&kod=1234 | ?rol=sahne | ?rol=ayar
import React, { useState } from "react";
import { View, Text, Pressable, Platform, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { R } from "./src/ui";
import Gonderen from "./src/ekranlar/Gonderen";
import El from "./src/ekranlar/El";
import SucOrtagi from "./src/ekranlar/SucOrtagi";
import Sahne from "./src/ekranlar/Sahne";
import Ayar from "./src/ekranlar/Ayar";

const ROLLER = [
  { id: "gonderen", ad: "Gönder", C: Gonderen },
  { id: "el", ad: "El", C: El },
  { id: "ortak", ad: "Ortak", C: SucOrtagi },
  { id: "sahne", ad: "Sahne", C: Sahne },
  { id: "ayar", ad: "Ayar", C: Ayar },
];

function ilkParametreler() {
  if (Platform.OS !== "web" || typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  return { rol: q.get("rol"), id: q.get("id"), kod: q.get("kod") };
}

export default function App() {
  const p = ilkParametreler();
  const [rol, setRol] = useState(ROLLER.some((r) => r.id === p.rol) ? p.rol : "gonderen");
  const Aktif = ROLLER.find((r) => r.id === rol).C;
  return (
    <View style={{ flex: 1, backgroundColor: R.bg }}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>
        <Aktif baslangic={p} rolDegistir={setRol} />
      </View>
      <View style={st.alt}>
        {ROLLER.map((r) => (
          <Pressable key={r.id} onPress={() => setRol(r.id)} style={st.sekme}>
            <Text style={[st.sekmeYazi, rol === r.id && st.sekmeAktif]}>{r.ad}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  alt: { flexDirection: "row", borderTopWidth: 1, borderTopColor: R.cizgi, backgroundColor: "#fff", paddingBottom: Platform.OS === "web" ? 6 : 18, paddingTop: 6 },
  sekme: { flex: 1, alignItems: "center", paddingVertical: 8 },
  sekmeYazi: { fontSize: 14, color: R.soluk, paddingBottom: 3, borderBottomWidth: 2, borderBottomColor: "transparent" },
  sekmeAktif: { color: R.yazi, fontWeight: "700", borderBottomColor: R.yazi },
});
