import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, Image, Pressable, Switch, View } from "react-native";
import { siparisVer, sunucuAdresi, noktalar, usePoll, tl } from "../api";
import { B, Btn, Cip, Ekran, fotoCek, Girdi, R, Y } from "../ui";
import Harita, { baglantiHatasi, satir, Sepet, fiyat } from "./gonderen/Harita";
import { Bolum, Karar, Uyari } from "./gonderen/Gorunum";
import Takip from "./gonderen/Takip";

import Map from "../tasarim/Harita";
import { t } from "../dil";

const adimlar = ["g.adim0", "g.adim1", "g.adim2", "g.adim3"];
const bos = {
  gonderen: "",
  hedefAd: "",
  hedefTel: "",
  iliski: "arkadaş",
  ton: "sıcak",
  anonim: false,
  sucOrtagi: false,
  notlar: "",
};
const alanlar = [
  ["saat", "g.saat", "g.saatOrnek"],
  ["kiyafet", "g.kiyafet", "g.kiyafetOrnek"],
  ["aliskanlik", "g.aliskanlik", "g.aliskanlikOrnek"],
  ["not", "g.not", "g.notOrnek"],
];
// Sekme değişince kabul edilen siparişe aynı oturumda dönebilmek için.
let sonSiparis = null;
// Yarım kalan sihirbaz taslağı: mod değişince (ekran yeniden kurulunca) aynı oturumda geri gelir.
let taslak = null;

function Secenekler({ baslik, liste, secili, sec, onek }) {
  return (
    <>
      <B>{baslik}</B>
      <View style={satir}>
        {liste.map((s) => (
          <Cip key={s} title={t(onek + s)} secili={secili === s} onPress={() => sec(s)} />
        ))}
      </View>
    </>
  );
}
function Ozet({ ad, deger }) {
  return (
    <View style={{ flexDirection: "row", gap: 12, paddingVertical: 3 }}>
      <Y soluk style={{ width: 110 }}>{ad}</Y>
      <Y style={{ flex: 1, fontWeight: "600" }}>{deger}</Y>
    </View>
  );
}
function Kutu({ metin, deger, degistir }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: deger }}
      onPress={() => degistir(!deger)}
      style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderWidth: 1,
          borderColor: R.soluk,
          borderRadius: 5,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: R.kart,
        }}
      >
        {deger && <View style={{ width: 14, height: 14, borderRadius: 2, backgroundColor: R.yazi }} />}
      </View>
      <Y style={{ flex: 1 }}>{metin}</Y>
    </Pressable>
  );
}

export default function Gonderen({ baslangic, rolDegistir }) {
  const [sirasi, sifirla] = useState(0);
  return (
    <Sihirbaz
      key={sirasi}
      siparisId={sirasi === 0 && /^S\d+$/.test(baslangic?.id || "") ? baslangic.id : null}
      yeni={() => {
        sonSiparis = null;
        taslak = null;
        sifirla((s) => s + 1);
      }}
    />
  );
}

function Inceleme() {
  const ilerleme = useRef(new Animated.Value(0)).current;
  const [genislik, olc] = useState(0);
  useEffect(() => {
    const hareket = Animated.loop(
      Animated.timing(ilerleme, {
        toValue: 1,
        duration: 1550,
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    hareket.start();
    return () => hareket.stop();
  }, [ilerleme]);
  return (
    <Ekran baslik={t("g.inceleniyor")}>
      <View
        accessibilityRole="progressbar"
        onLayout={(e) => olc(e.nativeEvent.layout.width)}
        style={{ height: 3, marginTop: 4, overflow: "hidden", backgroundColor: R.cizgi }}
      >
        <Animated.View
          style={{
            width: genislik / 3,
            height: 3,
            backgroundColor: R.ana,
            transform: [
              {
                translateX: ilerleme.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-genislik / 3, genislik],
                }),
              },
            ],
          }}
        />
      </View>
      <Y soluk>{t("g.incelemeAlt")}</Y>
    </Ekran>
  );
}

function Sihirbaz({ yeni, siparisId }) {
  const ilkTaslak = useRef(!siparisId && taslak?.adres === sunucuAdresi() ? taslak : null).current;
  const [adim, adimSec] = useState(ilkTaslak?.adim ?? -1);
  const { veri: yerler, hata: yerHata, yenile } = usePoll(noktalar, 30000, []);
  const [nokta, secNokta] = useState(ilkTaslak?.nokta || "");
  const map = (children) => (
    <Map
      points={
        sonuc?.durum === "kabul"
          ? yerler?.noktalar.filter((n) =>
              (takipRota.length ? takipRota.map((r) => r.ad) : sonuc.noktalar || duraklar.map((d) => d.nokta)).includes(n.ad),
            )
          : yerler?.noktalar
      }
      selected={nokta}
      onSelect={adim === 1 ? secNokta : undefined}
      rota={
        sonuc?.durum === "kabul"
          ? takipRota
          : duraklar.filter((d) => Number.isFinite(d.lat)).map(({ lat, lng }) => ({ lat, lng }))
      }
    >
      {children}
    </Map>
  );
  const [takipRota, takipRotaYaz] = useState([]);
  const [form, formYaz] = useState(ilkTaslak?.form || bos);
  const [tanima, tanimaYaz] = useState(ilkTaslak?.tanima || { saat: "", kiyafet: "", aliskanlik: "", not: "" });
  const [duraklar, sepetYaz] = useState(ilkTaslak?.duraklar || []);
  const [foto, fotoYaz] = useState(ilkTaslak?.foto || null);
  const [onay, onayVer] = useState(ilkTaslak?.onay || false);
  const [hata, hataYaz] = useState("");
  const [bekliyor, beklet] = useState(false);
  const kilit = useRef(false);
  const [sonuc, sonucYaz] = useState(() =>
    siparisId ? { id: siparisId, durum: "kabul" } : sonSiparis?.adres === sunucuAdresi() ? sonSiparis.karar : null,
  );
  useEffect(() => {
    if (!sonuc) taslak = { adres: sunucuAdresi(), adim, nokta, form, tanima, duraklar, foto, onay };
  }, [sonuc, adim, nokta, form, tanima, duraklar, foto, onay]);
  const alan = (ad, deger) => formYaz((f) => ({ ...f, [ad]: deger }));
  function git(adim) {
    hataYaz("");
    adimSec(adim);
  }
  function ileri() {
    if (adim === -1 && !form.hedefAd.trim()) return hataYaz(t("g.hHedef"));
    if (adim === 2 && foto && !onay)
      return hataYaz(t("g.hFotoOnay"));
    if (adim === 0 && (!form.gonderen.trim() || !form.hedefAd.trim()))
      return hataYaz(t("g.hGonderen"));
    if (adim === 1 && !duraklar.length) return hataYaz(t("g.hDurak"));
    if (adim === 1 && !form.sucOrtagi && duraklar.some((d) => d.tur === "ortak"))
      return hataYaz(t("g.hOrtak"));
    if (adim === 2 && !Object.values(tanima).some((v) => v.trim()) && !(foto?.base64 && onay))
      return hataYaz(t("g.hTanima"));
    git(adim + 1);
  }
  async function fotografSec() {
    const f = await fotoCek({ kamera: false });
    if (!f) return;
    if (!f.base64) return hataYaz(t("g.hFoto"));
    fotoYaz(f);
    onayVer(false);
    hataYaz("");
  }
  async function gonder() {
    if (kilit.current) return;
    kilit.current = true;
    beklet(true);
    hataYaz("");
    try {
      const adres = sunucuAdresi();
      const { siparis } = await siparisVer({
        ...form,
        gonderen: form.gonderen.trim(),
        hedefAd: form.hedefAd.trim(),
        tanima,
        ...(onay && foto && { foto: foto.base64 }),
        duraklar: duraklar.map(({ nokta, jestAd, lat, lng, ...d }) => d),
      });
      if (!siparis?.id || !["kabul", "reddedildi"].includes(siparis.durum))
        throw Error(t("g.hYanit"));
      const karar = { ...siparis, sucOrtagi: form.sucOrtagi };
      if (siparis.durum === "kabul") {
        taslak = null;
        sonSiparis = {
          adres,
          karar: {
            id: siparis.id,
            durum: "kabul",
            noktalar: duraklar.map((d) => d.nokta),
            hedefAd: siparis.hedefAd || form.hedefAd.trim(),
            ortakKod: siparis.ortakKod || "",
          },
        };
      }
      sonucYaz(karar);
    } catch (e) {
      hataYaz(t("g.hGonder", { hata: String(e.message || "").replace(/\.$/, "") }));
    } finally {
      kilit.current = false;
      beklet(false);
    }
  }

  if (bekliyor) return map(<Inceleme />);
  if (sonuc?.durum === "reddedildi")
    return map(
      <Ekran>
        <Karar baslik={t("g.reddedildi")} gerekce={sonuc.gerekce} kaynak={sonuc.kaynak} />
        <Btn
          title={t("g.duzelt")}
          onPress={() => {
            sonucYaz(null);
            git(0);
          }}
        />
      </Ekran>,
    );
  if (sonuc) return map(<Takip id={sonuc.id} yeni={yeni} rotaYaz={takipRotaYaz} beklenen={sonuc} />);
  return map(
    <Ekran
      key={adim}
      baslik={adim === -1 ? t("g.kime") : t(adimlar[adim])}
      alt={adim === -1 ? t("app.gonder") : t("g.adim", { n: adim + 1 })}
    >
      {adim === -1 && (
        <Girdi
          placeholder={t("g.hedefAd")}
          autoFocus={Platform.OS === "web"}
          returnKeyType="next"
          value={form.hedefAd}
          onChangeText={(v) => alan("hedefAd", v)}
          onSubmitEditing={ileri}
        />
      )}
      {adim === 0 && (
        <>
          <Bolum>
            <Girdi etiket={t("g.gonderen")} value={form.gonderen} onChangeText={(v) => alan("gonderen", v)} />
            <Y soluk>{t("g.gonderenAlt")}</Y>
          </Bolum>
          <Bolum>
            <Girdi
              etiket={t("g.tel")}
              keyboardType="phone-pad"
              value={form.hedefTel}
              onChangeText={(v) => alan("hedefTel", v)}
            />
            <Secenekler
              baslik={t("g.iliski")}
              onek="iliski."
              liste={["partner", "aile", "arkadaş", "iş arkadaşı", "diğer"]}
              secili={form.iliski}
              sec={(v) => alan("iliski", v)}
            />
            <Secenekler
              baslik={t("g.ton")}
              onek="ton."
              liste={["sıcak", "komik", "şiirsel"]}
              secili={form.ton}
              sec={(v) => alan("ton", v)}
            />
          </Bolum>
          <Bolum>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <B>{t("g.ortakVar")}</B>
                <Y soluk>{t("g.ortakAlt")}</Y>
              </View>
              <Switch
                accessibilityLabel={t("g.ortakVar")}
                value={form.sucOrtagi}
                onValueChange={(v) => alan("sucOrtagi", v)}
              />
            </View>
            <Kutu metin={t("g.anonim")} deger={form.anonim} degistir={(v) => alan("anonim", v)} />
          </Bolum>
        </>
      )}
      {adim === 1 && (
        <Harita
          veri={yerler}
          hata={yerHata}
          yenile={yenile}
          ad={nokta}
          sec={secNokta}
          sucOrtagi={form.sucOrtagi}
          duraklar={duraklar}
          degistir={sepetYaz}
        />
      )}
      {adim === 2 && (
        <>
          <Bolum>
            <Y soluk>{t("g.tanimaAlt", { ad: form.hedefAd })}</Y>
            {alanlar.map(([ad, etiket, ornek]) => (
              <Girdi
                key={ad}
                etiket={t(etiket)}
                placeholder={t(ornek)}
                value={tanima[ad]}
                onChangeText={(v) => tanimaYaz((eski) => ({ ...eski, [ad]: v }))}
              />
            ))}
          </Bolum>
          <Bolum>
            <B>{t("g.foto")}</B>
            {foto && (
              <Image
                accessibilityLabel={t("g.foto")}
                source={{ uri: foto.uri }}
                resizeMode="contain"
                style={{ height: 160, width: "100%" }}
              />
            )}
            <Btn title={foto ? t("g.fotoDegistir") : t("g.fotoSec")} tur="acik" onPress={fotografSec} />
            {foto && (
              <>
                <Kutu
                  metin={t("g.fotoOnay")}
                  deger={onay}
                  degistir={onayVer}
                />
                <Btn
                  title={t("g.fotoKaldir")}
                  tur="acik"
                  onPress={() => {
                    fotoYaz(null);
                    onayVer(false);
                  }}
                />
              </>
            )}
          </Bolum>
        </>
      )}
      {adim === 3 && (
        <>
          <Bolum>
            <Ozet ad={t("g.ozGonderen")} deger={form.gonderen} />
            <Ozet ad={t("g.ozHedef")} deger={form.hedefAd} />
            <Ozet ad={t("g.ozIliski")} deger={t("iliski." + form.iliski)} />
            <Ozet ad={t("g.ozTon")} deger={t("ton." + form.ton)} />
            <Ozet ad={t("g.ozOrtak")} deger={form.sucOrtagi ? t("g.var") : t("g.yok")} />
            {form.hedefTel.trim() !== "" && <Ozet ad={t("g.tel")} deger={form.hedefTel} />}
            {form.anonim && <Y style={{ color: R.kirmizi }}>{t("g.ozAnonim")}</Y>}
          </Bolum>
          <Sepet duraklar={duraklar} />
          <Bolum>
            <B>{t("g.adim2")}</B>
            {alanlar
              .filter(([ad]) => tanima[ad].trim())
              .map(([ad, etiket]) => (
                <Ozet key={ad} ad={t(etiket)} deger={tanima[ad]} />
              ))}
            {foto && (
              <Y>
                {onay ? t("g.ozFotoVar") : t("g.ozFotoYok")}
              </Y>
            )}
          </Bolum>
          <Bolum>
            <Girdi
              etiket={t("g.siparisNot")}
              multiline
              value={form.notlar}
              onChangeText={(v) => alan("notlar", v)}
            />
          </Bolum>
        </>
      )}
      <Uyari metin={hata} />
      <Btn
        title={adim === 3 ? t("g.iste", { fiyat: tl(fiyat(duraklar)) }) : t("genel.devam")}
        style={adim === 3 && { minHeight: 58 }}
        yukleniyor={bekliyor}
        onPress={adim === 3 ? gonder : ileri}
      />
      {adim >= 0 && <Btn title={t("genel.geri")} tur="acik" onPress={() => git(adim - 1)} />}
    </Ekran>,
  );
}
