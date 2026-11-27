// ORTAK DOSYA — sahibi: koordinatör. Ekran ajanları bu dosyayı DEĞİŞTİRMEZ, sadece import eder.
// Sunucu sözleşmesi: ../API.md
import { useEffect, useRef, useState, useCallback } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import { aktifDil } from "./dil";

function varsayilanSunucu() {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("sunucu");
    if (q) return q;
    return `http://${window.location.hostname || "localhost"}:3000`;
  }
  // Expo Go: Metro'nun çalıştığı laptopun IP'si (ör. 10.200.72.73:8081) → aynı IP, port 3000
  const host = (Constants.expoConfig?.hostUri || "").split(":")[0];
  if (host && /^\d+\.\d+\.\d+\.\d+$/.test(host)) return `http://${host}:3000`;
  return "http://10.200.72.73:3000";
}

let SUNUCU = varsayilanSunucu();
export const sunucuAdresi = () => SUNUCU;
export const sunucuAyarla = (u) => { SUNUCU = String(u || "").replace(/\/+$/, ""); };
export const fotoUrl = (yol) => (yol ? (yol.startsWith("http") ? yol : SUNUCU + yol) : null);

async function istek(yontem, yol, govde) {
  const r = await fetch(SUNUCU + yol, {
    method: yontem,
    headers: govde ? { "content-type": "application/json" } : undefined,
    body: govde ? JSON.stringify(govde) : undefined,
  });
  let veri = {};
  try { veri = await r.json(); } catch {}
  if (!r.ok) {
    const e = new Error(veri.hata || (aktifDil() === "tr" ? `Sunucu hatası ${r.status}` : `Server error ${r.status}`));
    e.kod = r.status; // ör. 404: kayıt sunucuda yok (demo sıfırlandı)
    throw e;
  }
  return veri;
}
const get = (y) => istek("GET", y);
const post = (y, b) => istek("POST", y, b || {});

// ---- Genel ----
export const saglik = () => get("/api/saglik");
export const noktalar = () => get("/api/noktalar");          // { noktalar[], jestAd{}, fiyatlar{}, sarkiEk }
export const sahne = () => get("/api/sahne");                 // projeksiyon/kasa özeti
export const sifirla = () => post("/api/sifirla");

// ---- Gönderen (müşteri) ----
export const siparisVer = (s) => post("/api/siparis", s);    // → { siparis }
export const siparisDurum = (id) => get(`/api/siparis/${id}`);

// ---- El ----
export const elListesi = () => get("/api/eller");
export const elKayit = (e) => post("/api/el/kayit", e);      // → { el }
export const elGetir = (id) => get(`/api/el/${id}`);          // → { el, gorevler[] }
export const buradayim = (id, konum, burada = true) => post(`/api/el/${id}/burada`, { burada, ...(konum || {}) });
export const kanitGonder = (gorevId, fotoBase64) => post(`/api/gorev/${gorevId}/kanit`, { foto: fotoBase64 });
export const teklifKabul = (gorevId) => post(`/api/gorev/${gorevId}/kabul`);
export const teklifReddet = (gorevId) => post(`/api/gorev/${gorevId}/reddet`);
// Tesadüfçü "Buna gidiyorum" der (birden fazla görevde açık olabilir); gönderenin takibinde "Tesadüfçü yolda" görünür.
// Tesadüfçü doğrulama: kimlik + adli sicil (base64 jpeg), AI karar verir. { kimlik, sicil, selfie?, riza: true, adSoyad, dogumYili? }
export const basvuruGonder = (elId, b) => post(`/api/el/${elId}/basvuru`, b);
// Para çekme: AI onaylar. { iban, tutar (kuruş, boşsa tüm cüzdan) }
export const cekimYap = (elId, b) => post(`/api/el/${elId}/cekim`, b);
export const gidiyorum = (gorevId, yolda = true) => post(`/api/gorev/${gorevId}/yolda`, { yolda });
// Telefonun harita uygulamasında yol tarifi (Android/iOS/web).
export const yolTarifiUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
// durum: "hedef_geldi" | "yaptim" | "teslim" | "istemedi" | "gelmedi" | "elle_onay"
export const gorevDurum = (gorevId, durum) => post(`/api/gorev/${gorevId}/durum`, { durum });

// ---- Suç ortağı ----
export const ortakGetir = (kod) => get(`/api/ortak/${kod}`);
// sinyal: "geliyoruz" | "geldik" | "gecik" | "gelmiyoruz" | "bu_o"
export const ortakSinyal = (kod, gorevId, sinyal) => post(`/api/ortak/${kod}/sinyal`, { gorevId, sinyal });

// ---- Yardımcılar ----
export const tl = (kurus) => `${((kurus || 0) / 100).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} TL`;

// Periyodik veri çekme. Örnek: const { veri, hata, yenile } = usePoll(() => elGetir(id), 2000, [id]);
export function usePoll(fn, ms = 2000, deps = []) {
  const [veri, setVeri] = useState(null);
  const [hata, setHata] = useState(null);
  const [hataKod, setHataKod] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const yenile = useCallback(async () => {
    try { setVeri(await fnRef.current()); setHata(null); setHataKod(null); } catch (e) { setHata(e.message); setHataKod(e.kod || null); }
  }, []);
  useEffect(() => {
    let canli = true;
    const tur = async () => { if (canli) await yenile(); };
    tur();
    const t = setInterval(tur, ms);
    return () => { canli = false; clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { veri, hata, hataKod, yenile };
}
