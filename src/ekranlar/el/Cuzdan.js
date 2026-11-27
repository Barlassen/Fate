// Tesadüfçü cüzdanı: bakiye, IBAN'a çekim (AI onaylar), geçmiş. Kullanım: <Cuzdan el={el} yenile={yenile} geri={...} />
import React, { useContext, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { cekimYap, tl } from "../../api";
import { B, Y, Btn, Girdi, R, useDark, MapPanel } from "../../ui";
import { useDil } from "../../dil";
import { IslemHatasi } from "./ortak";

const METIN = {
  tr: {
    bakiye: "Bakiye",
    iban: "IBAN",
    ibanEksik: "IBAN TR ile başlar ve 26 karakterdir.",
    tutar: "Tutar (TL)",
    tutarBos: "Boş bırakırsan tüm bakiye çekilir.",
    tutarFazla: "Tutar bakiyeyi aşıyor.",
    bakiyeYok: "Çekilecek bakiye yok.",
    cek: "Parayı çek",
    onaylandi: "Onaylandı",
    reddedildi: "Reddedildi",
    AI: "AI kararı",
    kural: "kural",
    gecmis: "Geçmiş",
    gecmisBos: "Henüz çekim talebi yok.",
    geri: "Geri",
    demo: "Para sanki para; demo.",
  },
  en: {
    bakiye: "Balance",
    iban: "IBAN",
    ibanEksik: "An IBAN starts with TR and has 26 characters.",
    tutar: "Amount (TL)",
    tutarBos: "Leave empty to withdraw the full balance.",
    tutarFazla: "Amount exceeds your balance.",
    bakiyeYok: "No balance to withdraw.",
    cek: "Withdraw",
    onaylandi: "Approved",
    reddedildi: "Rejected",
    AI: "AI decision",
    kural: "rule",
    gecmis: "History",
    gecmisBos: "No withdrawal requests yet.",
    geri: "Back",
    demo: "Play money; demo.",
  },
};

const HATA_EN = {
  "IBAN geçersiz": "Invalid IBAN. Check the number and try again.",
  "Tutar cüzdanı aşıyor": "Amount exceeds your balance.",
  "Tesadüfçü bulunamadı": "Tesadüf agent not found.",
};
const HATA_TR = {
  "IBAN geçersiz": "IBAN geçersiz. Numarayı kontrol edip tekrar dene.",
};

// "tr12 0006..." → "TR12 0006 ..."; en fazla 26 karakter.
export function ibanBicimle(s) {
  let h = String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^\d/.test(h)) h = "TR" + h;
  h = h.slice(0, 26);
  return h.replace(/(.{4})/g, "$1 ").trim();
}
const ibanHam = (s) => String(s || "").replace(/\s+/g, "");

// "12,5" → 1250 kuruş; boş → null; geçersiz → NaN
export function kurusa(s) {
  const t = String(s || "").trim().replace(/\s+/g, "");
  if (!t) return null;
  const n = Number(t.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : NaN;
}

function useRenk() {
  const dark = useDark();
  return dark
    ? { dark, zemin: "#141414", yuzey: "#1F1F1F", cizgi: "#1F1F1F", yazi: "#FFF", gri: "#757575", soluk: "#AFAFAF" }
    : { dark, zemin: "#FFF", yuzey: "#F6F6F6", cizgi: "#EEEEEE", yazi: "#000", gri: "#757575", soluk: "#545454" };
}

const kaynakAdi = (k, m) => (k === "AI" ? m.AI : k === "kural" ? m.kural : k || "");

export default function Cuzdan({ el, yenile, geri }) {
  const { dil } = useDil();
  const m = METIN[dil] || METIN.en;
  const r = useRenk();
  const panel = useContext(MapPanel);
  const [iban, setIban] = useState("");
  const [tutarMetin, setTutarMetin] = useState("");
  const [sonuc, setSonuc] = useState(null);
  const [hata, setHata] = useState("");
  const [mesgul, setMesgul] = useState(false);
  const kilit = useRef(false);

  const bakiye = el?.cuzdan || 0;
  const ham = ibanHam(iban);
  const ibanTamam = /^TR\d{24}$/.test(ham);
  const tutar = kurusa(tutarMetin);
  const tutarHatali = Number.isNaN(tutar);
  const tutarFazla = Number.isFinite(tutar) && tutar > bakiye;
  const hazir = ibanTamam && !tutarHatali && !tutarFazla && bakiye > 0;

  async function cek() {
    if (!hazir || kilit.current) return;
    kilit.current = true;
    setMesgul(true);
    setHata("");
    setSonuc(null);
    try {
      const y = await cekimYap(el.id, { iban: ham, ...(tutar ? { tutar } : {}) });
      setSonuc(y.cekim);
      if (y.cekim?.onay) setTutarMetin("");
    } catch (e) {
      const h = e.message || "";
      setHata(dil === "en" ? HATA_EN[h] || h : HATA_TR[h] || h);
    } finally {
      kilit.current = false;
      setMesgul(false);
      try {
        await yenile?.();
      } catch {}
    }
  }

  const cekimler = el?.cekimler || [];
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[{ width: "100%", backgroundColor: r.zemin }, panel ? { maxHeight: "100%" } : { flex: 1 }]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          width: "100%",
          maxWidth: 600,
          alignSelf: "center",
          paddingHorizontal: 22,
          paddingTop: 18,
          paddingBottom: Platform.OS === "ios" ? 28 : 22,
          gap: 10,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Y soluk>{m.bakiye}</Y>
            <B style={{ fontSize: 44, letterSpacing: -1.8, lineHeight: 50 }}>{tl(bakiye)}</B>
          </View>
          {!!geri && <Btn kucuk tur="acik" title={m.geri} onPress={geri} style={{ minHeight: 40 }} />}
        </View>

        <Girdi
          etiket={m.iban}
          value={iban}
          onChangeText={(s) => setIban(ibanBicimle(s))}
          placeholder="TR00 0000 0000 0000 0000 0000 00"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={32}
          style={{ fontVariant: ["tabular-nums"], letterSpacing: 0.5 }}
        />
        {!!ham && !ibanTamam && <Text style={{ fontSize: 13, color: r.gri, marginTop: -4 }}>{m.ibanEksik}</Text>}
        <Girdi
          etiket={m.tutar}
          value={tutarMetin}
          onChangeText={(s) => setTutarMetin(s.replace(/[^\d.,]/g, "").slice(0, 12))}
          placeholder={((bakiye || 0) / 100).toLocaleString("tr-TR", { maximumFractionDigits: 2 })}
          keyboardType="decimal-pad"
        />
        <Text style={{ fontSize: 13, color: tutarFazla || tutarHatali ? R.kirmizi : r.gri, marginTop: -4 }}>
          {bakiye <= 0 ? m.bakiyeYok : tutarFazla || tutarHatali ? m.tutarFazla : m.tutarBos}
        </Text>
        <IslemHatasi hata={hata} />
        <Btn title={m.cek} onPress={cek} disabled={!hazir} yukleniyor={mesgul} />

        {sonuc && (
          <View style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 8, backgroundColor: r.yuzey, gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: sonuc.onay ? R.yesil : R.kirmizi }}>
                {sonuc.onay ? m.onaylandi : m.reddedildi}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: "700", color: r.yazi }}>{tl(sonuc.tutar)}</Text>
            </View>
            {!!sonuc.gerekce && <Text style={{ fontSize: 15, lineHeight: 21, color: r.yazi }}>{sonuc.gerekce}</Text>}
            <Text style={{ fontSize: 13, color: r.gri }}>
              {[kaynakAdi(sonuc.kaynak, m), sonuc.iban].filter(Boolean).join(", ")}
            </Text>
          </View>
        )}

        <B style={{ marginTop: 14 }}>{m.gecmis}</B>
        {!cekimler.length ? (
          <Y soluk>{m.gecmisBos}</Y>
        ) : (
          <View style={{ borderTopWidth: 1, borderColor: r.cizgi }}>
            {cekimler.map((c, i) => (
              <View key={(c.z || "") + i} style={{ paddingVertical: 11, borderBottomWidth: 1, borderColor: r.cizgi, gap: 2 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700", color: r.yazi }}>{tl(c.tutar)}</Text>
                  <Text style={{ flex: 1, fontSize: 14, color: r.soluk }}>{c.iban}</Text>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: c.onay ? R.yesil : R.kirmizi }}>
                    {c.onay ? m.onaylandi : m.reddedildi}
                  </Text>
                </View>
                {!!c.gerekce && <Text style={{ fontSize: 14, lineHeight: 19, color: r.soluk }}>{c.gerekce}</Text>}
                <Text style={{ fontSize: 13, lineHeight: 18, color: r.gri }}>
                  {[c.z, kaynakAdi(c.kaynak, m)].filter(Boolean).join(", ")}
                </Text>
              </View>
            ))}
          </View>
        )}
        <Text style={{ fontSize: 13, color: r.gri, marginTop: 10 }}>{m.demo}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
