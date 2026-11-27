// İki canlı bölme: solda yeni Fate agent başvuruları (belge tarama adımları), sağda siparişler, onaylar ve ödemeler.
// Panel her /api/sahne yanıtında FateBolmeler.guncelle(veri) çağırır.
(function () {
  var ADIMLAR = [
    ["yuklendi", "Uploaded"],
    ["sifreleniyor", "Encrypted"],
    ["kimlik_taraniyor", "ID scan"],
    ["sicil_taraniyor", "Record scan"],
    ["karar", "AI decision"],
  ];
  var KONTROL = { kimlik_okunur: "ID readable", ad_eslesiyor: "Name matches", yas_18: "Over 18", kimlik_gecerli: "ID valid", sicil_temiz: "Record clean", sicil_guncel: "Record recent", oynanmamis: "Not tampered" };
  var TIP = { barista: "barista", kantin: "canteen", "müzisyen": "musician", "çiçekçi": "florist", "kütüphane": "librarian", gezen: "walker" };
  var kur = false;

  function kac(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function kurulum(hedef) {
    var stil = document.createElement("style");
    stil.textContent =
      "#bolmeler{display:grid;grid-template-columns:1fr 1fr;gap:0;border-bottom:1px solid #E2E2E2}" +
      "@media(max-width:1000px){#bolmeler{grid-template-columns:1fr}}" +
      "#bolmeler>section{padding:16px 20px;min-height:300px;max-height:460px;overflow:hidden}" +
      "#bolmeler>section+section{border-left:1px solid #E2E2E2}" +
      "#bolmeler h2{font-size:15px;margin:0 0 10px;display:flex;justify-content:space-between;align-items:baseline}" +
      "#bolmeler h2 small{font-weight:400;color:#757575;font-size:12px}" +
      ".bv{display:grid;grid-template-columns:64px 1fr;gap:12px;padding:10px 0;border-top:1px solid #EEEEEE}" +
      ".bv-belge{position:relative;width:64px;height:44px;border:1px solid #AFAFAF;border-radius:3px;overflow:hidden;background:#F6F6F6}" +
      ".bv-belge i{position:absolute;left:6px;right:6px;height:3px;background:#E2E2E2}" +
      ".bv-belge i:nth-child(1){top:8px;right:24px}.bv-belge i:nth-child(2){top:16px}.bv-belge i:nth-child(3){top:24px;right:14px}.bv-belge i:nth-child(4){top:32px;right:30px}" +
      ".bv-belge .tara{position:absolute;left:0;right:0;height:2px;background:#05A357;top:0;animation:bvTara 1.1s linear infinite}" +
      "@keyframes bvTara{0%{top:0}100%{top:42px}}" +
      ".bv-belge.kilit::after{content:'AES';position:absolute;right:3px;bottom:2px;font:600 9px ui-monospace,Menlo,monospace;color:#545454}" +
      ".bv-ust{display:flex;justify-content:space-between;gap:8px}" +
      ".bv-ust b{font-size:14px}.bv-ust span{font-size:12px;color:#757575}" +
      ".bv-adim{display:flex;gap:3px;margin:6px 0 4px}" +
      ".bv-adim div{flex:1;height:4px;background:#EEEEEE}" +
      ".bv-adim div.ok{background:#000}.bv-adim div.simdi{background:#05A357;animation:bvNabiz .9s ease-in-out infinite}" +
      "@keyframes bvNabiz{50%{opacity:.35}}" +
      ".bv-etiket{font-size:12px;color:#545454}" +
      ".bv-karar{font-weight:700;font-size:13px}.bv-karar.onay{color:#05A357}.bv-karar.ret{color:#E11900}.bv-karar.eksik{color:#B07A00}" +
      ".bv-k{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:4px;font-size:11px;color:#545454}" +
      ".bv-k .kaldi{color:#E11900;font-weight:600}.bv-k .belirsiz{color:#B07A00;font-weight:600}" +
      ".sim{font-size:10px;font-weight:700;padding:0 4px;border:1px solid #AFAFAF;color:#757575;border-radius:3px;margin-left:6px}" +
      ".is{display:grid;grid-template-columns:62px 110px 1fr;gap:10px;padding:7px 0;border-top:1px solid #EEEEEE;font-size:13px;align-items:baseline}" +
      ".is .z{color:#757575;font-variant-numeric:tabular-nums}" +
      ".is .t{font-weight:700;font-size:12px}" +
      ".is .t.yesil{color:#05A357}.is .t.kirmizi{color:#E11900}.is .t.sari{color:#B07A00}.is .t.gri{color:#545454}" +
      ".is.yeni{animation:isGel .8s ease-out}" +
      "@keyframes isGel{from{background:#F1FAF4}to{background:transparent}}" +
      "body.buyuk #bolmeler h2{font-size:20px}body.buyuk .is,body.buyuk .bv-ust b{font-size:17px}body.buyuk .bv-etiket,body.buyuk .bv-k{font-size:14px}" +
      "@media (prefers-reduced-motion:reduce){.bv-belge .tara,.bv-adim div.simdi,.is.yeni{animation:none}}";
    document.head.appendChild(stil);
    hedef.innerHTML =
      '<section><h2>New Fate agents <small>documents scanned by Verification AI, deleted after the decision</small></h2><div id="bv-liste"></div></section>' +
      '<section><h2>Orders, approvals, payouts <small>decided by AI</small></h2><div id="is-liste"></div></section>';
    kur = true;
  }

  function basvuruKart(b) {
    var i = ADIMLAR.findIndex(function (a) { return a[0] === b.adim; });
    var karar = b.durum === "onaylandi" || b.durum === "reddedildi" || b.durum === "eksik";
    if (karar) i = ADIMLAR.length;
    if (b.durum === "belge_bekliyor") i = -1;
    if (!b.adim && b.durum === "inceleniyor") i = 3; // gerçek başvuru: AI tek adımda inceliyor
    var taraniyor = !karar && i >= 1 && i <= 4 && b.durum === "inceleniyor";
    var cubuk = ADIMLAR.map(function (a, j) { return '<div class="' + (j < i ? "ok" : j === i && !karar ? "simdi" : "") + '"></div>'; }).join("");
    var etiket = b.durum === "belge_bekliyor" ? "Waiting for documents" : karar ? "" : (ADIMLAR[Math.max(0, Math.min(i, 4))] || ["", ""])[1] + "...";
    var kararHtml = "";
    if (karar) {
      var sinif = b.durum === "onaylandi" ? "onay" : b.durum === "eksik" ? "eksik" : "ret";
      var yazi = b.durum === "onaylandi" ? "Approved" : b.durum === "eksik" ? "Needs new document" : "Rejected";
      kararHtml = '<div class="bv-karar ' + sinif + '">' + yazi + '</div><div class="bv-etiket">' + kac(b.gerekce) + "</div>" +
        '<div class="bv-k">' + (b.kontroller || []).map(function (k) {
          return '<span class="' + kac(k.sonuc) + '">' + kac(KONTROL[k.ad] || k.ad) + (k.sonuc === "gecti" ? "" : k.sonuc === "kaldi" ? " failed" : " unclear") + "</span>";
        }).join("") + "</div>";
    }
    var belgeler = (b.belgeler || []).map(function (x) { return kac(x.tur) + " #" + kac(String(x.ozet || "").slice(0, 6)); }).join(", ");
    return '<div class="bv"><div class="bv-belge' + (i >= 1 ? " kilit" : "") + '"><i></i><i></i><i></i><i></i>' + (taraniyor ? '<div class="tara"></div>' : "") + "</div>" +
      '<div><div class="bv-ust"><b>' + kac(b.id) + " " + kac(b.ad) + (b.sim ? '<span class="sim">SIM</span>' : "") + "</b><span>" + kac(TIP[b.tip] || b.tip) + (b.zaman ? ", " + kac(b.zaman) : "") + "</span></div>" +
      '<div class="bv-adim">' + cubuk + "</div>" +
      (etiket ? '<div class="bv-etiket">' + kac(etiket) + (belgeler ? "  " + belgeler : "") + "</div>" : "") + kararHtml + "</div></div>";
  }

  var gorulen = {};
  function isSatirlari(v) {
    var out = [];
    (v.olaylar || []).forEach(function (o) {
      var m = String(o.metin || ""), l = m.toLowerCase();
      if (/applied|documents|başvur|belgelerini|approved, now|onaylandı, artık|needs a new|yeni belge|rejected\. |rejected \(/.test(l) && /fate agent|tesadüfçü|applied|başvur|document|belge/.test(l) && !/order|sipariş/.test(l)) return; // sol bölmede
      var t = "Signal", r = "gri";
      if (/new order|yeni sipariş/.test(l)) { t = "Order in"; r = "gri"; }
      else if (/rejected|reddedildi/.test(l) && /^s\d+/i.test(m)) { t = "Order rejected"; r = "kirmizi"; }
      else if (/accepted \(|kabul edildi \(/.test(l)) { t = "Order accepted"; r = "yesil"; }
      else if (/offered|teklif edildi|declined|reddetti/.test(l)) { t = "Re-routed"; r = "sari"; }
      else if (/accepted the task|görevi kabul/.test(l)) { t = "Task taken"; r = "yesil"; }
      else if (/proof|kanıt/.test(l)) { t = "Proof checked"; r = o.tur === "ret" ? "kirmizi" : "yesil"; }
      else if (/delivered|teslim edildi/.test(l)) { t = "Delivered, paid"; r = "yesil"; }
      else if (/withdrawal|para çekme/.test(l)) { t = "Payout"; r = o.tur === "ret" ? "kirmizi" : "yesil"; }
      else if (/finished|bitti|card|kart/.test(l)) { t = "Card sent"; r = "gri"; }
      else if (/refund|iade|did not come|gelmedi|istemedi/.test(l)) { t = "Refund"; r = "kirmizi"; }
      else if (/heading|gidiyor|spotted|gördü|arriving|geliyor/.test(l)) { t = "On the way"; r = "sari"; }
      else if (/simulation|simülasyon|demo data|demo verisi/.test(l)) return;
      var k = o.z + "|" + m;
      var yeni = !gorulen[k];
      gorulen[k] = 1;
      out.push('<div class="is' + (yeni ? " yeni" : "") + '"><span class="z">' + kac(o.z) + '</span><span class="t ' + r + '">' + t + "</span><span>" + kac(m) + "</span></div>");
    });
    return out.slice(0, 14).join("");
  }

  function guncelle(v) {
    var hedef = document.getElementById("bolmeler");
    if (!hedef || !v) return;
    if (!kur || !document.getElementById("bv-liste")) kurulum(hedef);
    var bv = (v.basvurular || []).slice(0, 6);
    document.getElementById("bv-liste").innerHTML = bv.length ? bv.map(basvuruKart).join("") : '<div class="bv-etiket">No applications yet. New sign-ups appear here.</div>';
    document.getElementById("is-liste").innerHTML = isSatirlari(v) || '<div class="bv-etiket">Waiting for the first order.</div>';
  }

  window.FateBolmeler = { guncelle: guncelle };
})();
