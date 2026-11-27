// Fate operasyon haritası: şirketi yöneten AI'lar, aralarındaki oklu akışlar ve canlı iş paketleri.
// Panel her /api/sahne yanıtında FateSema.guncelle(veri) çağırır.
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var W = 1240, H = 430, BW = 210, BH = 70;
  var R = { mavi: "#4C8DFF", sari: "#FFC043", yesil: "#21C46B", mor: "#9B7BFF", kirmizi: "#FF4D3D", beyaz: "#FFFFFF", gri: "#5E5E5E" };

  // 5 sütun x 3 satır ızgara
  var X = [110, 360, 620, 880, 1130], Y = [62, 200, 338];
  var NODES = {
    musteri:  { c: 0, r: 0, ad: "Customers",       alt: "send surprises",     tip: "dis",  renk: R.mavi },
    siparis:  { c: 1, r: 0, ad: "Order desk AI",   alt: "accept or reject",   tip: "ai",   renk: R.mavi },
    yazar:    { c: 2, r: 0, ad: "Writer AI",       alt: "notes and cards",    tip: "ai",   renk: R.mavi },
    hazine:   { c: 3, r: 0, ad: "Treasury AI",     alt: "ledger and payouts", tip: "ai",   renk: R.yesil },
    banka:    { c: 4, r: 0, ad: "Bank",            alt: "money out",          tip: "dis",  renk: R.yesil },
    ceo:      { c: 2, r: 1, ad: "CEO AI",          alt: "runs the company",   tip: "ceo",  renk: R.beyaz },
    kurucu:   { c: 4, r: 1, ad: "Founders",        alt: "hands off",          tip: "insan", renk: R.gri },
    ajanlar:  { c: 0, r: 2, ad: "Fate agents",     alt: "on the street",      tip: "dis",  renk: R.sari },
    dagitim:  { c: 1, r: 2, ad: "Dispatch AI",     alt: "offers and routes",  tip: "ai",   renk: R.sari },
    kanit:    { c: 2, r: 2, ad: "Proof AI",        alt: "checks photos",      tip: "ai",   renk: R.yesil },
    dogrulama:{ c: 3, r: 2, ad: "Verification AI", alt: "ID and records",     tip: "ai",   renk: R.mor },
  };
  Object.keys(NODES).forEach(function (k) { NODES[k].x = X[NODES[k].c]; NODES[k].y = Y[NODES[k].r]; });

  // Kenarlar: [kaynak, hedef, renk, kayma]. Kayma çift yönlü kenarları ayırır.
  var EDGES = [
    ["musteri", "siparis", R.mavi, -10], ["siparis", "musteri", R.kirmizi, 10],
    ["siparis", "yazar", R.mavi, 0],
    ["siparis", "ceo", R.mavi, 0],
    ["yazar", "dagitim", R.mavi, 0],
    ["yazar", "musteri", R.mavi, 0, "ust"],
    ["ceo", "dagitim", R.sari, 0],
    ["dagitim", "ajanlar", R.sari, -10], ["ajanlar", "dagitim", R.sari, 10],
    ["ajanlar", "kanit", R.yesil, 0, "alt"],
    ["kanit", "hazine", R.yesil, 0],
    ["hazine", "banka", R.yesil, 0],
    ["hazine", "ajanlar", R.yesil, 0, "ust2"],
    ["ajanlar", "dogrulama", R.mor, 0, "alt2"],
    ["dogrulama", "ceo", R.mor, 0],
    ["ceo", "hazine", R.yesil, 50],
    ["ceo", "kanit", R.yesil, 0],
  ];

  var kok, svg, paketKatman, sayac = {}, sonIs = {}, gorulen = {}, ilk = true, paketler = [], logEl, kartEl, yollar = {};

  function el(ad, attr, ebeveyn) {
    var e = document.createElementNS(NS, ad);
    for (var k in attr) e.setAttribute(k, attr[k]);
    if (ebeveyn) ebeveyn.appendChild(e);
    return e;
  }
  function kid(a, b) { return a + ">" + b; }

  // Ortogonal (dik açılı, köşeleri yuvarlak) yol
  function yolHesapla(a, b, kayma, ozel) {
    var r = 10;
    var ax = a.x, ay = a.y, bx = b.x, by = b.y;
    function köşeli(noktalar) {
      var d = "M" + noktalar[0][0] + "," + noktalar[0][1];
      for (var i = 1; i < noktalar.length - 1; i++) {
        var p = noktalar[i - 1], q = noktalar[i], s = noktalar[i + 1];
        var d1 = Math.min(r, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2), d2 = Math.min(r, Math.hypot(s[0] - q[0], s[1] - q[1]) / 2);
        var u1 = [(q[0] - p[0]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1), (q[1] - p[1]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)];
        var u2 = [(s[0] - q[0]) / (Math.hypot(s[0] - q[0], s[1] - q[1]) || 1), (s[1] - q[1]) / (Math.hypot(s[0] - q[0], s[1] - q[1]) || 1)];
        d += " L" + (q[0] - u1[0] * d1) + "," + (q[1] - u1[1] * d1) + " Q" + q[0] + "," + q[1] + " " + (q[0] + u2[0] * d2) + "," + (q[1] + u2[1] * d2);
      }
      var son = noktalar[noktalar.length - 1];
      return d + " L" + son[0] + "," + son[1];
    }
    var hw = BW / 2, hh = BH / 2;
    if (ozel === "ust") return köşeli([[ax - 40, ay - hh], [ax - 40, ay - hh - 22], [bx + 40, by - hh - 22], [bx + 40, by - hh]]);
    if (ozel === "ust2") return köşeli([[ax - 60, ay + hh], [ax - 60, Y[1] - 46], [bx + 60, Y[1] - 46], [bx + 60, by - hh]]);
    if (ozel === "alt") return köşeli([[ax + 40, ay + hh], [ax + 40, ay + hh + 22], [bx - 40, by + hh + 22], [bx - 40, by + hh]]);
    if (ozel === "alt2") return köşeli([[ax - 40, ay + hh], [ax - 40, ay + hh + 36], [bx + 40, by + hh + 36], [bx + 40, by + hh]]);
    if (ay === by) { // yatay
      var sag = bx > ax;
      return köşeli([[ax + (sag ? hw : -hw), ay + kayma], [bx + (sag ? -hw : hw), by + kayma]]);
    }
    if (ax === bx) { // dikey
      var asg = by > ay;
      return köşeli([[ax + kayma, ay + (asg ? hh : -hh)], [bx + kayma, by + (asg ? -hh : hh)]]);
    }
    // farklı satır ve sütun: dikey çık, yatay git, dikey gir
    var asagi = by > ay;
    var my = (ay + by) / 2;
    return köşeli([[ax + kayma, ay + (asagi ? hh : -hh)], [ax + kayma, my], [bx + kayma, my], [bx + kayma, by + (asagi ? -hh : hh)]]);
  }

  function kur(hedef) {
    kok = hedef;
    kok.innerHTML = "";
    var stil = document.createElement("style");
    stil.textContent =
      "#sema{background:#07080A;color:#fff;padding:14px 20px 12px;font-family:ui-monospace,Menlo,Consolas,monospace}" +
      "#sema .s-ust{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;color:#8A8F98;letter-spacing:.06em}" +
      "#sema .s-ust b{color:#fff;font-weight:600}" +
      "#sema .s-ust .canli{color:#21C46B}" +
      "#sema svg{width:100%;height:auto;display:block}" +
      "#sema .izgara line{stroke:#11141A;stroke-width:1}" +
      "#sema .kenar{fill:none;stroke-width:1.6;opacity:.38}" +
      "#sema .kenar-akis{fill:none;stroke-width:1.6;stroke-dasharray:2 10;animation:sAkis 1.4s linear infinite;opacity:.9}" +
      "#sema .kenar.sicak{opacity:.95;stroke-width:2.4}" +
      "@keyframes sAkis{to{stroke-dashoffset:-24}}" +
      "#sema .kopuk{fill:none;stroke:#3A3A3A;stroke-dasharray:3 6;stroke-width:1.2}" +
      "#sema .kutu{fill:#0E1117;stroke-width:1.4}" +
      "#sema .dugum.insan .kutu{fill:#0B0C0E;stroke:#3A3A3A;stroke-dasharray:4 4}" +
      "#sema .dugum.calisiyor .kutu{fill:#131A24}" +
      "#sema .serit{opacity:.9}" +
      "#sema .ad{fill:#fff;font-size:14px;font-weight:700}" +
      "#sema .alt{fill:#8A8F98;font-size:11px}" +
      "#sema .say{fill:#fff;font-size:12px}" +
      "#sema .insan .ad,#sema .insan .say{fill:#6A6A6A}" +
      "#sema .nabiz{animation:sNabiz 1.4s ease-in-out infinite}" +
      "@keyframes sNabiz{50%{opacity:.2}}" +
      "#sema .halka{fill:none;stroke-width:2;opacity:0}" +
      "#sema .dugum.calisiyor .halka{animation:sHalka 1s ease-out}" +
      "@keyframes sHalka{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.18)}}" +
      "#sema .s-alt{display:flex;justify-content:space-between;gap:16px;border-top:1px solid #1A1E26;padding-top:8px;margin-top:2px;font-size:12px;color:#8A8F98}" +
      "#sema .s-log{display:flex;gap:18px;overflow:hidden;white-space:nowrap;flex:1;min-width:0}" +
      "#sema .s-log b{color:#fff;font-weight:600}" +
      "#sema .s-lejant{display:flex;gap:12px;white-space:nowrap}" +
      "#sema .s-lejant i{display:inline-block;width:10px;height:3px;margin-right:5px;vertical-align:middle}" +
      "#sema .s-kart{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#fff;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#sema .s-kart i{font-style:normal;color:#8A8F98}" +
      "body.buyuk #sema .s-ust,body.buyuk #sema .s-alt{font-size:15px}body.buyuk #sema .s-kart{font-size:20px}" +
      "@media (prefers-reduced-motion:reduce){#sema .kenar-akis,#sema .nabiz,#sema .dugum.calisiyor .halka{animation:none}}";
    kok.appendChild(stil);

    var ust = document.createElement("div");
    ust.className = "s-ust";
    ust.innerHTML = '<span><b>OPERATIONS MAP</b>  every job below is done by AI</span><span id="sema-ozet"></span>';
    kok.appendChild(ust);

    svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Live map of the AI systems running Fate" }, kok);
    var defs = el("defs", {}, svg);
    [["mavi", R.mavi], ["sari", R.sari], ["yesil", R.yesil], ["mor", R.mor], ["kirmizi", R.kirmizi], ["gri", "#3A3A3A"]].forEach(function (m) {
      var mk = el("marker", { id: "ok-" + m[0], viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
      el("path", { d: "M0,0 L10,5 L0,10 z", fill: m[1] }, mk);
    });
    var izgara = el("g", { class: "izgara" }, svg);
    for (var gx = 0; gx <= W; gx += 40) el("line", { x1: gx, y1: 0, x2: gx, y2: H }, izgara);
    for (var gy = 0; gy <= H; gy += 40) el("line", { x1: 0, y1: gy, x2: W, y2: gy }, izgara);

    var kenarKatman = el("g", {}, svg);
    var renkAdi = function (c) { for (var k in R) if (R[k] === c) return k; return "gri"; };
    EDGES.forEach(function (e) {
      var d = yolHesapla(NODES[e[0]], NODES[e[1]], e[3] || 0, e[4]);
      var p = el("path", { d: d, class: "kenar", stroke: e[2], "marker-end": "url(#ok-" + renkAdi(e[2]) + ")" }, kenarKatman);
      el("path", { d: d, class: "kenar-akis", stroke: e[2], style: "animation-duration:" + (1.1 + Math.random() * 0.9).toFixed(2) + "s" }, kenarKatman);
      yollar[kid(e[0], e[1])] = p;
    });
    var k = NODES.kurucu, c = NODES.ceo;
    var ky = c.y + 22;
    el("path", { d: "M" + (k.x - BW / 2) + "," + ky + " L" + (c.x + BW / 2 + 70) + "," + ky, class: "kopuk" }, kenarKatman);
    el("line", { x1: c.x + BW / 2 + 52, y1: ky - 10, x2: c.x + BW / 2 + 72, y2: ky + 10, stroke: R.kirmizi, "stroke-width": 2 }, kenarKatman);
    el("line", { x1: c.x + BW / 2 + 72, y1: ky - 10, x2: c.x + BW / 2 + 52, y2: ky + 10, stroke: R.kirmizi, "stroke-width": 2 }, kenarKatman);
    var nt = el("text", { x: c.x + BW / 2 + 82, y: ky + 18, class: "alt" }, kenarKatman); nt.textContent = "no access";

    paketKatman = el("g", {}, svg);
    var dugumKatman = el("g", {}, svg);
    Object.keys(NODES).forEach(function (key) {
      var n = NODES[key];
      var g = el("g", { class: "dugum " + n.tip, id: "d-" + key, transform: "translate(" + (n.x - BW / 2) + "," + (n.y - BH / 2) + ")" }, dugumKatman);
      el("rect", { class: "halka", width: BW, height: BH, rx: 8, stroke: n.renk, style: "transform-origin:" + BW / 2 + "px " + BH / 2 + "px" }, g);
      el("rect", { class: "kutu", width: BW, height: BH, rx: 8, stroke: n.tip === "insan" ? "#3A3A3A" : n.tip === "ceo" ? "#FFFFFF" : n.renk + "AA" }, g);
      if (n.tip !== "insan") el("rect", { class: "serit", x: 0, y: 10, width: 3, height: BH - 20, fill: n.renk }, g);
      // simge: AI daire, CEO elmas, dış kare
      if (n.tip === "ai") { el("circle", { cx: BW - 18, cy: 18, r: 6, fill: "none", stroke: n.renk, "stroke-width": 1.5 }, g); el("circle", { cx: BW - 18, cy: 18, r: 2.5, fill: n.renk, class: "nabiz" }, g); }
      else if (n.tip === "ceo") { el("path", { d: "M" + (BW - 18) + ",10 L" + (BW - 10) + ",18 L" + (BW - 18) + ",26 L" + (BW - 26) + ",18 z", fill: "none", stroke: "#fff", "stroke-width": 1.5 }, g); el("circle", { cx: BW - 18, cy: 18, r: 2.5, fill: "#fff", class: "nabiz" }, g); }
      else if (n.tip === "dis") el("rect", { x: BW - 24, y: 12, width: 12, height: 12, fill: "none", stroke: n.renk, "stroke-width": 1.5 }, g);
      var t1 = el("text", { x: 14, y: 22, class: "ad" }, g); t1.textContent = n.ad;
      var t2 = el("text", { x: 14, y: 38, class: "alt" }, g); t2.textContent = n.alt;
      var t3 = el("text", { x: 14, y: 57, class: "say", id: "s-" + key }, g); t3.textContent = "";
      sayac[key] = 0;
    });

    var alt = document.createElement("div");
    alt.className = "s-alt";
    alt.innerHTML = '<div class="s-log" id="s-log"></div><div class="s-lejant">' +
      '<span><i style="background:' + R.mavi + '"></i>orders</span><span><i style="background:' + R.sari + '"></i>dispatch</span>' +
      '<span><i style="background:' + R.yesil + '"></i>money</span><span><i style="background:' + R.mor + '"></i>verification</span>' +
      '<span><i style="background:' + R.kirmizi + '"></i>rejected</span></div>';
    kok.appendChild(alt);
    logEl = alt.querySelector("#s-log");
    kartEl = document.createElement("div");
    kartEl.className = "s-kart";
    kartEl.style.display = "none";
    kok.appendChild(kartEl);

    requestAnimationFrame(ciz);
    setInterval(nabizPaketi, 900);
  }

  function paket(a, b, renk, buyuk) {
    var yol = yollar[kid(a, b)];
    if (!yol) return;
    var r = buyuk ? 6 : 2.6;
    var iz = buyuk ? el("circle", { r: r * 2.2, fill: renk, opacity: 0.18 }, paketKatman) : null;
    var c = el("circle", { r: r, fill: renk }, paketKatman);
    paketler.push({ yol: yol, uz: yol.getTotalLength(), t0: performance.now(), sure: buyuk ? 1300 : 1700 + Math.random() * 900, c: c, iz: iz });
    if (buyuk) {
      yol.classList.add("sicak");
      clearTimeout(yol._z);
      yol._z = setTimeout(function () { yol.classList.remove("sicak"); }, 1500);
      setTimeout(function () { calistir(b); }, 1200);
    }
  }
  function calistir(k) {
    var d = document.getElementById("d-" + k);
    if (!d) return;
    d.classList.remove("calisiyor");
    void d.getBoundingClientRect();
    d.classList.add("calisiyor");
    clearTimeout(d._z);
    d._z = setTimeout(function () { d.classList.remove("calisiyor"); }, 1500);
  }
  function ciz(t) {
    paketler = paketler.filter(function (p) {
      var o = (t - p.t0) / p.sure;
      if (o >= 1) { p.c.remove(); if (p.iz) p.iz.remove(); return false; }
      var e = o < 0.5 ? 2 * o * o : 1 - Math.pow(-2 * o + 2, 2) / 2;
      var pt = p.yol.getPointAtLength(p.uz * e);
      p.c.setAttribute("cx", pt.x); p.c.setAttribute("cy", pt.y);
      if (p.iz) { p.iz.setAttribute("cx", pt.x); p.iz.setAttribute("cy", pt.y); }
      return true;
    });
    requestAnimationFrame(ciz);
  }
  // Sürekli arka plan işi: AI'lar birbirine küçük durum paketleri yollar
  var NABIZ = [["ceo", "dagitim"], ["ceo", "hazine"], ["ceo", "kanit"], ["siparis", "ceo"], ["dogrulama", "ceo"], ["dagitim", "ajanlar"], ["ajanlar", "dagitim"], ["hazine", "banka"], ["siparis", "yazar"], ["kanit", "hazine"]];
  function nabizPaketi() {
    if (document.hidden) return;
    var e = NABIZ[Math.floor(Math.random() * NABIZ.length)];
    var kenar = EDGES.filter(function (x) { return x[0] === e[0] && x[1] === e[1]; })[0];
    paket(e[0], e[1], kenar ? kenar[2] : R.gri, false);
  }

  // Olay metninden hangi AI'lar arasında iş aktığını çıkar (TR ve EN)
  function olayYolu(o) {
    var m = String(o.metin || "").toLowerCase(), tur = o.tur, Y = [];
    var has = function () { for (var i = 0; i < arguments.length; i++) if (m.indexOf(arguments[i]) >= 0) return true; return false; };
    if (has("applied to become", "başvurdu", "documents", "belgelerini")) Y.push(["ajanlar", "dogrulama", R.mor, "dogrulama", "scanning docs"]);
    else if (has("approved, now", "onaylandı, artık")) Y.push(["dogrulama", "ceo", R.mor, "dogrulama", "approved agent"]);
    else if (has("needs a new", "yeni belge") || (tur === "ret" && has("(sim)") && has("rejected", "reddedildi"))) Y.push(["dogrulama", "ceo", R.kirmizi, "dogrulama", "rejected docs"]);
    else if (has("new order", "yeni sipariş")) Y.push(["musteri", "siparis", R.mavi, "siparis", "reviewing order"]);
    else if (tur === "ret" && /^s\d+/.test(m)) Y.push(["siparis", "musteri", R.kirmizi, "siparis", "rejected order"]);
    else if (/^s\d+/.test(m) && has("accepted", "kabul edildi")) { Y.push(["siparis", "yazar", R.mavi, "yazar", "wrote notes"]); Y.push(["yazar", "dagitim", R.mavi, "dagitim", "dispatching"]); }
    else if (has("offered", "teklif edildi")) Y.push(["dagitim", "ajanlar", R.sari, "dagitim", "re-routing"]);
    else if (has("accepted the task", "görevi kabul")) Y.push(["ajanlar", "dagitim", R.sari, "dagitim", "offer taken"]);
    else if (has("heading", "gidiyor", "spotted", "gördü", "arriving", "geliyor", "geldi")) Y.push(["ajanlar", "dagitim", R.sari, "dagitim", "live signal"]);
    else if (has("proof", "kanıt")) Y.push(["ajanlar", "kanit", tur === "ret" ? R.kirmizi : R.yesil, "kanit", "checked proof"]);
    else if (has("delivered", "teslim edildi")) { Y.push(["kanit", "hazine", R.yesil, "hazine", "booked delivery"]); Y.push(["hazine", "ajanlar", R.yesil, "hazine", "paid an agent"]); }
    else if (has("withdrawal", "para çekme")) Y.push(["hazine", "banka", tur === "ret" ? R.kirmizi : R.yesil, "hazine", "sent payout"]);
    else if (tur === "kart" || has("finished", "bitti")) Y.push(["yazar", "musteri", R.mavi, "yazar", "sent a card"]);
    else if (has("declined", "istemedi", "did not come", "gelmedi", "refund", "iade")) Y.push(["kanit", "hazine", R.kirmizi, "hazine", "refunded"]);
    else Y.push(["ceo", "dagitim", R.gri, "ceo", "monitoring"]);
    return Y;
  }

  function kac(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function kisalt(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "." : s; }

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
          setTimeout(function () { paket(y[0], y[1], y[2], true); }, j * 700);
          sayac[y[3]] = (sayac[y[3]] || 0) + 1;
          sonIs[y[3]] = y[4];
        });
        sayac.ceo++;
        sonIs.ceo = "coordinating";
        calistir("ceo");
        yaz();
        var s = document.createElement("span");
        s.innerHTML = "<b>" + kac(o.z) + "</b> " + kac(kisalt(o.metin, 90));
        logEl.insertBefore(s, logEl.firstChild);
        while (logEl.childNodes.length > 5) logEl.removeChild(logEl.lastChild);
      }, i * 500);
    });

    var eller = v.eller || [];
    sonIs.ajanlar = eller.filter(function (e) { return e.burada; }).length + " on site, " + eller.length + " total";
    sonIs.kurucu = (v.insanDokunusu || 0) + " human touches";
    sonIs.musteri = (v.siparisler || []).length + " recent orders";
    sonIs.banka = ((v.kasa || {}).cekilen / 100 || 0).toFixed(2) + " TL paid out";
    yaz();
    var ozet = document.getElementById("sema-ozet");
    if (ozet) {
      var aiAcik = /açık|^on|online/i.test(String(v.ai || ""));
      ozet.innerHTML = (aiAcik ? '<span class="canli">AI ONLINE</span>' : "AI FALLBACK") + (v.sim ? "  /  simulated traffic on" : "");
    }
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
      if (n.tip === "ai" || n.tip === "ceo") t.textContent = kisalt((sayac[k] || 0) + " jobs, " + (sonIs[k] || "idle"), 26);
      else t.textContent = kisalt(sonIs[k] || "", 26);
    });
  }

  window.FateSema = { guncelle: guncelle };
})();
