/* Práctica profesional: vista propia del practicante y tutoría (encargada y dueño).
   Sin nombres ni datos personales en el código: todo vive en Firestore (colección «practica»). */
(function () {
  var TZ = "America/Santiago", META = 360;
  /* Plan de práctica oficial del liceo (Especialidad Agropecuaria, mención Agricultura): 13 tareas y 9 competencias. */
  var PLAN = ["Preparar el suelo", "Regar y drenar", "Reproducción vegetal", "Alimentación y pesaje animal", "Manejo de residuos", "Registro predial", "Sanidad vegetal", "Agricultura de precisión", "Manejo de cultivos", "Podas y conducción", "Post-cosecha", "Acopio y clasificación", "Mantenimiento agrícola básico"];
  var PLAN_D = ["Preparar el suelo para establecer distintos tipos de cultivos y praderas, utilizando técnicas, maquinaria, instrumental analítico, implementos e insumos apropiados, considerando sistemas de producción, condiciones del terreno y ecosistema, y resguardo y protección del recurso suelo.", "Regar y drenar de acuerdo a los distintos sistemas de producción vegetal, utilizando técnicas de tipo gravitacional y equipos para el riego tecnificado, considerando los requerimientos de los cultivos, las condiciones climáticas y del terreno, el resguardo del recurso hídrico y la legislación correspondiente.", "Aplicar técnicas de reproducción vegetal, de acuerdo a las características de las especies y los planes de producción.", "Aplicar técnicas de alimentación y pesaje en planteles pecuarios con fines productivos, según la especie, el sistema y el destino de la producción.", "Manejar y disponer los residuos del proceso productivo, considerando el cuidado del ambiente, de acuerdo a la legislación vigente.", "Registrar el manejo productivo y la producción del sistema en forma manual y digital, para el control de gestión de la producción agropecuaria, utilizando formatos establecidos en el sector.", "Aplicar técnicas de sanidad vegetal y control de plagas, enfermedades y malezas a través de métodos preventivos y curativos, tanto químicos como orgánicos y biológicos, de acuerdo a las necesidades de los distintos cultivos, modalidades y destinos de la producción, cautelando la legislación sanitaria, ambiental y laboral vigente.", "Utilizar sistemas de información remota e instrumental analítico para obtener y transmitir información necesaria para la agricultura de precisión, aplicable a los manejos productivos del predio.", "Aplicar técnicas de cultivo de especies vegetales (hortícolas, frutales, cereales, cultivos industriales), al aire libre y en ambientes forzados, utilizando maquinaria, herramientas e instrumental, de acuerdo a las características fisiológicas de los cultivos, propósitos productivos, sistema de producción, características del terreno y del ecosistema, según la legislación vigente.", "Podar, ralear y conducir frutales para optimizar la producción, utilizando equipos y herramientas, de acuerdo a las características de las especies, propósitos productivos, sistemas de producción, características del terreno y clima.", "Ejecutar prácticas de post cosecha, dirigidas al fruto y al predio, a fin de resguardar la calidad del producto y sustentabilidad del predio.", "Ejecutar labores de acopio, clasificación y guarda de productos agrícolas diversos, de acuerdo a sus características fisiológicas y a sus destinos en el corto, mediano y largo plazo.", "Ejecutar acciones de mantenimiento preventivo y correctivo básico de la maquinaria, equipos e implementos agrícolas."];
  var COMP = ["Comunicación", "Comprensión lectora técnica", "Prolijidad y resolución", "Trabajo en equipo", "Formación permanente", "Respeto y diversidad", "Uso de TICs", "Uso eficiente de recursos", "Prevención de riesgos prediales"];
  var COMP_D = ["Comunicarse oralmente y por escrito con claridad, utilizando registros de habla y de escritura pertinentes a la situación laboral y a la relación con los interlocutores.", "Leer y utilizar distintos tipos de textos relacionados con el trabajo, tales como especificaciones técnicas y normativas diversas.", "Realizar las tareas de manera prolija, cumpliendo plazos establecidos y estándares de calidad, y buscando alternativas y soluciones cuando se presentan problemas pertinentes a las funciones desempeñadas.", "Trabajar eficazmente en equipo, coordinando acciones con otros in situ o a distancia, solicitando y prestando cooperación para el buen cumplimiento de sus tareas habituales o emergentes.", "Participar en diversas situaciones de aprendizaje, formales e informales, y calificarse para desarrollar mejor su trabajo actual o bien para asumir nuevas tareas o puestos de trabajo, en una perspectiva de formación permanente.", "Tratar con respeto a subordinados, superiores, colegas, clientes, personas con discapacidades, sin hacer distinciones de género, de clase social, de etnias u otras.", "Manejar tecnologías de la información y comunicación para obtener y procesar información pertinente al trabajo, así como para comunicar resultados, instrucciones e ideas.", "Utilizar eficientemente los insumos para los procesos productivos y disponer cuidadosamente los desechos, en una perspectiva de eficiencia energética y cuidado ambiental.", "Prevenir situaciones de riesgo y enfermedades ocupacionales, evaluando las condiciones del entorno del trabajo y utilizando los elementos de protección personal según la normativa correspondiente."];
  /* Tareas del plan que este campo no practica. El cuadro de equivalencia admite hasta 2 «justificables de no aplicación en el predio». */
  var NO_APLICA = { 4: "En este campo no hay planteles pecuarios. Se informa como no aplicable al predio." };
  var MOM = ["Antes", "Durante", "Después"], MAXF = 6;
  var ESTF = { borrador: "Borrador", enviada: "Enviada", cambios: "Con observaciones", aprobada: "Aprobada" };

  /* ---------- utilidades ---------- */
  var fF = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  var fH = new Intl.DateTimeFormat("es-CL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  var fD = new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
  function hoy() { return fF.format(new Date()); }
  function hora(iso) { return iso ? fH.format(new Date(iso)) : "—"; }
  function dia(f) { return f ? fD.format(new Date(f + "T12:00:00Z")) : "sin fecha"; }
  function masDias(f, n) { var d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function lunes(f) { return masDias(f, -((new Date(f + "T12:00:00Z").getUTCDay() + 6) % 7)); }
  function isoLocal(f, hm) {
    var base = Date.parse(f + "T" + hm + ":00Z"), t = base;
    for (var i = 0; i < 2; i++) { var s = new Date(t), loc = Date.parse(fF.format(s) + "T" + fH.format(s) + ":00Z"); t += base - loc; }
    return new Date(t).toISOString();
  }
  function minDia(d) {
    var m = 0, ahora = d.fecha === hoy() ? Date.now() : null;
    (d.tramos || []).forEach(function (t) { var a = Date.parse(t.entrada), b = t.salida ? Date.parse(t.salida) : ahora; if (b && b > a) m += (b - a) / 60000; });
    return Math.floor(m);
  }
  function abierto(d) { return !!d && (d.tramos || []).some(function (t) { return !t.salida; }); }
  function dur(m) { return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min"; }
  function num(x, d) { return x.toLocaleString("es-CL", { maximumFractionDigits: d == null ? 1 : d }); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function btn(cls, txt, fn) { var b = el("button", cls, txt); b.type = "button"; b.onclick = fn; return b; }
  function avisa(t) { var n = document.getElementById("prToast"); if (!n) { n = el("div"); n.id = "prToast"; n.setAttribute("role", "status"); document.body.appendChild(n); } n.textContent = t; n.hidden = false; clearTimeout(n._t); n._t = setTimeout(function () { n.hidden = true; }, 3800); }
  function fallo(e) { avisa(e && e.code === "invalid_argument" ? "No tienes permiso para eso. Avisa a tu tutora." : "No se pudo guardar. Revisa la señal e intenta de nuevo."); }
  function lista(s) { return s.docs.map(function (d) { return Object.assign({}, d.data(), { id: d.id }); }); }
  function card(titulo) { var c = el("section", "card pr-c"); if (titulo) c.appendChild(el("h2", null, titulo)); return c; }
  function fila(k, v) { var r = el("div", "pr-f"); r.appendChild(el("span", null, k)); r.appendChild(el("b", null, v)); return r; }

  function estilos() {
    if (document.getElementById("prCss")) return;
    var s = el("style"); s.id = "prCss";
    s.textContent = "body.pr-on>*:not(#pr):not(.pr-ov):not(.pr-tour):not(#prToast):not(#demoBar):not(#demoSw){display:none !important}" +
      "#pr{max-width:540px;margin:0 auto;display:grid;gap:14px;padding:max(14px,env(safe-area-inset-top)) 0 24px}" +
      ".pr-c{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}.pr-c h2{font-size:21px}.pr-c h3{font-size:17px}" +
      ".pr-hero{background:var(--hero);color:var(--on-hero);border-radius:20px;padding:18px;display:grid;gap:10px}.pr-hero h1{font-size:28px}.pr-big{font-size:38px;font-weight:700;font-family:var(--font-display);font-variant-numeric:tabular-nums}" +
      "#pr button,.pr-ov button{font:inherit;cursor:pointer}.pr-b{min-height:48px;padding:8px 14px;border-radius:14px;border:1.5px solid var(--line);background:var(--surface);color:var(--fg)}" +
      ".pr-p{min-height:60px;border:0;border-radius:16px;background:var(--lemon);color:#2A2100;font-weight:700;font-size:19px !important;width:100%;padding:8px 14px}" +
      ".pr-b:disabled,.pr-p:disabled{opacity:.5}.pr-hero .pr-b{background:transparent;color:var(--on-hero);border-color:currentColor}" +
      ".pr-f{display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--line);padding-top:8px}.pr-f b{text-align:right}" +
      ".pr-it{display:grid;gap:6px;border-top:1px solid var(--line);padding-top:10px}.pr-n{font-size:15px;color:var(--muted)}.pr-w{background:var(--alert-bg);color:var(--alert);border-radius:12px;padding:10px 12px;font-weight:700}" +
      ".pr-tag{display:inline-block;font-size:13px;font-weight:700;border-radius:99px;padding:2px 10px;background:var(--idle-bg);color:var(--idle-fg);justify-self:start}.pr-tag.ok{background:var(--ok-bg);color:var(--ok-fg)}.pr-tag.al{background:var(--alert-bg);color:var(--alert)}" +
      ".pr-row{display:flex;gap:8px;flex-wrap:wrap}.pr-row>button{flex:1 1 130px}" +
      ".pr-bar{height:14px;border-radius:9px;background:var(--surface-2);overflow:hidden;position:relative}.pr-bar i{position:absolute;inset:0 auto 0 0;background:var(--lemon);opacity:.45}.pr-bar i+i{background:var(--accent);opacity:1}" +
      "#prNav{position:fixed;left:0;right:0;bottom:0;z-index:15;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));background:var(--surface);border-top:1px solid var(--line);padding:6px 6px calc(6px + env(safe-area-inset-bottom))}" +
      "#prNav button{min-height:56px;min-width:0;padding:6px 1px;border:0;border-radius:12px;background:transparent;color:var(--muted);font-size:14px !important}#prNav button[aria-current=page]{background:var(--ok-bg);color:var(--ok-fg);font-weight:700}" +
      ".pr-seg button[aria-pressed=true]{background:var(--accent);color:var(--on-accent);font-weight:700}" +
      ".pr-ov{position:fixed;inset:0;z-index:60;background:var(--bg);color:var(--fg);overflow:auto;padding:max(14px,env(safe-area-inset-top)) 16px 40px}.pr-ov>div{max-width:540px;margin:0 auto;display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}" +
      ".pr-l{display:grid;gap:4px;font-weight:700;font-size:15px}.pr-l input,.pr-l textarea,.pr-l select{font:inherit;font-weight:400;font-size:17px;min-height:48px;width:100%;padding:8px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--fg)}" +
      ".pr-ck{display:flex;gap:10px;align-items:center;min-height:44px}.pr-ck input{width:22px;height:22px;flex:none}.pr-ov details{border:1px solid var(--line);border-radius:12px;padding:8px 12px}.pr-ov summary{min-height:32px;font-weight:700;cursor:pointer}" +
      ".pr-fotos{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.pr-fotos figure{margin:0;display:grid;gap:4px}.pr-fotos img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:var(--surface-2)}.pr-fotos select,.pr-fotos input{font:inherit;font-size:15px;min-height:40px;width:100%;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg);padding:4px 8px}" +
      "#prToast{position:fixed;left:16px;right:16px;bottom:96px;z-index:90;max-width:508px;margin:0 auto;background:var(--fg);color:var(--bg);border-radius:14px;padding:12px 16px}#prToast[hidden]{display:none}";
    s.textContent += ".pr-tour{position:fixed;inset:0;z-index:70;pointer-events:none}.pr-tour .hl{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(10,20,12,.66);outline:3px solid var(--lemon);transition:all .25s}" +
      ".pr-tour .bx{position:fixed;left:12px;right:12px;max-width:516px;margin:0 auto;background:var(--surface);color:var(--fg);border-radius:18px;padding:16px;display:grid;gap:10px;pointer-events:auto;box-shadow:0 10px 30px rgba(0,0,0,.4)}.pr-tour .bx h3{font-size:20px}.pr-tour .bx p{font-size:17px;line-height:1.45}" +
      ".pr-pts{display:flex;gap:5px;flex-wrap:wrap}.pr-pts i{width:9px;height:9px;border-radius:50%;background:var(--line)}.pr-pts i.on{background:var(--accent)}" +
      ".pr-ej{display:block;font-size:14px;line-height:1.35;color:var(--muted);font-weight:400;margin-top:4px}.pr-chk{background:var(--surface-2);border-radius:12px;padding:10px 12px;line-height:1.7}.pr-ens{background:var(--ok-bg);color:var(--ok-fg);border-radius:12px;padding:10px 12px;font-weight:700}" +
      ".pr-ac{display:grid;gap:6px;border-top:1px solid var(--line);padding-top:8px}.pr-ac summary{font-weight:700;font-size:18px;min-height:44px;display:flex;align-items:center;cursor:pointer}.pr-ac ul,.pr-ac ol{margin:0;padding-left:22px;display:grid;gap:6px}.pr-ac p{margin:0}";
    document.head.appendChild(s);
  }

  /* ---------- formularios ---------- */
  function hojaNueva(titulo) {
    var ov = el("div", "pr-ov"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", titulo);
    var c = el("div"); ov.appendChild(c); c.appendChild(btn("pr-b", "← Volver", function () { ov.remove(); }));
    c.appendChild(el("h2", null, titulo)); document.body.appendChild(ov);
    return { ov: ov, c: c, cerrar: function () { ov.remove(); } };
  }
  function campo(c, rotulo, tipo, val, opciones) {
    var l = el("label", "pr-l", rotulo), i;
    if (tipo === "area") { i = el("textarea"); i.rows = 3; i.maxLength = 1500; }
    else if (tipo === "sel") { i = el("select"); opciones.forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; i.appendChild(op); }); }
    else { i = el("input"); i.type = tipo; if (tipo === "text") i.maxLength = 120; }
    i.value = val == null ? "" : val; l.appendChild(i); c.appendChild(l); return i;
  }
  function ayuda(i, t) { var l = i.parentNode; if (l) l.appendChild(el("small", "pr-ej", t)); }
  function casillas(c, titulo, nombres, sel) {
    var d = el("details"); d.appendChild(el("summary", null, titulo)); var cks = [];
    nombres.forEach(function (n, k) { if (nombres === PLAN && NO_APLICA[k + 1]) return; var l = el("label", "pr-ck"), i = el("input"); i.type = "checkbox"; i.checked = (sel || []).indexOf(k + 1) >= 0; l.appendChild(i); l.appendChild(el("span", null, (k + 1) + ". " + n)); d.appendChild(l); cks.push(i); });
    c.appendChild(d);
    var idx = nombres.map(function (n, k) { return k + 1; }).filter(function (n) { return !(nombres === PLAN && NO_APLICA[n]); });
    return function () { return cks.map(function (i, k) { return i.checked ? idx[k] : 0; }).filter(Boolean); };
  }
  function comprimir(file) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight)), cv = el("canvas");
        cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        var q = 0.7, d = cv.toDataURL("image/jpeg", q); while (d.length > 220000 && q > 0.35) { q -= 0.1; d = cv.toDataURL("image/jpeg", q); } ok(d);
      };
      im.onerror = function () { URL.revokeObjectURL(url); mal(new Error("img")); }; im.src = url;
    });
  }
  var cacheFoto = {};
  function foto(db, uid, id) { if (!cacheFoto[id]) cacheFoto[id] = db.doc("practica/" + uid + "/fotos/" + id).get().then(function (s) { return s.exists ? s.data().data : ""; }).catch(function () { delete cacheFoto[id]; return ""; }); return cacheFoto[id]; }
  function verFotos(c, db, uid, fotos) {
    if (!fotos || !fotos.length) return;
    var g = el("div", "pr-fotos");
    fotos.forEach(function (f) { var fg = el("figure"), im = el("img"); im.alt = f.momento + (f.pie ? ": " + f.pie : ""); foto(db, uid, f.id).then(function (d) { if (d) im.src = d; }); fg.appendChild(im); fg.appendChild(el("figcaption", "pr-n", f.momento + (f.pie ? " · " + f.pie : ""))); g.appendChild(fg); });
    c.appendChild(g);
  }

  /* ---------- datos de una práctica ---------- */
  /* Utilidades que comparte con el módulo del M2 (m2.js). */
  var H = { el: el, btn: btn, card: card, fila: fila, campo: campo, hojaNueva: hojaNueva, comprimir: comprimir, foto: foto, verFotos: verFotos, avisa: avisa, fallo: fallo, hoy: hoy, hora: hora, dia: dia };
  function escuchar(db, uid, D, cambio) {
    var base = "practica/" + uid, off = [];
    D.dias = []; D.tareas = []; D.fichas = []; D.visados = {}; D.sols = []; D.meta = null; D.m2 = []; D.m2lec = null; D.m2lecListo = false;
    function col(path, fn) { off.push(db.collection(path).onSnapshot(function (s) { fn(lista(s)); cambio(); }, function () {})); }
    col("asistencia/" + uid + "/dias", function (l) { D.dias = l.sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }); });
    col(base + "/tareas", function (l) { D.tareas = l.sort(function (a, b) { return (a.fecha || "9") < (b.fecha || "9") ? -1 : 1; }); });
    col(base + "/fichas", function (l) { D.fichas = l.sort(function (a, b) { return (a.fecha + a.ts) < (b.fecha + b.ts) ? 1 : -1; }); });
    col(base + "/visados", function (l) { D.visados = {}; l.forEach(function (v) { D.visados[v.id] = v; }); });
    col(base + "/solicitudes", function (l) { D.sols = l.sort(function (a, b) { return a.ts < b.ts ? 1 : -1; }); });
    col(base + "/m2", function (l) { D.m2 = l.sort(function (a, b) { return (a.fecha + (a.ts || "")) < (b.fecha + (b.ts || "")) ? 1 : -1; }); });
    off.push(db.doc(base + "/m2lectura/guia").onSnapshot(function (s) { D.m2lec = s.exists ? s.data() : null; D.m2lecListo = true; cambio(); }, function () { D.m2lecListo = true; cambio(); }));
    off.push(db.doc(base + "/ajustes/meta").onSnapshot(function (s) { D.meta = s.exists ? s.data() : null; cambio(); }, function () {}));
    return off;
  }
  function resumen(D) {
    var meta = (D.meta && Number(D.meta.meta)) || META, desde = (D.meta && D.meta.desde) || "", reg = 0, ok = 0, n = 0, sem = 0, ls = lunes(hoy());
    D.dias.forEach(function (d) {
      if (desde && d.fecha < desde) return;
      var m = minDia(d); if (m > 0) { reg += m; n++; } if (d.fecha >= ls) sem += m;
      var v = D.visados[d.fecha]; if (v && v.estado === "visado") ok += v.min || 0;
    });
    var falta = Math.max(0, meta * 60 - reg), prom = n ? reg / n : 0;
    return { meta: meta, desde: desde, reg: reg, ok: ok, dias: n, sem: sem, falta: falta, prom: prom, jornadas: prom >= 60 ? Math.ceil(falta / prom) : null };
  }
  function porAprobar(D) { return D.dias.filter(function (d) { if (d.fecha === hoy() && abierto(d)) return false; var m = minDia(d), v = D.visados[d.fecha]; return (m > 0 || abierto(d)) && (!v || v.min !== m); }); }
  function referencia(meta) { return "Como referencia, " + num(meta, 0) + " h equivalen a " + num(meta / 8) + " jornadas de 8 h, o " + num(meta / 5) + " de 5 h."; }
  function avance(D) {
    var r = resumen(D), c = card("Mi práctica");
    var b = el("div", "pr-bar"); b.setAttribute("role", "img"); b.setAttribute("aria-label", dur(r.reg) + " registradas y " + dur(r.ok) + " aprobadas de " + r.meta + " horas");
    [r.reg, r.ok].forEach(function (m) { var i = el("i"); i.style.width = Math.min(100, m / (r.meta * 60) * 100) + "%"; b.appendChild(i); }); c.appendChild(b);
    c.appendChild(fila("Registradas", dur(r.reg) + " de " + r.meta + " h")); c.appendChild(fila("Aprobadas", dur(r.ok))); c.appendChild(fila("Faltan", dur(r.falta)));
    if (r.jornadas != null && r.falta) c.appendChild(fila("A tu ritmo (" + num(r.prom / 60) + " h por día)", "≈ " + r.jornadas + " jornadas más"));
    c.appendChild(el("p", "pr-n", referencia(r.meta)));
    return c;
  }
  function tagFicha(f) { return el("span", "pr-tag " + (f.estado === "aprobada" ? "ok" : f.estado === "cambios" ? "al" : ""), ESTF[f.estado] || f.estado); }
  function textoDia(d) { return (d.tramos || []).map(function (t) { return hora(t.entrada) + "–" + (t.salida ? hora(t.salida) : "sin salida") + (t.via === "ubicacion" ? " (ubicación: " + (t.ubic || "sin dato") + ")" : t.via === "correccion" ? " (corregido)" : ""); }).join(" · "); }
  function verFicha(c, f) {
    [["Labor", f.titulo], ["Sector", f.sector || "—"], ["Horario", f.hi || f.hf ? (f.hi || "?") + " a " + (f.hf || "?") : "—"]].forEach(function (x) { c.appendChild(fila(x[0], x[1])); });
    [["Qué hice", f.hice], ["Qué aprendí", f.aprendi], ["Herramientas y protección usada", f.epp], ["Duda", f.duda], ["Respuesta de la tutora", f.respuesta], ["Observaciones de la tutora", f.obs]].forEach(function (x) { if (x[1]) { var d = el("div", "pr-it"); d.appendChild(el("b", null, x[0])); var p = el("p", null, x[1]); p.style.whiteSpace = "pre-wrap"; d.appendChild(p); c.appendChild(d); } });
    if (f.plan && f.plan.length) c.appendChild(el("p", "pr-n", "Plan de práctica: " + f.plan.map(function (n) { return n + ". " + PLAN[n - 1]; }).join(" · ")));
    if (f.comp && f.comp.length) c.appendChild(el("p", "pr-n", "Competencias: " + f.comp.map(function (n) { return COMP[n - 1]; }).join(" · ")));
  }
  function coberturaPlan(D) { return PLAN.map(function (n, k) { return D.fichas.filter(function (f) { return f.estado !== "borrador" && (f.plan || []).indexOf(k + 1) >= 0; }).length; }); }

  /* =================== VISTA DEL PRACTICANTE =================== */
  async function iniciar(db, user) {
    estilos(); document.body.classList.add("pr-on");
    var uid = await user.id(), me = await user.me(), email = String(me.email || "").toLowerCase();
    var P = { tab: (/[?&]m2(=|&|$)/.test(location.search) ? "m2" : "inicio"), seg: "tareas", agenda: "dia", cuad: "fichas", planAb: {}, compAb: {}, nombre: null, cuarteles: [], aplic: [], perim: null, filtro: "" }, D = {};
    var raiz = el("main"); raiz.id = "pr"; document.body.appendChild(raiz);
    var nav = el("nav"); nav.id = "prNav"; nav.setAttribute("aria-label", "Secciones"); raiz.appendChild(nav);
    var cuerpo = el("div", "pr-c"); raiz.appendChild(cuerpo);
    var pend;
    function pinta() { clearTimeout(pend); pend = setTimeout(pintaYa, 30); }
    function nombreSector(id) { var c = P.cuarteles.filter(function (x) { return x.id === id; })[0]; return c ? c.nombre : ""; }
    function sectores() { return [["", "Todo el campo o no aplica"]].concat(P.cuarteles.map(function (c) { return [c.id, c.nombre]; })); }
    function diaHoy() { return D.dias.filter(function (d) { return d.fecha === hoy(); })[0]; }

    db.doc("equipo/" + uid).onSnapshot(function (s) {
      P.nombre = s.exists ? s.data().nombre || "" : "";
      if (P.nombre && P.registrado !== P.nombre) { P.registrado = P.nombre; db.doc("practica/" + uid).set({ nombre: P.nombre, email: email, ts: new Date().toISOString() }).catch(function () { P.registrado = ""; }); }
      pinta();
    }, function () { P.nombre = ""; pinta(); });
    escuchar(db, uid, D, pinta);
    db.collection("cuarteles").onSnapshot(function (s) { P.cuarteles = lista(s).sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); }); pinta(); }, function () {});
    db.collection("aplicaciones").orderBy("ts", "desc").limit(200).onSnapshot(function (s) { P.aplic = lista(s); pinta(); }, function () {});
    db.doc("config/perimetro").onSnapshot(function (s) { P.perim = s.exists ? s.data() : null; }, function () {});

    async function marcar(tipo, extra) {
      var f = hoy(), d = diaHoy(), v = D.visados[f];
      if (v && v.estado === "visado") { avisa("El día de hoy ya fue aprobado. Pide una corrección si seguiste trabajando."); return; }
      var tr = (d && d.tramos ? d.tramos : []).map(function (t) { return Object.assign({}, t); }), iso = new Date().toISOString(), ult = tr[tr.length - 1];
      if (tipo === "in") { if (ult && !ult.salida) return; tr.push(Object.assign({ entrada: iso, salida: null, por: P.nombre, uid: uid, regTs: iso }, extra || {})); }
      else { if (!ult || ult.salida) return; ult.salida = iso; ult.salidaPor = P.nombre; ult.salidaUid = uid; }
      try { await db.doc("asistencia/" + uid + "/dias/" + f).set({ fecha: f, tramos: tr, actualizadoPor: P.nombre, actualizadoTs: iso }); avisa((tipo === "in" ? "Llegada" : "Salida") + " registrada a las " + hora(iso)); } catch (e) { fallo(e); }
    }
    function dentro(la, ln) {
      var polys = ((P.perim && P.perim.poligonos) || []).map(function (s) { return String(s).trim().split(/\s+/).map(function (p) { return p.split(",").map(Number); }); }).filter(function (p) { return p.length >= 3; });
      if (!polys.length) return "sin perímetro";
      var margen = Number(P.perim.margen) || 40, kx = 111320 * Math.cos(la * Math.PI / 180), ky = 110574;
      var si = polys.some(function (p) {
        var d = false, cerca = false;
        for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
          var a = p[i], b = p[j];
          if ((a[0] > la) !== (b[0] > la) && ln < (b[1] - a[1]) * (la - a[0]) / (b[0] - a[0]) + a[1]) d = !d;
          var ax = (a[1] - ln) * kx, ay = (a[0] - la) * ky, dx = (b[1] - ln) * kx - ax, dy = (b[0] - la) * ky - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
          if (Math.hypot(ax + t * dx, ay + t * dy) <= margen) cerca = true;
        }
        return d || cerca;
      });
      return si ? "dentro del campo" : "fuera del campo";
    }
    function conUbicacion(b) {
      if (!navigator.geolocation) { avisa("Este teléfono no entrega ubicación. Usa «Llegué»."); return; }
      b.disabled = true; b.textContent = "Buscando ubicación…";
      navigator.geolocation.getCurrentPosition(function (p) { marcar("in", { via: "ubicacion", ubic: dentro(p.coords.latitude, p.coords.longitude), precision: Math.round(p.coords.accuracy) }).then(pinta); },
        function () { avisa("No se pudo obtener la ubicación. Usa «Llegué»."); pinta(); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    }

    /* ---- fichas ---- */
    function editarFicha(f, deTarea, ensayo) {
      var nueva = !f;
      f = f || { fecha: hoy(), titulo: deTarea ? deTarea.titulo : "", sectorId: deTarea ? deTarea.sectorId || "" : "", plan: deTarea && deTarea.plan ? [deTarea.plan] : [], comp: [], fotos: [], estado: "borrador" };
      var h = hojaNueva(ensayo ? "Ficha de ensayo" : nueva ? "Nueva ficha" : "Ficha de " + dia(f.fecha)), c = h.c, soloVer = f.estado === "aprobada" && !ensayo;
      if (ensayo) c.appendChild(el("p", "pr-ens", "Esto es un ensayo para practicar: no se guarda nada ni lo ve nadie."));
      var chk = el("p", "pr-chk"); c.appendChild(chk);
      if (soloVer) { chk.remove(); c.appendChild(tagFicha(f)); verFicha(c, f); verFotos(c, db, uid, f.fotos); return; }
      if (f.obs) c.appendChild(el("p", "pr-w", "Tu tutora pide: " + f.obs));
      if (f.respuesta) c.appendChild(el("p", "pr-n", "Respuesta a tu duda: " + f.respuesta));
      var fe = campo(c, "Fecha", "date", f.fecha), ti = campo(c, "Labor realizada", "text", f.titulo), se = campo(c, "Sector", "sel", f.sectorId || "", sectores());
      var hi = campo(c, "Desde (hora)", "time", f.hi), hf = campo(c, "Hasta (hora)", "time", f.hf);
      var hc = campo(c, "Qué hice", "area", f.hice), ap = campo(c, "Qué aprendí", "area", f.aprendi), ep = campo(c, "Herramientas y protección usada", "area", f.epp), du = campo(c, "Dudas para mi tutora", "area", f.duda);
      ayuda(ti, "Ejemplo: «Revisión de goteros en el sector 2». Una línea, con el nombre de la labor."); ayuda(hc, "Cuenta en orden qué hiciste, dónde y con cuánto: «Recorrí las hileras 1 a 6 y limpié 9 goteros tapados…». Es lo único obligatorio para enviar."); ayuda(ap, "Una cosa concreta que aprendiste y qué harías distinto la próxima vez."); ayuda(ep, "Qué herramientas usaste y qué protección llevabas: guantes, lentes, sombrero, bloqueador…"); ayuda(du, "Lo que no entendiste o quieres confirmar. Tu tutora te responde en la misma ficha.");
      var plan = casillas(c, "Tareas de mi plan de práctica", PLAN, f.plan), comp = casillas(c, "Competencias que practiqué", COMP, f.comp);
      c.appendChild(el("p", "pr-ej", "Marca solo lo que de verdad practicaste hoy. Toca el título para abrir la lista."));
      var fotos = (f.fotos || []).map(function (x) { return Object.assign({}, x); }), quitadas = [];
      c.appendChild(el("h3", null, "Fotos")); c.appendChild(el("p", "pr-n", "Hasta " + MAXF + ". No fotografíes personas sin su permiso."));
      var g = el("div", "pr-fotos"); c.appendChild(g);
      var inp = el("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true; inp.hidden = true; c.appendChild(inp);
      var mas = btn("pr-b", "+ Agregar fotos", function () { inp.click(); }); c.appendChild(mas);
      function galeria() {
        g.replaceChildren(); mas.disabled = fotos.length >= MAXF; revisa();
        fotos.forEach(function (x, k) {
          var fg = el("figure"), im = el("img"); im.alt = "Foto " + (k + 1); if (x.data) im.src = x.data; else foto(db, uid, x.id).then(function (d) { im.src = d; }); fg.appendChild(im);
          var s = el("select"); s.setAttribute("aria-label", "Momento"); MOM.forEach(function (m) { s.appendChild(el("option", null, m)); }); s.value = x.momento; s.onchange = function () { x.momento = s.value; }; fg.appendChild(s);
          var p = el("input"); p.type = "text"; p.maxLength = 80; p.placeholder = "Pie de foto"; p.setAttribute("aria-label", "Pie de foto"); p.value = x.pie || ""; p.oninput = function () { x.pie = p.value; }; fg.appendChild(p);
          fg.appendChild(btn("pr-b", "Quitar", function () { if (!x.data) quitadas.push(x.id); fotos.splice(k, 1); galeria(); })); g.appendChild(fg);
        });
      }
      inp.onchange = async function () {
        var l = Array.prototype.slice.call(inp.files, 0, MAXF - fotos.length); inp.value = "";
        for (var i = 0; i < l.length; i++) { try { fotos.push({ data: await comprimir(l[i]), momento: "Durante", pie: "" }); } catch (e) { avisa("No se pudo leer una foto."); } }
        galeria();
      };
      function revisa() {
        var it = [["Labor", ti.value.trim()], ["Qué hice", hc.value.trim()], ["Qué aprendí", ap.value.trim()], ["Herramientas y protección", ep.value.trim()], ["Una tarea del plan", plan().length], ["Fotos", fotos.length]];
        var ok = it.filter(function (x) { return x[1]; }).length; chk.textContent = "Tu ficha: " + ok + " de " + it.length + " partes. " + it.map(function (x) { return (x[1] ? "✔ " : "○ ") + x[0]; }).join("  ");
      }
      c.addEventListener("input", revisa); c.addEventListener("change", revisa);
      galeria();
      var bs = [];
      async function guardar(estado) {
        if (ensayo) { h.cerrar(); avisa("Ensayo terminado: no se guardó nada"); return; }
        if (!ti.value.trim()) { avisa("Escribe la labor realizada."); ti.focus(); return; }
        if (estado === "enviada" && !hc.value.trim()) { avisa("Cuenta qué hiciste antes de enviar."); hc.focus(); return; }
        bs.forEach(function (b) { b.disabled = true; });
        try {
          var fs = [];
          for (var i = 0; i < fotos.length; i++) {
            var x = fotos[i];
            if (x.data) { var r = db.collection("practica/" + uid + "/fotos").doc(); await r.set({ data: x.data, ts: new Date().toISOString() }); cacheFoto[r.id] = Promise.resolve(x.data); x.id = r.id; delete x.data; }
            fs.push({ id: x.id, momento: x.momento, pie: x.pie || "" });
          }
          var ref = f.id ? db.doc("practica/" + uid + "/fichas/" + f.id) : db.collection("practica/" + uid + "/fichas").doc();
          var nuevoDoc = Object.assign({}, f, { fecha: fe.value || hoy(), titulo: ti.value.trim(), sectorId: se.value, sector: nombreSector(se.value), hi: hi.value, hf: hf.value, hice: hc.value.trim(), aprendi: ap.value.trim(), epp: ep.value.trim(), duda: du.value.trim(), plan: plan(), comp: comp(), fotos: fs, estado: estado, ts: f.ts || new Date().toISOString(), editado: new Date().toISOString() });
          delete nuevoDoc.id; await ref.set(nuevoDoc); f.id = ref.id;
          quitadas.forEach(function (id) { db.doc("practica/" + uid + "/fotos/" + id).delete().catch(function () {}); });
          h.cerrar(); avisa(estado === "enviada" ? "Ficha enviada a tu tutora" : "Borrador guardado");
        } catch (e) { fallo(e); bs.forEach(function (b) { b.disabled = false; }); }
      }
      if (ensayo) bs.push(btn("pr-p", "Terminé el ensayo", function () { guardar("ensayo"); })); else { bs.push(btn("pr-p", "Enviar a mi tutora", function () { guardar("enviada"); })); bs.push(btn("pr-b", "Guardar borrador", function () { guardar("borrador"); })); }
      bs.forEach(function (b) { c.appendChild(b); });
    }

    function nuevaTarea() {
      var h = hojaNueva("Nuevo pendiente mío"), t = campo(h.c, "Qué tengo que hacer", "text", ""), fe = campo(h.c, "Para cuándo (opcional)", "date", "");
      h.c.appendChild(btn("pr-p", "Guardar", async function () { if (!t.value.trim()) { avisa("Escribe el pendiente."); return; } try { await db.collection("practica/" + uid + "/tareas").add({ titulo: t.value.trim(), fecha: fe.value, estado: "pendiente", propia: true, por: P.nombre, ts: new Date().toISOString() }); h.cerrar(); } catch (e) { fallo(e); } }));
    }
    function pedirCorreccion(f) {
      var h = hojaNueva("Pedir corrección de horas"), fe = campo(h.c, "Día", "date", f || hoy()), a = campo(h.c, "Hora de llegada correcta", "time", ""), b = campo(h.c, "Hora de salida correcta", "time", ""), m = campo(h.c, "Motivo", "area", "");
      h.c.appendChild(el("p", "pr-n", "La corrección reemplaza los tramos de ese día cuando tu tutora la aprueba. Si hubo colación, indícalo en el motivo."));
      h.c.appendChild(btn("pr-p", "Enviar solicitud", async function () {
        if (!fe.value || !a.value || !b.value || b.value <= a.value || !m.value.trim()) { avisa("Completa día, horas (salida posterior a la llegada) y motivo."); return; }
        if (fe.value > hoy()) { avisa("El día no puede ser futuro."); return; }
        try { await db.collection("practica/" + uid + "/solicitudes").add({ fecha: fe.value, entrada: a.value, salida: b.value, motivo: m.value.trim(), estado: "pendiente", ts: new Date().toISOString() }); h.cerrar(); avisa("Solicitud enviada"); } catch (e) { fallo(e); }
      }));
    }
    function itemTarea(t) {
      var d = el("div", "pr-it"); d.appendChild(el("b", null, t.titulo));
      d.appendChild(el("span", "pr-n", [dia(t.fecha), t.sector, t.plan ? "Plan " + t.plan + ": " + PLAN[t.plan - 1] : "", t.propia ? "pendiente mío" : "asignada por " + (t.por || "tutoría")].filter(Boolean).join(" · ")));
      if (t.nota) d.appendChild(el("p", null, t.nota));
      var r = el("div", "pr-row"), h = t.estado === "hecha";
      r.appendChild(btn("pr-b", h ? "✓ Hecha (deshacer)" : "Marcar hecha", function () { db.doc("practica/" + uid + "/tareas/" + t.id).update({ estado: h ? "pendiente" : "hecha", hechaTs: h ? "" : new Date().toISOString() }).catch(fallo); }));
      r.appendChild(btn("pr-b", "Documentar", function () { editarFicha(null, t); })); d.appendChild(r); return d;
    }
    function itemFicha(f) {
      var d = el("div", "pr-it"); d.appendChild(tagFicha(f)); d.appendChild(el("b", null, f.titulo)); d.appendChild(el("span", "pr-n", [dia(f.fecha), f.sector, (f.fotos || []).length + " fotos"].filter(Boolean).join(" · ")));
      d.appendChild(btn("pr-b", f.estado === "aprobada" ? "Ver" : "Abrir y editar", function () { editarFicha(f); })); return d;
    }
    function vacio(c, t) { c.appendChild(el("p", "pr-n", t)); }
    function atrasadas() { return D.tareas.filter(function (t) { return t.estado !== "hecha" && (t.propia || (t.fecha && t.fecha < hoy())); }); }

    /* Plan de práctica del liceo: 13 tareas de la especialidad y 9 competencias, con lo que ya se documentó de cada una. */
    function enviadas(n, clave) { return D.fichas.filter(function (f) { return f.estado !== "borrador" && (f[clave] || []).indexOf(n) >= 0; }); }
    function vistaPlan(c) {
      var ap0 = PLAN.map(function (t, k) { return k + 1; }).filter(function (n) { return !NO_APLICA[n]; }), tot = ap0.length;
      var cob = PLAN.map(function (t, i) { return enviadas(i + 1, "plan"); }), con = ap0.filter(function (n) { return cob[n - 1].length; }).length;
      var ap = ap0.filter(function (n) { return cob[n - 1].some(function (f) { return f.estado === "aprobada"; }); }).length;
      var r = card("Mi avance en el plan"), b = el("div", "pr-bar"); b.setAttribute("role", "img"); b.setAttribute("aria-label", con + " de " + tot + " tareas con ficha enviada");
      [con, ap].forEach(function (m) { var x = el("i"); x.style.width = (m / tot * 100) + "%"; b.appendChild(x); }); r.appendChild(b);
      r.appendChild(fila("Tareas con ficha enviada", con + " de " + tot)); r.appendChild(fila("Con ficha aprobada", ap + " de " + tot));
      r.appendChild(el("p", "pr-n", "Es el plan oficial del liceo. Toca una tarea para leer qué se espera de ella, ver tus fichas y documentarla."));
      if (Object.keys(NO_APLICA).length) { var na = Object.keys(NO_APLICA).length; r.appendChild(el("p", "pr-n", na + " de las " + PLAN.length + (na === 1 ? " tareas no aplica" : " tareas no aplican") + " en este campo (más abajo).")); }
      c.appendChild(r);
      var k = card("Tareas de la especialidad");
      PLAN.forEach(function (t, i) {
        var n = i + 1, e = el("div", "pr-it");
        if (NO_APLICA[n]) {
          e.appendChild(el("span", "pr-tag", "No aplica en este campo")); e.appendChild(el("b", null, n + ". " + t)); e.appendChild(el("p", "pr-n", NO_APLICA[n])); e.appendChild(el("p", "pr-n", PLAN_D[i])); k.appendChild(e); return;
        }
        var fl = D.fichas.filter(function (f) { return (f.plan || []).indexOf(n) >= 0; }), env = cob[i], abierta = !!P.planAb[n];
        var cab = btn("pr-b", n + ". " + t + " — " + (env.length ? env.length + (env.length === 1 ? " ficha" : " fichas") : "sin fichas"), function () { P.planAb[n] = !abierta; pinta(); });
        cab.setAttribute("aria-expanded", abierta ? "true" : "false"); e.appendChild(cab);
        if (!abierta) { if (env.length) e.appendChild(el("span", "pr-n", "Última: " + dia(env.map(function (f) { return f.fecha; }).sort().pop()))); k.appendChild(e); return; }
        e.appendChild(el("b", null, "Qué se espera")); e.appendChild(el("p", "pr-n", PLAN_D[i]));
        var as = D.tareas.filter(function (x) { return !x.propia && x.plan === n && x.estado !== "hecha"; });
        if (as.length) { e.appendChild(el("b", null, "Asignado por tu tutora")); as.forEach(function (x) { e.appendChild(itemTarea(x)); }); }
        if (fl.length) { e.appendChild(el("b", null, "Fichas de esta tarea")); fl.forEach(function (f) { e.appendChild(itemFicha(f)); }); }
        else if (!as.length) e.appendChild(el("p", "pr-n", "Todavía no documentas esta tarea."));
        e.appendChild(btn("pr-p", "Documentar «" + t + "»", function () { editarFicha(null, { titulo: t, plan: n }); })); k.appendChild(e);
      });
      c.appendChild(k);
      var q = card("Competencias de empleabilidad"); q.appendChild(el("p", "pr-n", "Las 9 competencias que también se evalúan. El número es cuántas fichas enviadas marcaste en cada una; toca una para leerla."));
      COMP.forEach(function (t, i) {
        var n = i + 1, ab = !!P.compAb[n], e = el("div", "pr-it"), cb = btn("pr-b", n + ". " + t + " — " + enviadas(n, "comp").length, function () { P.compAb[n] = !ab; pinta(); });
        cb.setAttribute("aria-expanded", ab ? "true" : "false"); e.appendChild(cb); if (ab) e.appendChild(el("p", "pr-n", COMP_D[i])); q.appendChild(e);
      });
      c.appendChild(q);
    }

    /* ---- recorrido guiado: resalta cada parte de la app y explica para qué sirve ---- */
    var PASOS = [
      { t: "Bienvenido a tu cuaderno de práctica", x: "En 2 minutos te muestro cada parte de la app: cómo marcar tu jornada, qué hacer cada día y cómo llenar tus fichas. Puedes salir cuando quieras y repetirlo desde la pestaña Guía.", tab: "inicio" },
      { t: "Tu jornada", x: "Aquí ves si estás en el campo y cuánto llevas hoy. Tu tutora revisa y aprueba cada día.", tab: "inicio", sel: "hero" },
      { t: "Llegué / Me voy", x: "Toca «Llegué» cuando llegues al campo. Para la colación toca «Me voy» y, al volver, «Volví al campo». Al terminar el día, «Me voy». La hora la guarda la app: no tienes que escribirla.", tab: "inicio", sel: "jornada" },
      { t: "Avisos de seguridad", x: "Si un sector fue tratado con un producto, aquí aparece en rojo hasta cuándo no puedes entrar o cosechar. Léelos todos los días antes de empezar.", tab: "inicio", sel: "avisos", opc: true },
      { t: "Hoy te toca", x: "Las tareas que tu tutora te asignó para hoy. «Marcar hecha» cuando termines y «Documentar» para anotarla en una ficha.", tab: "inicio", sel: "hoy" },
      { t: "Anotar una actividad", x: "Este botón abre una ficha nueva. Anota cada labor el mismo día, mientras la recuerdas bien: sirve para tu informe final.", tab: "inicio", sel: "anotar" },
      { t: "Tareas", x: "Aquí ves lo que debes hacer por día o por semana. En «Pendientes» están lo atrasado, tus propios recordatorios y las fichas por completar.", tab: "tareas", sel: "seg-tareas" },
      { t: "Cuaderno", x: "Aquí viven todas tus fichas: borradores, enviadas, con observaciones y aprobadas. Cada una lleva qué hiciste, qué aprendiste y fotos.", tab: "cuaderno", cuad: "fichas", sel: "seg-fichas" },
      { t: "Mi plan de práctica", x: "En esta pestaña ves el plan oficial del liceo: las tareas de tu especialidad y las 9 competencias, con lo que se espera de cada una. Cada ficha que envíes suma a una tarea. Toca una tarea para leerla, ver sus fichas o documentarla.", tab: "cuaderno", cuad: "plan", sel: "seg-fichas" },
      { t: "Horas", x: "Aquí ves tus jornadas y si ya fueron aprobadas. Si olvidaste marcar un día o la salida, usa «Pedir corrección» y explica el motivo.", tab: "horas", sel: "historial" },
      { t: "Guía y ayuda", x: "En esta pestaña tienes lecciones cortas, una ficha de ejemplo bien hecha y una ficha de ensayo para practicar sin que se guarde nada. También puedes repetir este recorrido.", tab: "guia", sel: "nav-guia" }
    ];
    function recorridoHecho() { try { return localStorage.getItem("pr_tour_" + uid) === "1"; } catch (e) { return false; } }
    function recorrido(ini) {
      var i = ini || 0, ov = el("div", "pr-tour"), hl = el("div", "hl"), bx = el("div", "bx"), tm = 0, dir = 1;
      ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Recorrido de la app"); ov.appendChild(hl); ov.appendChild(bx); document.body.appendChild(ov);
      function objetivo() { var s = PASOS[i]; return s.sel ? document.querySelector('[data-tour="' + s.sel + '"]') : null; }
      function pos() {
        var o = objetivo(), r = o ? o.getBoundingClientRect() : null, vh = window.innerHeight;
        if (r && r.width) { hl.style.cssText = "top:" + (r.top - 6) + "px;left:" + (r.left - 6) + "px;width:" + (r.width + 12) + "px;height:" + (r.height + 12) + "px"; var abajo = r.top + r.height / 2 > vh * 0.5; bx.style.top = abajo ? "12px" : "auto"; bx.style.bottom = abajo ? "auto" : "86px"; }
        else { hl.style.cssText = "top:50%;left:50%;width:0;height:0"; bx.style.top = "20%"; bx.style.bottom = "auto"; }
      }
      function cierra(fin) { clearInterval(tm); ov.remove(); document.removeEventListener("keydown", tecla); if (fin) { try { localStorage.setItem("pr_tour_" + uid, "1"); } catch (e) {} } }
      function tecla(e) { if (e.key === "Escape") cierra(true); }
      function muestra() {
        var s = PASOS[i]; P.tab = s.tab; if (s.cuad) P.cuad = s.cuad; pinta(); window.scrollTo(0, 0);
        setTimeout(function () {
          var o = objetivo(); if (s.sel && !o && s.opc) { i += dir; if (i >= 0 && i < PASOS.length) muestra(); else cierra(true); return; }
          if (o && s.sel.indexOf("nav-") !== 0) o.scrollIntoView({ block: "center" });
          bx.replaceChildren(); bx.appendChild(el("h3", null, s.t)); bx.appendChild(el("p", null, s.x));
          var pts = el("div", "pr-pts"); PASOS.forEach(function (x, k) { pts.appendChild(el("i", k === i ? "on" : "")); }); pts.setAttribute("aria-label", "Paso " + (i + 1) + " de " + PASOS.length); bx.appendChild(pts);
          bx.appendChild(el("p", "pr-n", "Paso " + (i + 1) + " de " + PASOS.length));
          var fila2 = el("div", "pr-row");
          if (i > 0) fila2.appendChild(btn("pr-b", "← Atrás", function () { dir = -1; i--; muestra(); }));
          var sig = btn("pr-p", i === PASOS.length - 1 ? "Terminar" : "Siguiente →", function () { if (i === PASOS.length - 1) { cierra(true); P.tab = "inicio"; pinta(); } else { dir = 1; i++; muestra(); } });
          fila2.appendChild(sig); bx.appendChild(fila2); bx.appendChild(btn("pr-b", "Saltar el recorrido", function () { cierra(true); P.tab = "inicio"; pinta(); }));
          pos(); sig.focus({ preventScroll: true });
        }, 140);
      }
      document.addEventListener("keydown", tecla); tm = setInterval(pos, 400); muestra();
    }

    /* ---- una ficha bien hecha, explicada campo por campo ---- */
    function ejemploFicha() {
      var h = hojaNueva("Una ficha bien hecha"), c = h.c;
      c.appendChild(el("p", "pr-ens", "EJEMPLO inventado para aprender: no es un registro real."));
      [["Labor", "Revisión de goteros en el sector 2", "Nombra la labor en una línea, como la llamaría tu tutora."],
       ["Horario", "09:00 a 11:30", "Ayuda a cuadrar la ficha con tu jornada."],
       ["Qué hice", "Recorrí las hileras 1 a 6 del sector 2. Revisé los goteros uno por uno, marqué 9 tapados y los limpié; cambié 2 que estaban rotos. Al final comprobé que el agua saliera en todos.", "Está en orden, dice dónde y cuánto (6 hileras, 9 goteros, 2 cambiados). Con eso tu tutora entiende lo que hiciste sin preguntarte."],
       ["Qué aprendí", "Un gotero tapado se nota porque el suelo debajo está seco. La próxima vez revisaré primero las puntas de las hileras.", "Una cosa concreta y un cambio para la próxima vez. Esta parte alimenta tu informe final."],
       ["Herramientas y protección", "Guantes, repuestos de goteros, sombrero y bloqueador.", "También cuenta como prevención de riesgos."],
       ["Duda", "¿Cada cuánto conviene revisar los goteros en verano?", "Una duda real que tu tutora puede responder en la misma ficha."],
       ["Plan y competencias", "Tarea 2: Regar y drenar · Prolijidad y resolución · Prevención de riesgos", "Marca solo lo que de verdad practicaste."],
       ["Fotos", "Antes: goteros tapados. Durante: limpieza. Después: agua saliendo.", "Una foto de cada momento muestra tu trabajo mejor que una descripción. No fotografíes personas sin su permiso."]
      ].forEach(function (x) { var d = el("div", "pr-it"); d.appendChild(el("b", null, x[0])); d.appendChild(el("p", null, x[1])); d.appendChild(el("span", "pr-ej", "Por qué sirve: " + x[2])); c.appendChild(d); });
      c.appendChild(btn("pr-p", "Probar con una ficha de ensayo", function () { h.cerrar(); editarFicha(null, null, true); }));
    }
    function leccion(titulo, tipo, items) {
      var d = el("details", "pr-ac"); d.appendChild(el("summary", null, titulo)); var u = el(tipo || "ul");
      items.forEach(function (t) { u.appendChild(el("li", null, t)); }); d.appendChild(u); return d;
    }

    var VISTAS = {
      inicio: function (c) {
        var d = diaHoy(), tr = d ? d.tramos || [] : [], ult = tr[tr.length - 1], en = ult && !ult.salida;
        var h = el("section", "pr-hero"); h.dataset.tour = "hero"; h.appendChild(el("h1", null, "Hola, " + P.nombre));
        h.appendChild(el("p", null, !ult ? "Aún no registras tu llegada." : en ? "En jornada desde las " + hora(ult.entrada) : "Saliste a las " + hora(ult.salida)));
        h.appendChild(el("div", "pr-big", dur(d ? minDia(d) : 0)));
        var bj = btn("pr-p", en ? "Me voy" : ult ? "Volví al campo" : "Llegué", function () { var b = this; b.disabled = true; marcar(en ? "out" : "in").then(pinta); }); bj.dataset.tour = "jornada"; h.appendChild(bj);
        if (!en) { h.appendChild(btn("pr-b", "Llegué, con mi ubicación", function () { conUbicacion(this); })); h.appendChild(el("p", "pr-n", "Toda llegada la aprueba tu tutora. Con ubicación solo se guarda si estabas dentro del campo, no tus coordenadas.")).style.color = "inherit"; }
        c.appendChild(h);
        var ahora = Date.now(), av = [];
        P.cuarteles.forEach(function (cu) {
          var re = "", co = "";
          P.aplic.forEach(function (a) { if (a.sectorId && a.sectorId !== cu.id) return; if (a.reingresoHasta && Date.parse(a.reingresoHasta) > ahora && a.reingresoHasta > re) re = a.reingresoHasta; if (a.cosechaDesde && a.cosechaDesde > hoy() && a.cosechaDesde > co) co = a.cosechaDesde; });
          if (re) av.push("No entrar a " + cu.nombre + " hasta " + dia(fF.format(new Date(re))) + ", " + hora(re));
          if (co) av.push("No cosechar " + cu.nombre + " antes del " + dia(co));
        });
        av.forEach(function (t) { var w = el("p", "pr-w", t); w.dataset.tour = "avisos"; c.appendChild(w); });
        var k = card("Hoy te toca"); k.dataset.tour = "hoy"; var th = D.tareas.filter(function (t) { return !t.propia && t.fecha === hoy(); });
        th.forEach(function (t) { k.appendChild(itemTarea(t)); }); if (!th.length) vacio(k, "Sin tareas asignadas para hoy.");
        var np = atrasadas().length; if (np) k.appendChild(btn("pr-b", "Ver pendientes (" + np + ")", function () { P.tab = "tareas"; P.seg = "pendientes"; pinta(); }));
        c.appendChild(k); var ba = btn("pr-p", "+ Anotar una actividad", function () { editarFicha(); }); ba.dataset.tour = "anotar"; c.appendChild(ba);
        var com = D.fichas.filter(function (f) { return f.estado === "cambios"; })[0]; if (com) { var x = card("Tu tutora comentó"); x.appendChild(itemFicha(com)); c.appendChild(x); }
      },
      tareas: function (c) {
        c.appendChild(segmentos([["tareas", "Tareas"], ["pendientes", "Pendientes"]], P.seg, function (v) { P.seg = v; }));
        if (P.seg === "tareas") {
          c.appendChild(segmentos([["dia", "Día"], ["semana", "Semana"]], P.agenda, function (v) { P.agenda = v; }));
          var ini = P.agenda === "dia" ? hoy() : lunes(hoy()), n = P.agenda === "dia" ? 1 : 7;
          for (var i = 0; i < n; i++) {
            var f = masDias(ini, i), l = D.tareas.filter(function (t) { return !t.propia && t.fecha === f; });
            if (n > 1 && !l.length) continue;
            var k = card(f === hoy() ? "Hoy, " + dia(f) : dia(f)); l.forEach(function (t) { k.appendChild(itemTarea(t)); }); if (!l.length) vacio(k, "Sin tareas asignadas."); c.appendChild(k);
          }
          if (n > 1 && !D.tareas.some(function (t) { return !t.propia && t.fecha >= ini && t.fecha <= masDias(ini, 6); })) vacio(c, "Sin tareas asignadas esta semana.");
        } else {
          var a = card("Tareas atrasadas y míos"), at = atrasadas(); at.forEach(function (t) { a.appendChild(itemTarea(t)); }); if (!at.length) vacio(a, "Nada pendiente."); a.appendChild(btn("pr-b", "+ Pendiente mío", nuevaTarea)); c.appendChild(a);
          var b = card("Fichas por completar"), bf = D.fichas.filter(function (f) { return f.estado === "borrador" || f.estado === "cambios"; }); bf.forEach(function (f) { b.appendChild(itemFicha(f)); }); if (!bf.length) vacio(b, "Ninguna."); c.appendChild(b);
          var q = card("Dudas sin respuesta"), qf = D.fichas.filter(function (f) { return f.duda && !f.respuesta; }); qf.forEach(function (f) { var e = el("div", "pr-it"); e.appendChild(el("p", null, f.duda)); e.appendChild(el("span", "pr-n", dia(f.fecha) + " · " + f.titulo)); q.appendChild(e); }); if (!qf.length) vacio(q, "Ninguna."); c.appendChild(q);
        }
      },
      cuaderno: function (c) {
        c.appendChild(btn("pr-p", "+ Nueva ficha", function () { editarFicha(); }));
        c.appendChild(segmentos([["fichas", "Mis fichas"], ["plan", "Mi plan de práctica"]], P.cuad, function (v) { P.cuad = v; }));
        if (P.cuad === "plan") { vistaPlan(c); return; }
        var sel = campo(c, "Mostrar", "sel", P.filtro, [["", "Todas las fichas"]].concat(Object.keys(ESTF).map(function (k) { return [k, ESTF[k]]; }))); sel.onchange = function () { P.filtro = sel.value; pinta(); };
        var k = card("Mis fichas"), l = D.fichas.filter(function (f) { return !P.filtro || f.estado === P.filtro; }); l.forEach(function (f) { k.appendChild(itemFicha(f)); }); if (!l.length) vacio(k, "Todavía no hay fichas."); c.appendChild(k);
      },
      horas: function (c) {
        var d = diaHoy(); /* El total, lo que falta y el avance de la meta los ven solo la tutora y el dueño. */
        var s = card("Hoy"); s.appendChild(fila("Tiempo de hoy", dur(d ? minDia(d) : 0))); c.appendChild(s);
        var k = card("Historial"); k.dataset.tour = "historial";
        D.dias.forEach(function (x) {
          var e = el("div", "pr-it"), v = D.visados[x.fecha], m = minDia(x), ok = v && v.estado === "visado" && v.min === m, mal = abierto(x) && x.fecha < hoy();
          e.appendChild(el("span", "pr-tag " + (ok ? "ok" : mal || (v && v.estado === "observado") ? "al" : ""), ok ? "Aprobado" : mal ? "Falta salida" : v && v.estado === "observado" ? "Observado" : "Por aprobar"));
          e.appendChild(fila(dia(x.fecha), dur(m))); e.appendChild(el("span", "pr-n", textoDia(x))); if (v && v.nota) e.appendChild(el("p", "pr-n", "Tutoría: " + v.nota));
          if (!ok) e.appendChild(btn("pr-b", "Pedir corrección", function () { pedirCorreccion(x.fecha); })); k.appendChild(e);
        });
        if (!D.dias.length) vacio(k, "Todavía no hay jornadas."); k.appendChild(btn("pr-b", "+ Pedir un día olvidado", function () { pedirCorreccion(); })); c.appendChild(k);
        if (D.sols.length) { var q = card("Mis solicitudes"); D.sols.slice(0, 10).forEach(function (x) { q.appendChild(fila(dia(x.fecha) + " " + x.entrada + "–" + x.salida, x.estado)); }); c.appendChild(q); }
      },
      m2: function (c) {
        if (window.M2) window.M2.vista(c, { db: db, uid: uid, nombre: P.nombre, D: D, P: P, pinta: pinta, h: H });
        else c.appendChild(el("p", "pr-n", "Cargando el menú M2…"));
      },
      guia: function (c) {
        var k = card("Aprende usando la app"); k.appendChild(el("p", "pr-n", "Tres formas de aprender, de la más corta a la más práctica."));
        k.appendChild(btn("pr-p", "Hacer el recorrido (2 min)", function () { recorrido(0); }));
        k.appendChild(btn("pr-b", "Ver una ficha bien hecha", ejemploFicha));
        k.appendChild(btn("pr-b", "Practicar con una ficha de ensayo", function () { editarFicha(null, null, true); })); c.appendChild(k);
        var l = card("Lecciones cortas"); l.appendChild(el("p", "pr-n", "Toca el título para abrir.")); 
        l.appendChild(leccion("1. Tu día, paso a paso", "ol", ["Al llegar, toca «Llegué».", "Mira los avisos en rojo y «Hoy te toca».", "Trabaja. Si puedes, saca fotos de antes, durante y después.", "Para la colación toca «Me voy» y, al volver, «Volví al campo».", "Antes de irte, anota cada labor en una ficha mientras la recuerdas.", "Al terminar, toca «Me voy»."]));
        l.appendChild(leccion("2. Cómo llenar una ficha", "ol", ["Labor: el nombre de lo que hiciste.", "Qué hice: en orden, con dónde y cuánto. Es lo único obligatorio para enviar.", "Qué aprendí: una cosa concreta y qué harías distinto.", "Herramientas y protección: qué usaste y qué llevabas puesto.", "Dudas: lo que no entendiste. Tu tutora responde en la misma ficha.", "Marca las tareas del plan y las competencias que de verdad practicaste.", "Agrega fotos y toca «Enviar a mi tutora». Si no terminaste, «Guardar borrador»."]));
        l.appendChild(leccion("3. Borrador, enviada y aprobada", "ul", ["Borrador: solo tú la ves. Puedes seguir editándola.", "Enviada: tu tutora la revisa.", "Con observaciones: tu tutora pidió cambios. Ábrela, léelos y corrígela.", "Aprobada: queda cerrada y cuenta para tu plan."]));
        l.appendChild(leccion("4. Fotos que sirven para tu informe", "ul", ["Hasta 6 por ficha: antes, durante y después.", "Acércate al trabajo y evita el contraluz.", "Agrega un pie de foto corto: qué se ve y dónde.", "No fotografíes personas sin su permiso."]));
        l.appendChild(leccion("5. Olvidé marcar mi llegada o mi salida", "ol", ["Entra a Horas.", "Toca «Pedir corrección» en ese día o «+ Pedir un día olvidado».", "Escribe la hora correcta de llegada y de salida, y el motivo.", "Tu tutora lo revisa y lo aprueba."]));
        l.appendChild(leccion("6. Seguridad en terreno", "ul", ["No entres a un sector con aviso de reingreso.", "Usa la protección que corresponda a la labor.", "No manipules productos químicos ni maquinaria sin tu tutora.", "Ante un accidente o una duda, detente y avisa."]));
        l.appendChild(leccion("7. Cómo se evalúa tu práctica", "ul", ["Al terminar, el maestro guía evalúa cada tarea del plan y cada competencia en cuatro niveles: Excelente, Bueno, Suficiente o Insuficiente. Con el profesor tutor se convierten en una nota de 1,0 a 7,0.", "Excelente (6,0 a 7,0, sin tareas Insuficientes): aprobado con distinción. Bueno (5,0 a 5,9): aprobado. Suficiente (4,0 a 4,9): aprobado, con un máximo de 2 tareas Insuficientes justificables por no aplicarse en el predio.", "Más de 2 tareas críticas Insuficientes sin justificación: reprobado (1,0 a 3,9).", "En este campo no hay planteles pecuarios, por eso la tarea 4 aparece como «No aplica»: es una de las 2 que el plan permite justificar.", "Tus fichas, con fecha, fotos y lo que aprendiste, son la evidencia de cada tarea. Mientras más completas, más fácil es evaluarte bien."]));
        l.appendChild(leccion("8. Preguntas frecuentes", "ul", ["¿Quién ve mis fichas? Tu tutora y el dueño del campo.", "¿Quién aprueba mis días? Tu tutora: tú solo marcas llegada y salida.", "¿Y si no tengo señal? La app necesita señal para guardar. Anota en el teléfono y pasa la información a la ficha cuando vuelvas.", "¿Puedo editar una ficha enviada? Solo si tu tutora pidió cambios. Si no, pregúntale.", "¿Me equivoqué en una ficha de ensayo? Nada se guarda: puedes repetirla las veces que quieras."]));
        c.appendChild(l);
        if (window.__version) c.appendChild(window.__version());
        if (window.__salir) c.appendChild(btn("pr-b", "Cerrar sesión", function () { window.__salir(); }));
      }
    };
    function segmentos(ops, act, fn) { var r = el("div", "pr-row pr-seg"); r.dataset.tour = "seg-" + ops[0][0]; ops.forEach(function (o) { var b = btn("pr-b", o[1], function () { fn(o[0]); pinta(); }); b.setAttribute("aria-pressed", act === o[0] ? "true" : "false"); r.appendChild(b); }); return r; }
    function pintaNombre(c) {
      var k = card("Bienvenido a tu práctica"), i = campo(k, "¿Cómo quieres que te llamemos?", "text", String(me.name || "").split(" ")[0]);
      k.appendChild(btn("pr-p", "Empezar", function () { var v = i.value.trim(); if (!v) { avisa("Escribe tu nombre."); return; } db.doc("equipo/" + uid).set({ nombre: v, email: email, creado: new Date().toISOString() }).catch(fallo); })); c.appendChild(k);
    }
    var vista = "";
    function pintaYa() {
      if (P.nombre === null) return;
      var enfocado = document.activeElement && cuerpo.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if (!P.nombre) { if (enfocado) return; cuerpo.replaceChildren(); nav.hidden = true; pintaNombre(cuerpo); return; }
      nav.hidden = false; nav.replaceChildren();
      if (!P.tourVisto) { P.tourVisto = true; if (!recorridoHecho() && !/[?&]m2(=|&|$)/.test(location.search)) setTimeout(function () { recorrido(0); }, 700); }
      [["inicio", "Inicio"], ["tareas", "Tareas"], ["cuaderno", "Cuaderno"], ["horas", "Horas"], ["m2", "M2"], ["guia", "Guía"]].forEach(function (t) { var b = btn(null, t[1], function () { P.tab = t[0]; pinta(); window.scrollTo(0, 0); }); b.dataset.tour = "nav-" + t[0]; if (P.tab === t[0]) b.setAttribute("aria-current", "page"); nav.appendChild(b); });
      if (P.tab === "m2" && enfocado) return;
      var y = window.scrollY, f = document.createDocumentFragment(); VISTAS[P.tab](f); cuerpo.replaceChildren(f); if (vista === P.tab) window.scrollTo(0, y); vista = P.tab;
    }
    setInterval(function () { if (P.tab === "inicio" || P.tab === "horas") pinta(); }, 30000);
    pinta();
  }

  /* =================== TUTORÍA (encargada y dueño) =================== */
  var T = { ini: false, gente: [], D: {}, abierta: null };
  function tarjeta(ctx) {
    var db = ctx.db;
    if (!T.ini) {
      T.ini = true; estilos();
      db.collection("practica").onSnapshot(function (s) {
        T.gente = lista(s);
        T.gente.forEach(function (g) { if (!T.D[g.id]) { T.D[g.id] = {}; escuchar(db, g.id, T.D[g.id], refresca); } });
        refresca();
      }, function () { T.ini = false; });
    }
    T.ctx = ctx;
    if (!T.gente.length) return null;
    var f = el("div", "pr-c");
    T.gente.forEach(function (g) {
      var D = T.D[g.id]; sincronizaMeta(g, D);
      var r = resumen(D), d = D.dias.filter(function (x) { return x.fecha === hoy(); })[0], k = card("Práctica " + g.nombre);
      k.appendChild(el("span", "pr-tag " + (abierto(d) ? "ok" : ""), abierto(d) ? "En el campo" : "Fuera de jornada"));
      k.appendChild(fila("Hoy · semana", dur(d ? minDia(d) : 0) + " · " + dur(r.sem))); k.appendChild(fila("Avance", dur(r.reg) + " de " + r.meta + " h (" + dur(r.ok) + " aprobadas)"));
      var np = porAprobar(D).length + D.sols.filter(function (s) { return s.estado === "pendiente"; }).length, nf = D.fichas.filter(function (x) { return x.estado === "enviada" || (x.duda && !x.respuesta && x.estado !== "borrador"); }).length;
      if (window.M2) { var m2r = window.M2.resumen(D); k.appendChild(fila("Manejo del M2", m2r.curso ? "En curso: Cuartel " + m2r.curso.cuartel : m2r.n + " faenas · riego perdido " + window.M2.hm(m2r.riego))); }
      k.appendChild(fila("Por revisar", np + " de horas · " + nf + " fichas o dudas"));
      k.appendChild(btn("pr-p", "Abrir tutoría", function () { T.abierta = { id: g.id, h: hojaNueva("Tutoría · " + g.nombre) }; panel(); }));
      f.appendChild(k);
    });
    return f;
  }
  var tr;
  function refresca() { clearTimeout(tr); tr = setTimeout(function () { if (T.ctx && T.ctx.cambio) T.ctx.cambio(); if (T.abierta && T.abierta.h.ov.isConnected) panel(); }, 60); }
  /* La meta y la fecha de inicio salen de la ficha en «Personal», cruzada por correo. */
  function sincronizaMeta(g, D) {
    var p = (T.ctx.personal || []).filter(function (x) { return String(x.email || "").toLowerCase() === g.email; })[0];
    if (!p || !Number(p.metaHoras)) return;
    var v = { meta: Number(p.metaHoras), desde: p.metaDesde || "" };
    if (D.meta && D.meta.meta === v.meta && D.meta.desde === v.desde) return;
    var k = JSON.stringify(v); if (D.enviada === k) return; D.enviada = k;
    T.ctx.db.doc("practica/" + g.id + "/ajustes/meta").set(v).catch(function () {});
  }
  function visar(g, d, estado, nota) { return T.ctx.db.doc("practica/" + g.id + "/visados/" + d.fecha).set({ fecha: d.fecha, min: minDia(d), estado: estado, nota: nota || "", por: T.ctx.nombre, ts: new Date().toISOString() }).catch(fallo); }
  function panel() {
    var a = T.abierta, g = T.gente.filter(function (x) { return x.id === a.id; })[0]; if (!g) return;
    var D = T.D[g.id], db = T.ctx.db, c = a.h.c, act = document.activeElement;
    if (act && c.contains(act) && /INPUT|TEXTAREA|SELECT/.test(act.tagName)) return;
    while (c.children.length > 2) c.removeChild(c.lastChild);
    c.appendChild(btn("pr-p", "+ Asignar tarea", function () { asignar(g); }));
    var sol = D.sols.filter(function (s) { return s.estado === "pendiente"; });
    if (sol.length) {
      var s = card("Correcciones pedidas");
      sol.forEach(function (x) {
        var e = el("div", "pr-it"), d = D.dias.filter(function (y) { return y.fecha === x.fecha; })[0];
        e.appendChild(el("b", null, dia(x.fecha) + ": " + x.entrada + " a " + x.salida)); e.appendChild(el("p", null, x.motivo)); e.appendChild(el("span", "pr-n", "Hoy registrado: " + (d ? textoDia(d) : "nada")));
        var r = el("div", "pr-row");
        r.appendChild(btn("pr-b", "Aprobar y reemplazar", async function () {
          this.disabled = true; var iso = new Date().toISOString();
          try { await db.doc("asistencia/" + g.id + "/dias/" + x.fecha).set({ fecha: x.fecha, tramos: [{ entrada: isoLocal(x.fecha, x.entrada), salida: isoLocal(x.fecha, x.salida), por: T.ctx.nombre, uid: g.id, regTs: iso, via: "correccion" }], actualizadoPor: T.ctx.nombre, actualizadoTs: iso }); await db.doc("practica/" + g.id + "/solicitudes/" + x.id).update({ estado: "aprobada", por: T.ctx.nombre }); } catch (er) { fallo(er); }
        }));
        r.appendChild(btn("pr-b", "Rechazar", function () { db.doc("practica/" + g.id + "/solicitudes/" + x.id).update({ estado: "rechazada", por: T.ctx.nombre }).catch(fallo); }));
        e.appendChild(r); s.appendChild(e);
      });
      c.appendChild(s);
    }
    var pa = porAprobar(D), h = card("Horas por aprobar (" + pa.length + ")");
    pa.forEach(function (d) {
      var e = el("div", "pr-it"), v = D.visados[d.fecha]; e.appendChild(fila(dia(d.fecha), dur(minDia(d)))); e.appendChild(el("span", "pr-n", textoDia(d)));
      if (v && v.min !== minDia(d)) e.appendChild(el("p", "pr-w", "Cambió después de la revisión anterior (" + dur(v.min) + ")."));
      if (abierto(d)) e.appendChild(el("p", "pr-w", "Falta la salida: necesita una corrección."));
      else { var r = el("div", "pr-row"); r.appendChild(btn("pr-b", "Aprobar", function () { visar(g, d, "visado"); })); r.appendChild(btn("pr-b", "Observar", function () { var q = hojaNueva("Observar " + dia(d.fecha)), n = campo(q.c, "Qué hay que revisar", "area", ""); q.c.appendChild(btn("pr-p", "Guardar", function () { if (!n.value.trim()) { avisa("Escribe la observación."); return; } visar(g, d, "observado", n.value.trim()); q.cerrar(); })); })); e.appendChild(r); }
      h.appendChild(e);
    });
    if (!pa.length) h.appendChild(el("p", "pr-n", "Todo revisado."));
    c.appendChild(h);
    if (window.M2) window.M2.panel(c, g, D, H, db);
    var fi = card("Fichas");
    D.fichas.filter(function (x) { return x.estado !== "borrador"; }).forEach(function (x) { var e = el("div", "pr-it"); e.appendChild(tagFicha(x)); e.appendChild(el("b", null, x.titulo)); e.appendChild(el("span", "pr-n", dia(x.fecha) + " · " + (x.fotos || []).length + " fotos" + (x.duda && !x.respuesta ? " · tiene una duda" : ""))); e.appendChild(btn("pr-b", "Revisar", function () { revisar(g, x); })); fi.appendChild(e); });
    if (fi.children.length === 1) fi.appendChild(el("p", "pr-n", "Sin fichas enviadas."));
    c.appendChild(fi);
    var ta = card("Tareas abiertas"), tl = D.tareas.filter(function (t) { return t.estado !== "hecha" && !t.propia; });
    tl.forEach(function (t) { var e = el("div", "pr-it"); e.appendChild(fila(t.titulo, dia(t.fecha))); e.appendChild(btn("pr-b", "Quitar", function () { if (this.dataset.ok) db.doc("practica/" + g.id + "/tareas/" + t.id).delete().catch(fallo); else { this.dataset.ok = "1"; this.textContent = "Toca otra vez para quitar"; } })); ta.appendChild(e); });
    if (!tl.length) ta.appendChild(el("p", "pr-n", "Ninguna."));
    c.appendChild(ta); c.appendChild(avance(D));
    c.appendChild(btn("pr-b", "Descargar carpeta de práctica (.zip)", function () { descargar(g, D, this); }));
  }
  function asignar(g) {
    var h = hojaNueva("Asignar tarea"), t = campo(h.c, "Tarea", "text", ""), f = campo(h.c, "Fecha", "date", hoy());
    var s = campo(h.c, "Sector", "sel", "", [["", "Todo el campo o no aplica"]].concat((T.ctx.cuarteles || []).map(function (c) { return [c.id, c.nombre]; })));
    var p = campo(h.c, "Tarea del plan de práctica", "sel", "", [["", "Sin clasificar"]].concat(PLAN.map(function (n, i) { return [String(i + 1), (i + 1) + ". " + n]; }).filter(function (x) { return !NO_APLICA[x[0]]; }))), n = campo(h.c, "Indicaciones", "area", "");
    h.c.appendChild(btn("pr-p", "Asignar", async function () {
      if (!t.value.trim() || !f.value) { avisa("Escribe la tarea y la fecha."); return; }
      var c = (T.ctx.cuarteles || []).filter(function (x) { return x.id === s.value; })[0];
      try { await T.ctx.db.collection("practica/" + g.id + "/tareas").add({ titulo: t.value.trim(), fecha: f.value, sectorId: s.value, sector: c ? c.nombre : "", plan: Number(p.value) || 0, nota: n.value.trim(), estado: "pendiente", propia: false, por: T.ctx.nombre, ts: new Date().toISOString() }); h.cerrar(); avisa("Tarea asignada"); } catch (e) { fallo(e); }
    }));
  }
  function revisar(g, x) {
    var h = hojaNueva("Ficha de " + dia(x.fecha)), c = h.c; c.appendChild(tagFicha(x)); verFicha(c, x); verFotos(c, T.ctx.db, g.id, x.fotos);
    var r = campo(c, "Respuesta a la duda", "area", x.respuesta), o = campo(c, "Observaciones", "area", x.obs);
    function g2(estado) {
      if (estado === "cambios" && !o.value.trim()) { avisa("Escribe qué debe cambiar."); return; }
      T.ctx.db.doc("practica/" + g.id + "/fichas/" + x.id).update({ estado: estado, respuesta: r.value.trim(), obs: o.value.trim(), revPor: T.ctx.nombre, revTs: new Date().toISOString() }).then(function () { h.cerrar(); avisa("Revisión guardada"); }, fallo);
    }
    c.appendChild(btn("pr-p", "Aprobar ficha", function () { g2("aprobada"); })); c.appendChild(btn("pr-b", "Pedir cambios", function () { g2("cambios"); }));
  }

  /* ---------- descarga: ZIP sin compresión, armado en el teléfono o computador ---------- */
  var CRC; function crc32(b) { if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } } var x = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) x = CRC[(x ^ b[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; }
  function zip(archivos) {
    var enc = new TextEncoder(), partes = [], central = [], pos = 0;
    function cab(n, campos) { var a = new Uint8Array(n), v = new DataView(a.buffer), p = 0; campos.forEach(function (c) { if (c[0] === 2) v.setUint16(p, c[1], true); else v.setUint32(p, c[1], true); p += c[0]; }); return a; }
    archivos.forEach(function (f) {
      var nom = enc.encode(f[0]), dat = typeof f[1] === "string" ? enc.encode(f[1]) : f[1], crc = crc32(dat);
      var com = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 33], [4, crc], [4, dat.length], [4, dat.length], [2, nom.length], [2, 0]];
      var l = cab(30, [[4, 0x04034b50]].concat(com)); partes.push(l, nom, dat);
      central.push(cab(46, [[4, 0x02014b50], [2, 20]].concat(com, [[2, 0], [2, 0], [2, 0], [4, 0], [4, pos]])), nom);
      pos += l.length + nom.length + dat.length;
    });
    var tam = central.reduce(function (s, a) { return s + a.length; }, 0);
    var fin = cab(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, archivos.length], [2, archivos.length], [4, tam], [4, pos], [2, 0]]);
    return new Blob(partes.concat(central, [fin]), { type: "application/zip" });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function limpio(s) { return String(s || "").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 50) || "sin nombre"; }
  function pagina(t, cuerpo) { return '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' + esc(t) + "</title><style>body{font-family:Calibri,Arial,sans-serif;max-width:720px;margin:24px auto;padding:0 16px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 8px;text-align:left;vertical-align:top}img{max-width:320px;display:block}p{white-space:pre-wrap}</style></head><body><h1>" + esc(t) + "</h1>" + cuerpo + "</body></html>"; }
  async function descargar(g, D, b) {
    b.disabled = true; b.textContent = "Armando la carpeta…";
    try {
      var raiz = "Práctica - " + limpio(g.nombre) + "/", out = [], r = resumen(D);
      var csv = "﻿Fecha;Tramos;Horas;Estado;Revisó\n" + D.dias.slice().reverse().map(function (d) { var v = D.visados[d.fecha], m = minDia(d); return [d.fecha, textoDia(d), (m / 60).toFixed(2).replace(".", ","), v && v.min === m ? v.estado : "por aprobar", v ? v.por : ""].join(";"); }).join("\n");
      out.push([raiz + "00 - Resumen de horas.csv", csv]);
      var fl = D.fichas.filter(function (f) { return f.estado !== "borrador"; }).slice().reverse(), usados = {};
      for (var i = 0; i < fl.length; i++) {
        var f = fl[i], mes = f.fecha.slice(0, 7), base = f.fecha + " - " + limpio(f.titulo); usados[base] = (usados[base] || 0) + 1; if (usados[base] > 1) base += " (" + usados[base] + ")";
        var imgs = "";
        for (var j = 0; j < (f.fotos || []).length; j++) {
          var x = f.fotos[j], d = await foto(T.ctx.db, g.id, x.id); if (!d) throw new Error("foto");
          var nom = base + " - " + x.momento.toLowerCase() + " " + (j + 1) + ".jpg", bin = atob(d.split(",")[1]), u = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
          out.push([raiz + "02 - Fotos/" + mes + "/" + nom, u]); imgs += '<figure><img src="' + d + '" alt=""><figcaption>' + esc(x.momento + (x.pie ? " · " + x.pie : "")) + "</figcaption></figure>";
        }
        var tmp = el("div"); verFicha(tmp, f);
        var cuerpo = "<p>Fecha: " + esc(f.fecha) + " · Estado: " + esc(ESTF[f.estado]) + "</p>" + Array.prototype.map.call(tmp.children, function (n) { return "<p>" + Array.prototype.map.call(n.childNodes, function (h) { return esc(h.textContent); }).join(n.childNodes.length > 1 ? ": " : "") + "</p>"; }).join("") + imgs;
        out.push([raiz + "01 - Fichas/" + mes + "/" + base + ".html", pagina(f.titulo, cuerpo)]);
      }
      var n = coberturaPlan(D);
      var inf = "<h2>Horas</h2><p>Meta: " + r.meta + " h. Registradas: " + dur(r.reg) + ". Aprobadas: " + dur(r.ok) + ". Jornadas: " + r.dias + ".</p><h2>Tareas del plan de práctica</h2><table><tr><th>Tarea</th><th>Fichas</th></tr>" + PLAN.map(function (t, i) { return "<tr><td>" + (i + 1) + ". " + esc(t) + "</td><td>" + (NO_APLICA[i + 1] ? "No aplica en este campo" : n[i]) + "</td></tr>"; }).join("") + "</table><h2>Actividades</h2><table><tr><th>Fecha</th><th>Labor</th><th>Qué hice</th><th>Qué aprendí</th></tr>" + fl.map(function (f) { return "<tr><td>" + esc(f.fecha) + "</td><td>" + esc(f.titulo) + "</td><td>" + esc(f.hice) + "</td><td>" + esc(f.aprendi) + "</td></tr>"; }).join("") + "</table><h2>Análisis y conclusiones</h2><p>(Por redactar por el practicante.)</p>";
      out.push([raiz + "03 - Informe de práctica/Borrador de informe.doc", pagina("Borrador de informe de práctica - " + g.nombre, inf)]);
      var a = el("a"); a.href = URL.createObjectURL(zip(out)); a.download = "Practica " + limpio(g.nombre) + " " + hoy() + ".zip"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000);
      avisa("Carpeta descargada");
    } catch (e) { avisa("No se pudo armar la carpeta completa. Revisa la señal e intenta de nuevo."); }
    b.disabled = false; b.textContent = "Descargar carpeta de práctica (.zip)";
  }
  /* Asistencia completa de una cuenta en práctica (sin el tope de registros de la vista de equipo). */
  function dias(uid) { return T.D[uid] && T.D[uid].dias && T.D[uid].dias.length ? T.D[uid].dias : null; }

  window.PRACTICA = { iniciar: iniciar, tarjeta: tarjeta, dias: dias };
})();
