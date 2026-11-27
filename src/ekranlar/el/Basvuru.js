// Tesadüfçü doğrulama: kimlik + adli sicil yükleme, AI incelemesi. Kullanım: <Basvuru el={el} yenile={yenile} />
import React, { useContext, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { basvuruGonder } from "../../api";
import { B, Y, Btn, Girdi, R, fotoCek, useDark, MapPanel } from "../../ui";
import { useDil } from "../../dil";
import { IslemHatasi } from "./ortak";

const METIN = {
  tr: {
    baslik: "Hesabını doğrula",
    aciklama: "Fate'te insan çalışan yok. Belgelerini yapay zekâ inceler, karar verince siler.",
    adSoyad: "Ad soyad",
    dogumYili: "Doğum yılı",
    kimlik: "Kimlik kartı",
    sicil: "Adli sicil kaydı",
    selfie: "Yüz fotoğrafı",
    zorunlu: "Zorunlu",
    istege: "İsteğe bağlı",
    sicilAlt: "e-Devlet'ten alınan belge, son 6 ay.",
    cek: "Fotoğraf çek",
    galeri: "Galeriden seç",
    degistir: "Değiştir",
    secildi: "Eklendi",
    riza: "Kimlik ve adli sicil belgelerimin doğrulama için işlenmesine açık rıza veriyorum.",
    gonder: "Gönder",
    eksikBelge: "Kimlik kartı ve adli sicil kaydı gerekli.",
    rizaGerek: "Göndermek için onay kutusunu işaretle.",
    inceliyor: "Yapay zekâ belgelerini inceliyor",
    inceliyorAlt: "Bu 20 saniye kadar sürebilir. Ekrandan çıkma.",
    inceleniyor: "İnceleniyor",
    bekle: "Karar verilince bu ekran kendiliğinden güncellenir. Onaylanınca tesadüfçü olarak görev alırsın.",
    reddedildi: "Başvurun reddedildi",
    eksik: "Belge eksik ya da okunmuyor",
    yeniden: "Yeniden yükle",
    onaylandi: "Hesabın onaylandı",
    alt: "Belgeler şifreli saklanır ve karar verilince silinir.",
    gecti: "Geçti",
    kaldi: "Kaldı",
    belirsiz: "Belirsiz",
    okunamadi: "Fotoğraf okunamadı. Tekrar dene.",
    kimlik_okunur: "Kimlik okunuyor",
    ad_eslesiyor: "Ad eşleşiyor",
    yas_18: "18 yaş üstü",
    kimlik_gecerli: "Kimlik geçerli",
    sicil_temiz: "Adli sicil temiz",
    sicil_guncel: "Adli sicil güncel",
    oynanmamis: "Belgede oynama yok",
  },
  en: {
    baslik: "Verify your account",
    aciklama: "Fate has no human staff. An AI reviews your documents and deletes them once it decides.",
    adSoyad: "Full name",
    dogumYili: "Birth year",
    kimlik: "ID card",
    sicil: "Criminal record certificate",
    selfie: "Face photo",
    zorunlu: "Required",
    istege: "Optional",
    sicilAlt: "From e-Devlet, issued in the last 6 months.",
    cek: "Take photo",
    galeri: "Choose from gallery",
    degistir: "Change",
    secildi: "Added",
    riza: "I give explicit consent for my ID and criminal record documents to be processed for verification.",
    gonder: "Submit",
    eksikBelge: "ID card and criminal record certificate are required.",
    rizaGerek: "Tick the consent box to submit.",
    inceliyor: "The AI is reviewing your documents",
    inceliyorAlt: "This takes up to 20 seconds. Stay on this screen.",
    inceleniyor: "In review",
    bekle: "This screen updates on its own once a decision is made. When approved, you can take jobs as a Tesadüf agent.",
    reddedildi: "Your application was rejected",
    eksik: "A document is missing or unreadable",
    yeniden: "Upload again",
    onaylandi: "Your account is approved",
    alt: "Documents are stored encrypted and deleted once a decision is made.",
    gecti: "Passed",
    kaldi: "Failed",
    belirsiz: "Unclear",
    okunamadi: "The photo could not be read. Try again.",
    kimlik_okunur: "ID readable",
    ad_eslesiyor: "Name matches",
    yas_18: "Over 18",
    kimlik_gecerli: "ID valid",
    sicil_temiz: "Record clean",
    sicil_guncel: "Record recent",
    oynanmamis: "Not tampered",
  },
};

const HATA_EN = {
  "Hesabın zaten onaylı": "Your account is already approved.",
  "Başvurun inceleniyor": "Your application is already in review.",
  "Belgelerinin işlenmesine onay vermelisin": "You need to consent to document processing.",
  "Kimlik ve adli sicil belgesi gerekli": "ID and criminal record certificate are required.",
  "Belge okunamadı, tekrar çek": "A document could not be read. Take it again.",
  "Tesadüfçü bulunamadı": "Tesadüf agent not found.",
};

function useRenk() {
  const dark = useDark();
  return dark
    ? { dark, zemin: "#141414", yuzey: "#1F1F1F", cizgi: "#1F1F1F", yazi: "#FFF", soluk: "#AFAFAF", gri: "#757575" }
    : { dark, zemin: "#FFF", yuzey: "#F6F6F6", cizgi: "#EEEEEE", yazi: "#000", soluk: "#545454", gri: "#757575" };
}

function Sayfa({ children }) {
  const r = useRenk();
  const panel = useContext(MapPanel);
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
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function KontrolListesi({ kontroller, m }) {
  const r = useRenk();
  if (!kontroller?.length) return null;
  const renk = { gecti: R.yesil, kaldi: R.kirmizi, belirsiz: r.dark ? "#AFAFAF" : "#757575" };
  return (
    <View style={{ borderTopWidth: 1, borderColor: r.cizgi }}>
      {kontroller.map((k, i) => (
        <View key={k.ad + i} style={{ paddingVertical: 11, borderBottomWidth: 1, borderColor: r.cizgi, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: "600", color: r.yazi }}>{m[k.ad] || k.ad}</Text>
            <Text style={{ fontSize: 15, fontWeight: "700", color: renk[k.sonuc] || renk.belirsiz }}>
              {m[k.sonuc] || m.belirsiz}
            </Text>
          </View>
          {!!k.not && <Text style={{ fontSize: 13, lineHeight: 18, color: r.gri }}>{k.not}</Text>}
        </View>
      ))}
    </View>
  );
}

function BelgeSatiri({ ad, alt, zorunlu, foto, sec, m, kapali }) {
  const r = useRenk();
  const al = (kamera) => async () => {
    const f = await fotoCek({ kamera });
    if (f === null) return;
    sec(f?.base64 ? f : { hata: true });
  };
  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: r.cizgi, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {foto?.uri ? (
          <Image source={{ uri: foto.uri }} style={{ width: 52, height: 52, borderRadius: 6, backgroundColor: r.yuzey }} />
        ) : null}
        <View style={{ flex: 1 }}>
          <B style={{ fontSize: 17 }}>{ad}</B>
          <Text style={{ fontSize: 13, lineHeight: 18, color: r.gri }}>
            {foto?.uri ? m.secildi : zorunlu ? m.zorunlu : m.istege}
            {alt ? ". " + alt : ""}
          </Text>
        </View>
        {foto?.uri && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={m.degistir + " " + ad}
            disabled={kapali}
            onPress={() => sec(null)}
            style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: r.yuzey, opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ fontSize: 14, fontWeight: "700", color: r.yazi }}>{m.degistir}</Text>
          </Pressable>
        )}
      </View>
      {!foto?.uri && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Btn kucuk tur="acik" title={m.cek} onPress={al(true)} disabled={kapali} style={{ flex: 1, marginVertical: 0, minHeight: 42 }} />
          <Btn kucuk tur="acik" title={m.galeri} onPress={al(false)} disabled={kapali} style={{ flex: 1, marginVertical: 0, minHeight: 42 }} />
        </View>
      )}
      {foto?.hata && <Text style={{ fontSize: 13, color: R.kirmizi }}>{m.okunamadi}</Text>}
    </View>
  );
}

function OnayKutusu({ secili, onPress, metin }) {
  const r = useRenk();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: secili }}
      accessibilityLabel={metin}
      onPress={onPress}
      style={{ flexDirection: "row", gap: 12, paddingVertical: 12, alignItems: "flex-start" }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          marginTop: 1,
          borderRadius: 4,
          borderWidth: 2,
          borderColor: secili ? r.yazi : r.gri,
          backgroundColor: secili ? r.yazi : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {secili && <View style={{ width: 8, height: 8, borderRadius: 1, backgroundColor: r.zemin }} />}
      </View>
      <Text style={{ flex: 1, fontSize: 15, lineHeight: 21, color: r.yazi }}>{metin}</Text>
    </Pressable>
  );
}

function Ilerleme() {
  const r = useRenk();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(v, { toValue: 1, duration: 20000, easing: Easing.out(Easing.quad), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [v]);
  const genislik = v.interpolate({ inputRange: [0, 1], outputRange: ["4%", "94%"] });
  return (
    <View style={{ height: 3, backgroundColor: r.yuzey, borderRadius: 2, overflow: "hidden", marginVertical: 8 }}>
      <Animated.View style={{ height: 3, width: genislik, backgroundColor: r.yazi }} />
    </View>
  );
}

function AltNot({ m }) {
  const r = useRenk();
  return <Text style={{ fontSize: 13, lineHeight: 18, color: r.gri, marginTop: 10 }}>{m.alt}</Text>;
}

const Baslik = ({ children }) => <B style={{ fontSize: 30, letterSpacing: -1.2, lineHeight: 34 }}>{children}</B>;

export default function Basvuru({ el, yenile }) {
  const { dil } = useDil();
  const m = METIN[dil] || METIN.en;
  const d = el?.dogrulama || { durum: "belge_bekliyor" };
  const durum = d.durum || "belge_bekliyor";
  const [adSoyad, setAdSoyad] = useState(el?.ad || "");
  const [dogumYili, setDogumYili] = useState("");
  const [kimlik, setKimlik] = useState(null);
  const [sicil, setSicil] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [riza, setRiza] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [yeniden, setYeniden] = useState(false);
  const kilit = useRef(false);

  // Yeni bir ret/eksik kararı gelince formu kapat, kararı göster.
  const kararAnahtari = durum + "|" + (d.zaman || "");
  useEffect(() => {
    if (durum === "reddedildi" || durum === "eksik") setYeniden(false);
  }, [kararAnahtari]); // eslint-disable-line react-hooks/exhaustive-deps

  const hazir = !!kimlik?.base64 && !!sicil?.base64 && riza && !!adSoyad.trim();

  async function gonder() {
    if (!hazir || kilit.current) return;
    kilit.current = true;
    setHata("");
    setGonderiliyor(true);
    try {
      const yil = parseInt(dogumYili, 10);
      await basvuruGonder(el.id, {
        kimlik: kimlik.base64,
        sicil: sicil.base64,
        ...(selfie?.base64 ? { selfie: selfie.base64 } : {}),
        riza: true,
        adSoyad: adSoyad.trim(),
        ...(yil > 1900 && yil < 2100 ? { dogumYili: yil } : {}),
      });
      setKimlik(null);
      setSicil(null);
      setSelfie(null);
      setRiza(false);
      setYeniden(false);
    } catch (e) {
      const h = e.message || "";
      setHata(dil === "en" ? HATA_EN[h] || h : h);
    } finally {
      kilit.current = false;
      setGonderiliyor(false);
      try {
        await yenile?.();
      } catch {}
    }
  }

  if (gonderiliyor)
    return (
      <Sayfa>
        <Baslik>{m.inceliyor}</Baslik>
        <Ilerleme />
        <Y soluk>{m.inceliyorAlt}</Y>
        <AltNot m={m} />
      </Sayfa>
    );

  if (durum === "onaylandi")
    return (
      <Sayfa>
        <Baslik>{m.onaylandi}</Baslik>
        {!!d.gerekce && <Y soluk>{d.gerekce}</Y>}
        <KontrolListesi kontroller={d.kontroller} m={m} />
        <AltNot m={m} />
      </Sayfa>
    );

  if (durum === "inceleniyor")
    return (
      <Sayfa>
        <Baslik>{m.inceleniyor}</Baslik>
        {!!d.gerekce && <Y>{d.gerekce}</Y>}
        <Y soluk>{m.bekle}</Y>
        <KontrolListesi kontroller={d.kontroller} m={m} />
        <IslemHatasi hata={hata} />
        <AltNot m={m} />
      </Sayfa>
    );

  const karar = durum === "reddedildi" || durum === "eksik";
  const red = durum === "reddedildi";
  if (karar && !yeniden)
    return (
      <Sayfa>
        <Baslik>{m.baslik}</Baslik>
        <View style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 8, backgroundColor: red ? R.kirmizi : R.ana2, gap: 4 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: red ? "#FFF" : "#000" }}>{red ? m.reddedildi : m.eksik}</Text>
          {!!d.gerekce && <Text style={{ fontSize: 14, lineHeight: 20, color: red ? "#FFF" : "#000" }}>{d.gerekce}</Text>}
        </View>
        <KontrolListesi kontroller={d.kontroller} m={m} />
        <Btn title={m.yeniden} onPress={() => setYeniden(true)} />
        <IslemHatasi hata={hata} />
        <AltNot m={m} />
      </Sayfa>
    );

  return (
    <Sayfa>
      <Baslik>{m.baslik}</Baslik>
      <Y soluk>{m.aciklama}</Y>
      <Girdi etiket={m.adSoyad} value={adSoyad} onChangeText={setAdSoyad} maxLength={60} autoCapitalize="words" />
      <Girdi
        etiket={m.dogumYili}
        value={dogumYili}
        onChangeText={(s) => setDogumYili(s.replace(/\D/g, "").slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        placeholder="1998"
      />
      <View style={{ marginTop: 6 }}>
        <BelgeSatiri ad={m.kimlik} zorunlu foto={kimlik} sec={setKimlik} m={m} />
        <BelgeSatiri ad={m.sicil} alt={m.sicilAlt} zorunlu foto={sicil} sec={setSicil} m={m} />
        <BelgeSatiri ad={m.selfie} foto={selfie} sec={setSelfie} m={m} />
      </View>
      <OnayKutusu secili={riza} onPress={() => setRiza((x) => !x)} metin={m.riza} />
      {!(kimlik?.base64 && sicil?.base64) ? (
        <Y soluk>{m.eksikBelge}</Y>
      ) : !riza ? (
        <Y soluk>{m.rizaGerek}</Y>
      ) : null}
      <IslemHatasi hata={hata} />
      <Btn title={m.gonder} onPress={gonder} disabled={!hazir} />
      <AltNot m={m} />
    </Sayfa>
  );
}
