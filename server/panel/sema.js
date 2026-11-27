// Fate operasyon şeması: şirketi yöneten AI'lar ve aralarındaki canlı iş akışı.
// Panel her /api/sahne yanıtında FateSema.guncelle(veri) çağırır. Yeni olaylar paket olarak akar.
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var W = 1200, H = 330;
  var NODES = {
    musteri:  { x: 90,   y: 70,  ad: "Customers",       alt: "orders in",          tip: "dis" },
    ajanlar:  { x: 90,   y: 260, ad: "Fate agents",     alt: "on the street",      tip: "dis" },
    banka:    { x: 1110, y: 260, ad: "Bank",            alt: "payouts out",        tip: "dis" },
    kurucu:   { x: 1110, y: 70,  ad: "Founders",        alt: "hands off",          tip: "insan" },
    ceo:      { x: 600,  y: 165, ad: "CEO AI",          alt: "runs the company",   tip: "ceo" },
    siparis:  { x: 330,  y: 70,  ad: "Order desk AI",   alt: "accepts or rejects", tip: "ai" },
    yazar:    { x: 600,  y: 40,  ad: "Writer AI",       alt: "notes and cards",    tip: "ai" },
    dagitim:  { x: 330,  y: 260, ad: "Dispatch AI",     alt: "offers and routes",  tip: "ai" },
    kanit:    { x: 600,  y: 290, ad: "Proof AI",        alt: "checks photos",      tip: "ai" },
    dogrulama:{ x: 870,  y: 290, ad: "Verification AI", alt: "ID and records",     tip: "ai" },
    hazine:   { x: 870,  y: 70,  ad: "Treasury AI",     alt: "ledger and payouts", tip: "ai" },
  };
  var EDGES = [
    ["musteri", "siparis"], ["siparis", "ceo"], ["siparis", "yazar"], ["yazar", "musteri"], ["ceo", "dagitim"],
    ["dagitim", "ajanlar"], ["ajanlar", "dagitim"], ["ajanlar", "kanit"], ["kanit", "hazine"], ["hazine", "ajanlar"],
    ["hazine", "banka"], ["ajanlar", "dogrulama"], ["dogrulama", "ceo"], ["ceo", "hazine"], ["ceo", "kanit"], ["yazar", "dagitim"],
  ];
  var RENK = { yesil: "#05A357", kirmizi: "#E11900", sari: "#FFC043", beyaz: "#FFFFFF", gri: "#5A5A5A", koyu: "#1F1F1F" };

  var kok, svg, paketKatman, sayac = {}, sonIs = {}, gorulen = {}, ilk = true, paketler = [], logEl, kartEl;

  function el(ad, attr, ebeveyn) {
    var e = document.createElementNS(NS, ad);
    for (var k in attr) e.setAttribute(k, attr[k]);
    if (ebeveyn) ebeveyn.appendChild(e);
    return e;
  }
  function kenarId(a, b) { return "k-" + a + "-" + b; }

  function kur(hedef) {
    kok = hedef;
    kok.innerHTML = "";
    var stil = document.createElement("style");
    stil.textContent =
      "#sema{background:#0A0A0A;color:#fff;padding:14px 20px 10px;font-family:ui-monospace,Menlo,Consolas,monospace}" +
      "#sema .ust{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;color:#8A8A8A;letter-spacing:.06em}" +
      "#sema .ust b{color:#fff;font-weight:600}" +
      "#sema svg{width:100%;height:auto;display:block}" +
      "#sema .kenar{fill:none;stroke:#262626;stroke-width:1.2}" +
      "#sema .kenar.akis{stroke:#3A3A3A;stroke-dasharray:3 7;animation:semaAkis 1.6s linear infinite}" +
      "#sema .kenar.kopuk{stroke:#3A3A3A;stroke-dasharray:2 6}" +
      "@keyframes semaAkis{to{stroke-dashoffset:-20}}" +
      "#sema .dugum rect{fill:#121212;stroke:#3A3A3A;stroke-width:1}" +
      "#sema .dugum.ai rect{stroke:#5A5A5A}" +
      "#sema .dugum.ceo rect{stroke:#FFFFFF;stroke-width:1.4}" +
      "#sema .dugum.insan rect{stroke:#3A3A3A;stroke-dasharray:3 3}" +
      "#sema .dugum.calisiyor rect{stroke:#05A357}" +
      "#sema .ad{fill:#fff;font-size:13px;font-weight:700}" +
      "#sema .alt{fill:#8A8A8A;font-size:10px}" +
      "#sema .say{fill:#fff;font-size:12px}" +
      "#sema .son{fill:#05A357;font-size:10px}" +
      "#sema .insan .ad{fill:#8A8A8A}" +
      "#sema .nabiz{fill:#05A357;animation:semaNabiz 1.2s ease-in-out infinite}" +
      "@keyframes semaNabiz{50%{opacity:.25}}" +
      "#sema .log{display:flex;gap:18px;overflow:hidden;white-space:nowrap;font-size:12px;color:#8A8A8A;border-top:1px solid #1F1F1F;padding-top:8px;margin-top:4px}" +
      "#sema .log span b{color:#fff;font-weight:600}" +
      "#sema .kart{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#fff;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#sema .kart i{font-style:normal;color:#8A8A8A}" +
      "body.buyuk #sema .ust,body.buyuk #sema .log{font-size:16px}body.buyuk #sema .kart{font-size:20px}" +
      "@media (prefers-reduced-motion:reduce){#sema .kenar.akis,#sema .nabiz{animation:none}}";
    kok.appendChild(stil);

    var ust = document.createElement("div");
    ust.className = "ust";
    ust.innerHTML = '<span><b>OPERATIONS MAP</b>  every job below is done by AI</span><span id="sema-ozet"></span>';
    kok.appendChild(ust);

    svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Live map of the AI systems running Fate" }, kok);
    var kenarKatman = el("g", {}, svg);
    EDGES.forEach(function (e) {
      var a = NODES[e[0]], b = NODES[e[1]];
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var bukul = (e[0] < e[1] ? 1 : -1) * 14;
      var d = "M" + a.x + "," + a.y + " Q" + (mx + bukul) + "," + (my - bukul) + " " + b.x + "," + b.y;
      el("path", { d: d, id: kenarId(e[0], e[1]), class: "kenar akis" }, kenarKatman);
    });
    // Kurucular şirkete bağlı değil: kopuk çizgi
    el("path", { d: "M" + NODES.kurucu.x + "," + (NODES.kurucu.y + 22) + " L" + (NODES.ceo.x + 120) + "," + (NODES.ceo.y - 30), class: "kenar kopuk" }, kenarKatman);
    var kes = el("text", { x: (NODES.kurucu.x + NODES.ceo.x + 120) / 2 + 6, y: (NODES.kurucu.y + 22 + NODES.ceo.y - 30) / 2 - 4, class: "alt" }, kenarKatman);
    kes.textContent = "no access";

    paketKatman = el("g", {}, svg);
    var dugumKatman = el("g", {}, svg);
    Object.keys(NODES).forEach(function (k) {
      var n = NODES[k];
      var g = el("g", { class: "dugum " + n.tip, id: "d-" + k, transform: "translate(" + (n.x - 82) + "," + (n.y - 26) + ")" }, dugumKatman);
      el("rect", { width: 164, height: 52, rx: 4 }, g);
      if (n.tip === "ai" || n.tip === "ceo") el("circle", { cx: 152, cy: 12, r: 3.5, class: "nabiz" }, g);
      var t1 = el("text", { x: 10, y: 18, class: "ad" }, g); t1.textContent = n.ad;
      var t2 = el("text", { x: 10, y: 31, class: "alt" }, g); t2.textContent = n.alt;
      var t3 = el("text", { x: 10, y: 45, class: "say", id: "s-" + k }, g); t3.textContent = "";
      sayac[k] = 0;
    });

    logEl = document.createElement("div");
    logEl.className = "log";
    kok.appendChild(logEl);
    kartEl = document.createElement("div");
    kartEl.className = "kart";
    kok.appendChild(kartEl);

    requestAnimationFrame(ciz);
  }

  function paket(a, b, renk) {
    var yol = document.getElementById(kenarId(a, b));
    if (!yol) return;
    var c = el("circle", { r: 4.5, fill: renk || RENK.yesil }, paketKatman);
    paketler.push({ yol: yol, uz: yol.getTotalLength(), t0: performance.now(), sure: 1100 + Math.random() * 500, c: c });
    calistir(b);
  }
  function calistir(k) {
    var d = document.getElementById("d-" + k);
    if (!d) return;
    d.classList.add("calisiyor");
    clearTimeout(d._z);
    d._z = setTimeout(function () { d.classList.remove("calisiyor"); }, 1400);
  }
  function ciz(t) {
    paketler = paketler.filter(function (p) {
      var o = (t - p.t0) / p.sure;
      if (o >= 1) { p.c.remove(); return false; }
      var pt = p.yol.getPointAtLength(p.uz * o);
      p.c.setAttribute("cx", pt.x);
      p.c.setAttribute("cy", pt.y);
      return true;
    });
    requestAnimationFrame(ciz);
  }

  // Olay metninden hangi AI'ların arasında iş aktığını çıkar (TR ve EN metinler)
  function olayYolu(o) {
    var m = String(o.metin || "").toLowerCase(), tur = o.tur;
    var Y = [];
    var has = function () { for (var i = 0; i < arguments.length; i++) if (m.indexOf(arguments[i]) >= 0) return true; return false; };
    if (has("new order", "yeni sipariş")) Y.push(["musteri", "siparis", RENK.beyaz, "siparis", "reviewing order"]);
    else if (tur === "ret" && has("rejected (ai)", "reddedildi (ai)", "rejected (rule", "reddedildi (kural")) Y.push(["siparis", "ceo", RENK.kirmizi, "siparis", "rejected an order"]);
    else if (has("accepted (ai)", "kabul edildi (ai)", "accepted (rule", "accepted (fallback", "kabul edildi (")) { Y.push(["siparis", "yazar", RENK.yesil, "yazar", "wrote task notes"]); Y.push(["yazar", "dagitim", RENK.yesil, "dagitim", "dispatching tasks"]); }
    else if (has("offered", "teklif edildi")) Y.push(["dagitim", "ajanlar", RENK.sari, "dagitim", "re-routed an offer"]);
    else if (has("accepted the task", "görevi kabul")) Y.push(["ajanlar", "dagitim", RENK.yesil, "dagitim", "offer accepted"]);
    else if (has("heading", "gidiyor", "spotted", "gördü", "arriving", "geliyor", "geldi")) Y.push(["ajanlar", "dagitim", RENK.sari, "dagitim", "live signal"]);
    else if (has("proof", "kanıt")) Y.push(["ajanlar", "kanit", tur === "ret" ? RENK.kirmizi : RENK.yesil, "kanit", "checked a proof photo"]);
    else if (has("delivered", "teslim edildi")) { Y.push(["kanit", "hazine", RENK.yesil, "hazine", "booked a delivery"]); Y.push(["hazine", "ajanlar", RENK.yesil, "hazine", "paid a Fate agent"]); }
    else if (has("withdrawal", "para çekme")) Y.push(["hazine", "banka", tur === "ret" ? RENK.kirmizi : RENK.yesil, "hazine", "decided a payout"]);
    else if (has("documents", "belgelerini", "application", "başvuru")) Y.push(["ajanlar", "dogrulama", RENK.beyaz, "dogrulama", "checking documents"]);
    else if (has("approved, now", "onaylandı, artık", "verified")) Y.push(["dogrulama", "ceo", RENK.yesil, "dogrulama", "approved an agent"]);
    else if (tur === "ret" && has("agent", "tesadüfçü") && has("rejected", "reddedildi")) Y.push(["dogrulama", "ceo", RENK.kirmizi, "dogrulama", "rejected an applicant"]);
    else if (tur === "kart" || has("card", "kart")) Y.push(["yazar", "musteri", RENK.beyaz, "yazar", "sent the end-of-day card"]);
    else if (has("declined", "istemedi", "did not come", "gelmedi", "refund", "iade")) Y.push(["kanit", "hazine", RENK.kirmizi, "hazine", "processed a refund"]);
    else Y.push(["ceo", "dagitim", RENK.gri, "ceo", "monitoring"]);
    return Y;
  }

  function kac(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function guncelle(v) {
    if (!v) return;
    var hedef = document.getElementById("sema");
    if (!hedef) return;
    if (!svg || !hedef.contains(svg)) kur(hedef);

    var yeni = [];
    (v.olaylar || []).slice().reverse().forEach(function (o) {
      var k = o.z + "|" + o.metin;
      if (gorulen[k]) return;
      gorulen[k] = 1;
      yeni.push(o);
    });
    if (ilk) { ilk = false; yeni = yeni.slice(-3); }
    yeni.forEach(function (o, i) {
      setTimeout(function () {
        olayYolu(o).forEach(function (y, j) {
          setTimeout(function () { paket(y[0], y[1], y[2]); }, j * 600);
          sayac[y[3]] = (sayac[y[3]] || 0) + 1;
          sonIs[y[3]] = y[4];
        });
        sayac.ceo++;
        sonIs.ceo = "coordinating";
        yaz();
        var s = document.createElement("span");
        s.innerHTML = "<b>" + kac(o.z) + "</b> " + kac(o.metin).slice(0, 110);
        logEl.insertBefore(s, logEl.firstChild);
        while (logEl.childNodes.length > 6) logEl.removeChild(logEl.lastChild);
      }, i * 450);
    });

    var ajanSay = (v.eller || []).length, burada = (v.eller || []).filter(function (e) { return e.burada; }).length;
    sonIs.ajanlar = burada + " on site, " + ajanSay + " total";
    sonIs.kurucu = (v.insanDokunusu || 0) + " human touches";
    sonIs.musteri = (v.siparisler || []).length + " recent orders";
    var k = v.kasa || {};
    sonIs.banka = ((k.cekilen || 0) / 100).toFixed(2) + " TL paid out";
    yaz();
    var ozet = document.getElementById("sema-ozet");
    if (ozet) ozet.textContent = "AI " + (String(v.ai || "").indexOf("açık") >= 0 || String(v.ai || "").toLowerCase().indexOf("on") === 0 ? "online" : "fallback") + (v.sim ? "  /  simulated traffic on" : "");

    var kart = null;
    (v.siparisler || []).some(function (s) { if (s.kart) { kart = s; return true; } return false; });
    kartEl.innerHTML = kart ? "<i>Last card, " + kac(kart.id) + ":</i> " + kac(kart.kart) : "";
    kartEl.style.display = kart ? "" : "none";
  }

  function yaz() {
    Object.keys(NODES).forEach(function (k) {
      var t = document.getElementById("s-" + k);
      if (!t) return;
      var n = NODES[k];
      if (n.tip === "ai" || n.tip === "ceo") { var is = sonIs[k] || "idle"; t.textContent = (sayac[k] || 0) + " jobs, " + (is.length > 15 ? is.slice(0, 14) + "." : is); }
      else { var x = sonIs[k] || ""; t.textContent = x.length > 22 ? x.slice(0, 21) + "." : x; }
      t.setAttribute("class", n.tip === "insan" ? "alt" : "say");
    });
  }

  window.FateSema = { guncelle: guncelle };
})();
