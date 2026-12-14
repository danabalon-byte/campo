/* Manejo del M2 (labores de «metro cuadrado» del limonar): menú del practicante y su informe en la tutoría.
   La guía va primero, como capa que hay que leer y confirmar (m2-guia.js). Los datos viven en Firestore:
   practica/{uid}/m2/{AAAA-MM-DD_Cn} (una faena por día y cuartel) y practica/{uid}/m2lectura/guia (confirmación de lectura).
   Riego perdido: el riego programado de limones es de 1,5 h; cada faena con la válvula cerrada suma 90 min. */
(function () {
  "use strict";
  /* Enlace directo de la demo (?demo=practicante&m2): solo vista de practicante, sin selector de perfiles (a prueba de versiones en caché) */
  try {
    if (/[?&]demo=practicante(&|$)/.test(location.search) && /[?&]m2(=|&|$)/.test(location.search)) {
      var sd = document.createElement("style"); sd.textContent = "#demoSw{display:none!important}"; (document.head || document.documentElement).appendChild(sd);
    }
  } catch (e) { }
  var ORDEN = [3, 2, 4, 1, 5];
  var ARB = { 1: 87, 2: 44, 3: 22, 4: 63, 5: 109 };      /* árboles por cuartel, según los registros del campo */
  var HIL = { 1: 5, 2: 4, 3: 4, 4: 5, 5: 6 };            /* hileras por cuartel */
  var RIEGO_MIN = 90, MAXF = 12;
  /* Polígonos del plano de la app (mismas coordenadas que «Sectores en el plano», 749 × 922). */
  var PL = [{"id":"n1","g":"nogal","z":[{"p":"587,108 474,191 550,321 656,228","c":[567,212],"t":"1N"},{"p":"735,365 660,235 554,328 645,486 671,470 650,433","c":[653,386],"t":"1S"}]},{"id":"n2","g":"nogal","z":[{"p":"471,192 388,267 462,398 547,324","c":[467,295],"t":"2N"},{"p":"551,555 642,488 551,331 466,405","c":[553,445],"t":"2S"}]},{"id":"n3","g":"nogal","z":[{"p":"385,269 273,354 353,494 459,401","c":[368,380],"t":"3N"},{"p":"435,639 548,557 463,408 357,502","c":[451,526],"t":"3S"}]},{"id":"n4","g":"nogal","z":[{"p":"268,357 206,398 293,547 349,498","c":[279,450],"t":"4N"},{"p":"373,684 432,642 353,505 297,554","c":[364,596],"t":"4S"}]},{"id":"l1","g":"limon","z":[{"p":"215,481 85,578 44,522 168,406","c":[128,497],"t":"1"}]},{"id":"l2","g":"limon","z":[{"p":"113,436 42,517 14,481 80,391","c":[62,456],"t":"2"}]},{"id":"l3","g":"limon","z":[{"p":"167,377 117,433 82,385 128,327","c":[124,381],"t":"3"}]},{"id":"l4","g":"limon","z":[{"p":"290,308 172,375 130,321 226,219","c":[205,306],"t":"4"}]},{"id":"l5","g":"limon","z":[{"p":"432,182 296,303 231,215 378,108","c":[334,202],"t":"5"}]},{"id":"l6a","g":"limon","z":[{"p":"384,104 450,56 503,129 437,177","c":[443,116],"t":"6A"}]},{"id":"l6b","g":"olivo","z":[{"p":"450,56 507,14 560,87 503,129","c":[505,71],"t":"6B"}]}];
  var COL = { pend: "#E8D67F", curso: "#7FB2E5", medias: "#F0B35A", ok: "#7DBB96" };
  var PASOS = [
    ["dial", "Cerré la válvula del cuartel (dial en «cerrado») y anoté la hora.", 1],
    ["mover", "Moví las líneas de riego 1 m a cada lado del tronco."],
    ["m2", "Limpié el metro cuadrado con azadón o rastrillo: 50 cm a cada lado."],
    ["malla", "Limpié la maleza entre la malla y el tronco."],
    ["hoyos", "Tapé los hoyos de la base y cubrí el pan de raíz."],
    ["tutor", "Dejé firmes los tutores sueltos."],
    ["caracoles", "Registré los caracoles (fotos y descripción) y los aplasté con el zapato."],
    ["hileras", "Avancé por todas las hileras del cuartel."],
    ["lineas", "Dejé las líneas a unos 30 cm del tronco, a cada lado.", 1],
    ["auto", "Devolví el dial a «automático» y anoté la hora.", 1]
  ];
  var S = { f: null, guiaAb: false, tick: null, timer: null };

  function clon(o) { return JSON.parse(JSON.stringify(o)); }
  function estilos() {
    if (document.getElementById("m2Css")) return;
    var s = document.createElement("style"); s.id = "m2Css";
    s.textContent = (window.M2_GUIA_CSS || "") +
      ".m2-clock{background:var(--hero);color:var(--on-hero);border-radius:18px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px}" +
      ".m2-clock b{font-size:46px;font-variant-numeric:tabular-nums;letter-spacing:.02em;line-height:1;color:var(--lemon)}.m2-clock small{display:block;opacity:.85}" +
      ".m2-st{display:flex;justify-content:space-between;align-items:center;gap:8px;border:1px dashed var(--line);border-radius:12px;padding:8px 10px}" +
      ".m2-cu{display:grid;grid-template-columns:48px 1fr auto;gap:10px;align-items:center;text-align:left;width:100%}" +
      ".m2-cu .n{font-size:28px;font-weight:700;text-align:center}.m2-cu small{display:block;color:var(--muted);font-weight:400}" +
      ".m2-map{display:block;width:100%;height:auto;border-radius:14px}.m2-map polygon[data-c]{cursor:pointer}.m2-map polygon[data-c]:focus{outline:none;stroke:#1B2B24;stroke-width:6}" +
      ".m2-leg{font-size:14px;color:var(--muted)}.m2-cnt{display:flex;justify-content:space-between;align-items:center;gap:8px;border:1px solid var(--line);border-radius:12px;padding:6px 10px}" +
      ".m2-cnt span.c{display:flex;gap:10px;align-items:center}.m2-cnt button{width:44px;height:44px;border-radius:50%;border:2px solid var(--accent);background:var(--surface);color:var(--accent);font-weight:700;font-size:22px}" +
      ".m2-cnt output{min-width:28px;text-align:center;font-weight:700;font-size:20px}.m2-ph{display:flex;flex-wrap:wrap;gap:6px}.m2-ph img{width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--line)}" +
      ".m2-en{background:var(--surface-2);border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:15px}" +
      ".m2-gf{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--line);padding:10px 0 max(10px,env(safe-area-inset-bottom));display:grid;gap:8px}" +
      ".m2-gb{border-left:5px solid var(--lemon);background:var(--surface-2);border-radius:0 12px 12px 0;padding:10px 12px;font-size:15px}";
    document.head.appendChild(s);
  }
  function fh(h, iso) { return iso ? h.hora(iso) : "—"; }
  function ms(f) {
    var t = 0, ahora = Date.now();
    (f.tramos || []).forEach(function (r) { var a = Date.parse(r.ini), b = r.fin ? Date.parse(r.fin) : ahora; if (b > a) t += b - a; });
    return t;
  }
  function hms(n) { var s = Math.floor(n / 1000), p = function (x) { return String(x).padStart(2, "0"); }; return p(Math.floor(s / 3600)) + ":" + p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60); }
  function hm(min) { return Math.floor(min / 60) + " h " + String(min % 60).padStart(2, "0") + " min"; }
  function cuartelDe(x, n) { var c = (x.P.cuarteles || []).filter(function (k) { return k.planoId === "l" + n; })[0]; return c || null; }
  function estado(D, n) {
    var l = (D.m2 || []).filter(function (f) { return f.cuartel === n; });
    if (l.some(function (f) { return f.estado === "terminada"; })) return "ok";
    if (l.some(function (f) { return f.estado === "en_curso"; })) return "curso";
    if (l.some(function (f) { return f.estado === "medias"; })) return "medias";
    return "pend";
  }
  var NOM = { pend: "Pendiente", curso: "En curso", medias: "A medias", ok: "Terminado" };

  /* ---- plano ---- */
  function plano(D, alElegir) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 749 700"); s.setAttribute("class", "m2-map"); s.setAttribute("role", "group"); s.setAttribute("aria-label", "Plano del campo con los cuarteles de limón");
    var r = document.createElementNS(NS, "rect"); r.setAttribute("width", 749); r.setAttribute("height", 700); r.setAttribute("rx", 24); r.setAttribute("fill", "#EAF0E6"); s.appendChild(r);
    PL.forEach(function (x) {
      x.z.forEach(function (z) {
        var lim = x.g === "limon" && x.id !== "l6a", n = lim ? Number(z.t) : 0, p = document.createElementNS(NS, "polygon");
        p.setAttribute("points", z.p); p.setAttribute("stroke-width", 3);
        var fill = x.g === "nogal" ? "#B9D0B8" : x.g === "olivo" ? "#C9CFA5" : x.id === "l6a" ? "#DDD3A0" : COL[estado(D, n)];
        p.setAttribute("fill", fill); p.setAttribute("stroke", x.g === "nogal" ? "#3F7050" : x.g === "olivo" ? "#8A8F55" : x.id === "l6a" ? "#9A8A3A" : "#B79D1F");
        if (lim) {
          p.setAttribute("data-c", n); p.setAttribute("tabindex", 0); p.setAttribute("role", "button"); p.setAttribute("aria-label", "Cuartel " + n + ", " + NOM[estado(D, n)]);
          p.addEventListener("click", function () { alElegir(n); }); p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alElegir(n); } });
        }
        s.appendChild(p);
        var t = document.createElementNS(NS, "text"); t.setAttribute("x", z.c[0]); t.setAttribute("y", z.c[1] + 11); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-weight", "700");
        t.setAttribute("font-size", lim ? 34 : 30); t.setAttribute("fill", "#1B2B24"); t.setAttribute("pointer-events", "none"); t.textContent = lim ? "C" + z.t : x.id === "l6a" ? "6A" : z.t; s.appendChild(t);
      });
    });
    return s;
  }

  /* ---- guía: capa principal ---- */
  function guia(x, obligatoria) {
    var h = x.h;
    if (document.getElementById("m2Guia")) return;
    estilos();
    var ov = h.el("div", "pr-ov"); ov.id = "m2Guia"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Guía del metro cuadrado");
    var c = h.el("div"); ov.appendChild(c);
    var salir = h.btn("pr-b", obligatoria ? "← Volver a Inicio" : "← Volver", function () { ov.remove(); S.guiaAb = false; if (obligatoria) { x.P.tab = "inicio"; x.pinta(); } });
    c.appendChild(salir);
    if (obligatoria) c.appendChild(h.el("p", "m2-gb", "Antes de entrar al menú M2, lee la guía hasta el final y confirma que la leíste."));
    var g = h.el("div", "m2g"); g.innerHTML = window.M2_GUIA_HTML || ""; c.appendChild(g);
    if (obligatoria) {
      var pie = h.el("div", "m2-gf"), prog = h.el("p", "pr-n", "Llega hasta el final de la guía para continuar."), lab = h.el("label", "pr-ck"), ck = h.el("input");
      ck.type = "checkbox"; ck.disabled = true; lab.appendChild(ck); lab.appendChild(h.el("span", null, "Leí y entendí la guía"));
      var ok = h.btn("pr-p", "Continuar al menú M2", async function () {
        ok.disabled = true;
        try { await x.db.doc("practica/" + x.uid + "/m2lectura/guia").set({ version: window.M2_GUIA_VERSION, ts: new Date().toISOString(), nombre: x.nombre || "" }); ov.remove(); S.guiaAb = false; h.avisa("Guía confirmada"); }
        catch (e) { h.fallo(e); ok.disabled = false; }
      });
      ok.disabled = true; pie.appendChild(prog); pie.appendChild(lab); pie.appendChild(ok); c.appendChild(pie);
      var fin = false;
      function mira() {
        if (!fin && ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 48) { fin = true; ck.disabled = false; prog.textContent = "Llegaste al final. Marca la casilla para continuar."; }
        else if (!fin) prog.textContent = "Lee hasta el final de la guía (" + Math.min(99, Math.round(100 * (ov.scrollTop + ov.clientHeight) / ov.scrollHeight)) + " %).";
      }
      ov.addEventListener("scroll", mira); setTimeout(mira, 300);
      ck.onchange = function () { ok.disabled = !(fin && ck.checked); };
    }
    document.body.appendChild(ov); ov.scrollTop = 0; S.guiaAb = true;
  }

  /* ---- persistencia de la faena ---- */
  function guarda(x, f) {
    f.actualizadoTs = new Date().toISOString();
    var d = clon(f); delete d.id;
    return x.db.doc("practica/" + x.uid + "/m2/" + f.id).set(d).catch(function (e) { x.h.fallo(e); });
  }
  var difiere;
  function guardaPronto(x, f) { clearTimeout(difiere); difiere = setTimeout(function () { guarda(x, f); }, 700); }

  /* ---- vista principal ---- */
  function vista(c, x) {
    var h = x.h, D = x.D; estilos();
    var lec = D.m2lec, leida = lec && lec.version === window.M2_GUIA_VERSION;
    if (!leida) {
      var k0 = h.card("Manejo del M2"); k0.appendChild(h.el("p", "pr-n", "Antes de entrar, lee la guía del metro cuadrado y confirma que la leíste."));
      k0.appendChild(h.btn("pr-p", "Abrir la guía", function () { guia(x, true); })); c.appendChild(k0);
      if (!S.guiaAb && D.m2lecListo) setTimeout(function () { guia(x, true); }, 0);
      return;
    }
    var abierta = (D.m2 || []).filter(function (f) { return f.estado === "en_curso"; })[0];
    if (abierta) { if (!S.f || S.f.id !== abierta.id) S.f = clon(abierta); return faena(c, x); }
    S.f = null;
    var kg = h.card("Guía del M2"); kg.appendChild(h.fila("Confirmada", h.dia(String(lec.ts || "").slice(0, 10))));
    kg.appendChild(h.btn("pr-b", "Volver a leer la guía", function () { guia(x, false); })); c.appendChild(kg);
    var km = h.card("Mapa de cuarteles");
    km.appendChild(h.el("p", "pr-n", "Toca un cuartel en el plano o en la lista. El 6A está cerrado y el 6B es de olivos."));
    km.appendChild(plano(D, function (n) { confirmar(x, n); }));
    km.appendChild(h.el("p", "m2-leg", "Amarillo: pendiente · Azul: en curso · Naranja: a medias · Verde: terminado")); c.appendChild(km);
    var kl = h.card("Un cuartel a la vez"); kl.appendChild(h.el("p", "pr-n", "El riego de los demás cuarteles no se corta. Orden sugerido: de menor a mayor."));
    ORDEN.forEach(function (n, i) {
      var e = estado(D, n), b = h.btn("pr-b m2-cu", "", function () { confirmar(x, n); });
      var a = h.el("span", "n", "C" + n), m = h.el("span"); m.appendChild(h.el("b", null, "Cuartel " + n)); m.appendChild(h.el("small", null, ARB[n] + " árboles · " + HIL[n] + " hileras · orden " + (i + 1)));
      b.appendChild(a); b.appendChild(m); b.appendChild(h.el("span", "pr-tag " + (e === "ok" ? "ok" : ""), NOM[e])); kl.appendChild(b);
    });
    c.appendChild(kl);
    var rec = (D.m2 || []).slice(0, 5);
    if (rec.length) { var kr = h.card("Mis últimas faenas"); rec.forEach(function (f) { kr.appendChild(h.fila(h.dia(f.fecha) + " · Cuartel " + f.cuartel, NOM[f.estado === "terminada" ? "ok" : f.estado === "medias" ? "medias" : "curso"] + " · " + hm(Math.round(ms(f) / 60000)))); }); c.appendChild(kr); }
  }

  function confirmar(x, n) {
    var h = x.h, D = x.D, hoy = h.hoy(), id = hoy + "_C" + n, ex = (D.m2 || []).filter(function (f) { return f.id === id; })[0];
    if (estado(D, n) === "ok") { h.avisa("El Cuartel " + n + " ya está terminado."); return; }
    if (ex && ex.estado === "terminada") { h.avisa("Hoy ya cerraste este cuartel."); return; }
    var otra = (D.m2 || []).filter(function (f) { return f.estado === "en_curso"; })[0];
    if (otra) { h.avisa("Ya tienes una faena en curso en el Cuartel " + otra.cuartel + "."); return; }
    var s = h.hojaNueva("¿Comenzar el Cuartel " + n + "?");
    s.c.appendChild(h.el("p", "pr-n", "Al tocar «Iniciar faena» arranca el reloj y se le avisa a Yoli y a Diego que comenzaste."));
    s.c.appendChild(h.el("p", "pr-w", "Mientras el dial esté cerrado, este cuartel no riega. Ese riego se recupera después con un riego extra."));
    s.c.appendChild(h.btn("pr-p", ex ? "Retomar faena en el Cuartel " + n : "Iniciar faena en el Cuartel " + n, async function () {
      var cu = cuartelDe(x, n), ahora = new Date().toISOString(), f;
      if (ex) { f = clon(ex); f.estado = "en_curso"; f.tramos.push({ ini: ahora, fin: null }); f.finTs = null; }
      else f = { id: id, fecha: hoy, cuartel: n, cuartelId: cu ? cu.id : "", cuartelNombre: cu ? cu.nombre : "Cuartel " + n, estado: "en_curso", tramos: [{ ini: ahora, fin: null }], iniTs: ahora, finTs: null,
        pasos: {}, hilera: 1, cnt: { hoyos: 0, tutores: 0, fallas: 0 }, caracoles: [], chupones: [], obs: "", fotos: [], dialCerrado: null, dialAuto: null, avisoA: "", riegoPerdidoMin: 0, por: x.nombre || "", ts: ahora };
      S.f = f; s.cerrar(); await guarda(x, f); x.pinta();
    }));
  }

  /* ---- faena en curso ---- */
  function faena(c, x) {
    var h = x.h, f = S.f, n = f.cuartel, ult = f.tramos[f.tramos.length - 1], pausada = !!ult.fin;
    function sube() { guarda(x, f).then(x.pinta); }
    var rel = h.el("section", "m2-clock"), iz = h.el("div"); iz.appendChild(h.el("small", null, "Tiempo de faena · Cuartel " + n + " · inicio " + fh(h, f.iniTs)));
    var ck = h.el("b", null, hms(ms(f))); ck.id = "m2Clk"; iz.appendChild(ck); rel.appendChild(iz);
    rel.appendChild(h.btn("pr-b", pausada ? "Continuar" : "Pausar", function () {
      var t = new Date().toISOString(); if (pausada) f.tramos.push({ ini: t, fin: null }); else ult.fin = t; sube();
    })); c.appendChild(rel);
    if (pausada) c.appendChild(h.el("p", "pr-n", "Faena en pausa. El reloj no cuenta hasta que toques «Continuar»."));
    /* válvula */
    var kv = h.card("Válvula del cuartel");
    function sello(rot, iso, accion, dis, fn) {
      var r = h.el("div", "m2-st"); r.appendChild(h.el("span", null, rot));
      if (iso) r.appendChild(h.el("b", null, fh(h, iso)));
      else { var b = h.btn("pr-b", accion, function () { b.disabled = true; fn(); }); b.disabled = !!dis; r.appendChild(b); }
      return r;
    }
    kv.appendChild(sello("Dial en «cerrado»", f.dialCerrado, "Lo cerré ahora", false, function () { f.dialCerrado = new Date().toISOString(); f.pasos.dial = true; f.riegoPerdidoMin = RIEGO_MIN; sube(); }));
    kv.appendChild(sello("Dial en «automático»", f.dialAuto, "Lo dejé en automático", !f.dialCerrado, function () { f.dialAuto = new Date().toISOString(); f.pasos.auto = true; sube(); }));
    kv.appendChild(h.el("p", "pr-n", f.dialCerrado && !f.dialAuto ? "El cuartel está sin riego desde las " + fh(h, f.dialCerrado) + ". Riego perdido de esta faena: 1 h 30 min." : "La hora queda como respaldo. El riego perdido de la faena es el riego programado: 1 h 30 min."));
    c.appendChild(kv);
    /* pasos */
    var kp = h.card("Pasos del cuartel");
    PASOS.forEach(function (p) {
      var l = h.el("label", "pr-ck"), i = h.el("input"); i.type = "checkbox"; i.checked = !!f.pasos[p[0]]; if (p[0] === "dial" || p[0] === "auto") i.disabled = true;
      i.onchange = function () { f.pasos[p[0]] = i.checked; guarda(x, f); };
      var t = h.el("span", null, p[1]); if (p[2]) t.style.fontWeight = "700"; l.appendChild(i); l.appendChild(t); kp.appendChild(l);
    });
    c.appendChild(kp);
    /* avance */
    var ka = h.card("Avance");
    var hs = h.campo(ka, "Hilera en que trabajas", "sel", String(f.hilera || 1), Array.from({ length: HIL[n] }, function (_, i) { return [String(i + 1), "Hilera " + (i + 1) + " de " + HIL[n]]; }));
    hs.onchange = function () { f.hilera = Number(hs.value); guarda(x, f); };
    [["hoyos", "Hoyos tapados"], ["tutores", "Tutores fijados"], ["fallas", "Líneas o goteros con falla"]].forEach(function (k) {
      var r = h.el("div", "m2-cnt"); r.appendChild(h.el("span", null, k[1])); var q = h.el("span", "c"), o = h.el("output", null, String(f.cnt[k[0]] || 0));
      var mn = h.btn(null, "−", function () { f.cnt[k[0]] = Math.max(0, (f.cnt[k[0]] || 0) - 1); o.textContent = f.cnt[k[0]]; guardaPronto(x, f); }), mas = h.btn(null, "+", function () { f.cnt[k[0]] = (f.cnt[k[0]] || 0) + 1; o.textContent = f.cnt[k[0]]; guardaPronto(x, f); });
      mn.setAttribute("aria-label", "Quitar uno: " + k[1]); mas.setAttribute("aria-label", "Sumar uno: " + k[1]); q.appendChild(mn); q.appendChild(o); q.appendChild(mas); r.appendChild(q); ka.appendChild(r);
    });
    c.appendChild(ka);
    /* caracoles */
    var kc = h.card("Caracoles"); kc.appendChild(h.el("p", "pr-n", "Cuando encuentres una concentración: fotos de los caracoles y de la planta completa, más hoja y estructura. Se controlan pisándolos con el zapato."));
    var cH = h.campo(kc, "Hilera", "text", String(f.hilera || "")), cA = h.campo(kc, "Árbol", "text", ""), cT = h.campo(kc, "Qué viste", "sel", "Solo adultos", [["Solo adultos", "Solo adultos"], ["Nido de todos los tamaños", "Nido: caracoles de todos los tamaños"]]), cD = h.campo(kc, "Descripción de la planta", "area", "");
    var pend = [], gal = h.el("div", "m2-ph"), inp = h.el("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true; inp.hidden = true;
    kc.appendChild(inp); kc.appendChild(h.btn("pr-b", "+ Fotos de caracoles y de la planta", function () { inp.click(); })); kc.appendChild(gal);
    inp.onchange = async function () {
      var l = Array.prototype.slice.call(inp.files, 0, MAXF); inp.value = "";
      for (var i = 0; i < l.length; i++) { try { var d = await h.comprimir(l[i]), r = x.db.collection("practica/" + x.uid + "/fotos").doc(); await r.set({ data: d, ts: new Date().toISOString() }); pend.push(r.id); var im = h.el("img"); im.src = d; im.alt = "Foto de caracoles"; gal.appendChild(im); } catch (e) { h.avisa("No se pudo guardar una foto."); } }
    };
    kc.appendChild(h.btn("pr-b", "Agregar registro de caracoles", function () {
      f.caracoles.push({ h: cH.value.trim(), a: cA.value.trim(), t: cT.value, d: cD.value.trim().slice(0, 1500), fotos: pend.slice() });
      pend.forEach(function (id) { f.fotos.push({ id: id, momento: "Durante", pie: "Caracoles, hilera " + cH.value.trim() }); }); sube();
    }));
    f.caracoles.forEach(function (e) { kc.appendChild(h.el("div", "m2-en", "Hilera " + e.h + " · árbol " + (e.a || "—") + " · " + e.t + ". " + (e.d || "Sin descripción") + " (" + (e.fotos || []).length + " foto(s))")); });
    c.appendChild(kc);
    /* chupones */
    var ku = h.card("Chupones"); ku.appendChild(h.el("p", "pr-n", "No los cortes por tu cuenta. Avísale a Yoli o a Diego y anota qué te indicaron."));
    var uH = h.campo(ku, "Hilera", "text", String(f.hilera || "")), uA = h.campo(ku, "Árbol", "text", ""), uD = h.campo(ku, "Decisión", "sel", "Esperando indicación", [["Esperando indicación", "Esperando indicación"], ["Me indicaron que los corte yo", "Me indicaron que los corte yo"], ["Los repasan ellos más tarde", "Los repasan ellos más tarde"]]);
    ku.appendChild(h.btn("pr-b", "Agregar aviso de chupones", function () { f.chupones.push({ h: uH.value.trim(), a: uA.value.trim(), d: uD.value }); sube(); }));
    f.chupones.forEach(function (e) { ku.appendChild(h.el("div", "m2-en", "Hilera " + e.h + " · árbol " + (e.a || "—") + " · " + e.d)); });
    c.appendChild(ku);
    /* observaciones y fotos */
    var ko = h.card("Observaciones y fotos"), ob = h.campo(ko, "Observaciones del cuartel", "area", f.obs || "");
    ob.placeholder = "Fugas, árboles faltantes, daños, cualquier cosa fuera de lo normal…";
    ob.oninput = function () { f.obs = ob.value; guardaPronto(x, f); }; ob.onchange = function () { f.obs = ob.value; guarda(x, f); };
    var gi = h.el("input"); gi.type = "file"; gi.accept = "image/*"; gi.multiple = true; gi.hidden = true; ko.appendChild(gi);
    var g2 = h.el("div", "m2-ph");
    function fotosGen() { g2.replaceChildren(); f.fotos.filter(function (q) { return !/^Caracoles/.test(q.pie || ""); }).forEach(function (q) { var im = h.el("img"); im.alt = "Foto de la faena"; h.foto(x.db, x.uid, q.id).then(function (d) { if (d) im.src = d; }); g2.appendChild(im); }); }
    fotosGen();
    ko.appendChild(h.btn("pr-b", "+ Agregar fotos (antes, después, fallas)", function () { if (f.fotos.length >= MAXF * 3) { h.avisa("Llegaste al máximo de fotos."); return; } gi.click(); })); ko.appendChild(g2);
    gi.onchange = async function () {
      var l = Array.prototype.slice.call(gi.files, 0, MAXF); gi.value = "";
      for (var i = 0; i < l.length; i++) { try { var d = await h.comprimir(l[i]), r = x.db.collection("practica/" + x.uid + "/fotos").doc(); await r.set({ data: d, ts: new Date().toISOString() }); f.fotos.push({ id: r.id, momento: "Durante", pie: "" }); } catch (e) { h.avisa("No se pudo guardar una foto."); } }
      await guarda(x, f); fotosGen();
    };
    c.appendChild(ko);
    c.appendChild(h.el("p", "m2-gb", "Consideraciones: líneas siempre a unos 30 cm del tronco, a cada lado. Sin productos químicos. Caracoles solo pisándolos con el zapato. No cortes ramas ni brotes sin que Yoli o Diego te lo indiquen. Nunca te vayas con el dial cerrado ni con líneas a 1 m."));
    /* cierre */
    var kz = h.card("Cerrar"), lineas = !!f.pasos.lineas && !!f.dialAuto, completo = lineas && !!f.pasos.hileras;
    kz.appendChild(h.el("p", "pr-n", "Para cerrar deben estar marcados el paso de las líneas a 30 cm y el dial en automático."));
    var b1 = h.btn("pr-p", "Terminé el cuartel", function () { cerrar(x, f, false); }), b2 = h.btn("pr-b", "Termina la jornada: cuartel a medias", function () { cerrar(x, f, true); });
    b1.disabled = !completo; b2.disabled = !lineas; kz.appendChild(b1); kz.appendChild(b2); c.appendChild(kz);
    clearInterval(S.tick); S.tick = setInterval(function () { var e = document.getElementById("m2Clk"); if (!e) { clearInterval(S.tick); return; } e.textContent = hms(ms(f)); }, 1000);
  }

  function cerrar(x, f, medias) {
    var h = x.h, s = h.hojaNueva(medias ? "Cerrar la jornada con el cuartel a medias" : "Cerrar el Cuartel " + f.cuartel);
    var min = Math.round(ms(f) / 60000);
    s.c.appendChild(h.fila("Tiempo de faena", hm(min))); s.c.appendChild(h.fila("Riego perdido", hm(f.dialCerrado ? RIEGO_MIN : 0)));
    s.c.appendChild(h.el("p", "pr-w", "Falta un paso: avísale a Yoli o a Diego que " + (medias ? "dejas el cuartel a medias" : "terminaste el cuartel") + ". Después marca a quién le avisaste."));
    var av = h.campo(s.c, "¿A quién le avisaste?", "sel", "", [["", "Elige…"], ["Yoli", "Yoli"], ["Diego", "Diego"], ["Yoli y Diego", "Yoli y Diego"]]);
    var ok = h.btn("pr-p", "Guardar y enviar informe", async function () {
      if (!av.value) { h.avisa("Elige a quién le avisaste."); return; }
      ok.disabled = true; var t = new Date().toISOString(), u = f.tramos[f.tramos.length - 1]; if (!u.fin) u.fin = t;
      f.estado = medias ? "medias" : "terminada"; f.finTs = t; f.avisoA = av.value; f.riegoPerdidoMin = f.dialCerrado ? RIEGO_MIN : 0;
      await guarda(x, f); S.f = null; clearInterval(S.tick); s.cerrar(); h.avisa("Informe enviado"); x.pinta();
    });
    s.c.appendChild(ok);
  }

  /* ---- tutoría (encargada y dueño): resumen y detalle ---- */
  function resumen(D) {
    var l = D.m2 || [], r = 0, c = null; l.forEach(function (f) { r += Number(f.riegoPerdidoMin) || 0; if (f.estado === "en_curso") c = f; });
    return { n: l.length, riego: r, curso: c, lec: D.m2lec };
  }
  function panel(c, g, D, h, db) {
    estilos();
    var r = resumen(D), k = h.card("Manejo del M2");
    k.appendChild(h.fila("Guía del M2", r.lec && r.lec.version === window.M2_GUIA_VERSION ? "leída el " + h.dia(String(r.lec.ts || "").slice(0, 10)) : "sin confirmar"));
    k.appendChild(h.fila("Faenas · riego perdido", r.n + " · " + hm(r.riego)));
    k.appendChild(h.el("p", "pr-n", "El riego perdido es 1 h 30 min por faena con el dial cerrado. Esa suma sirve para programar el riego extra."));
    var lk = h.el("a", "pr-b", "Ver cómo lo ve Chris (demo)"); lk.href = "?demo=practicante&m2"; lk.target = "_blank"; lk.rel = "noopener"; lk.style.cssText = "display:block;text-align:center;text-decoration:none;margin:8px 0";
    k.appendChild(lk); k.appendChild(h.el("p", "pr-n", "Abre en el navegador la guía y el menú M2 con datos de ejemplo (SIMULADO); no toca los datos reales de Chris."));
    if (r.curso) k.appendChild(h.el("p", "pr-w", "En curso: Cuartel " + r.curso.cuartel + " desde las " + fh(h, r.curso.iniTs) + (r.curso.dialCerrado && !r.curso.dialAuto ? ", dial cerrado desde las " + fh(h, r.curso.dialCerrado) : "")));
    (D.m2 || []).forEach(function (f) {
      var e = h.el("div", "pr-it"); e.appendChild(h.el("b", null, "Cuartel " + f.cuartel + " · " + h.dia(f.fecha) + " · " + (f.estado === "terminada" ? "terminado" : f.estado === "medias" ? "a medias" : "en curso")));
      e.appendChild(h.el("span", "pr-n", fh(h, f.iniTs) + "–" + fh(h, f.finTs) + " · faena " + hm(Math.round(ms(f) / 60000)) + " · riego perdido " + hm(Number(f.riegoPerdidoMin) || 0)));
      e.appendChild(h.el("span", "pr-n", "Dial cerrado " + fh(h, f.dialCerrado) + ", automático " + fh(h, f.dialAuto) + " · avisó a: " + (f.avisoA || "—")));
      e.appendChild(h.el("span", "pr-n", "Hoyos " + ((f.cnt || {}).hoyos || 0) + " · tutores " + ((f.cnt || {}).tutores || 0) + " · fallas " + ((f.cnt || {}).fallas || 0) + " · hilera " + (f.hilera || "—")));
      if (f.obs) e.appendChild(h.el("p", null, "Observaciones: " + f.obs));
      (f.caracoles || []).forEach(function (q) { e.appendChild(h.el("p", "pr-n", "Caracoles · hilera " + q.h + ", árbol " + (q.a || "—") + ": " + q.t + ". " + (q.d || ""))); });
      (f.chupones || []).forEach(function (q) { e.appendChild(h.el("p", "pr-n", "Chupones · hilera " + q.h + ", árbol " + (q.a || "—") + ": " + q.d)); });
      h.verFotos(e, db, g.id, (f.fotos || []).map(function (q) { return { id: q.id, momento: q.momento || "Durante", pie: q.pie || "" }; }));
      k.appendChild(e);
    });
    c.appendChild(k);
  }
  window.M2 = { vista: vista, panel: panel, resumen: resumen, hm: hm };
})();
