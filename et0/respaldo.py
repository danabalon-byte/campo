#!/usr/bin/env python3
"""ET0 de respaldo: guarda cada día la ET0 de El Tártaro (DMC, Putaendo), Tilama (CEAZA, Los Vilos) y Chillepín (CEAZA, Salamanca) y su promedio,
para estimar la de Chincolco mientras esa estación esté fuera de línea. Fuente: agrometeorologia.cl, json/<tmp>/items-ET.json.
Salida: et0/respaldo.csv (fecha,tartaro,tilama,chillepin,promedio); el promedio usa las estaciones con dato ese día (mínimo 2). Solo agrega o corrige días ya cerrados; nunca borra ni pisa con vacío."""
import csv, datetime, json, pathlib, re, sys, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent
UA = {"User-Agent": "Mozilla/5.0 (compatible; campo-et0-respaldo/1.0)"}
ESTACIONES = [("tartaro", "El Tártaro", "DMC"), ("tilama", "Tilama", "CEAZA"), ("chillepin", "Chillepín", "CEAZA")]
COLS = ["fecha", "tartaro", "tilama", "chillepin", "promedio"]

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.read().decode("utf-8")

def num(v):
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return x if 0 <= x < 30 else None

def main():
    destino = pathlib.Path(sys.argv[sys.argv.index("--destino") + 1]) if "--destino" in sys.argv else RAIZ / "respaldo.csv"
    html = get("https://agrometeorologia.cl/evapotranspiracion/")
    m = re.search(r'data-ts-map-tmp=["\']?(tmp_\d+)', html)
    if not m:
        sys.exit("No se encontró data-ts-map-tmp")
    lista = json.loads(get(f"https://agrometeorologia.cl/json/{m.group(1)}/items-ET.json"))
    hoy = (datetime.datetime.utcnow() - datetime.timedelta(hours=4)).date().isoformat()
    datos = {}
    for col, nombre, sigla in ESTACIONES:
        est = [s for s in lista if s.get("nombre") == nombre and s.get("institucion_sigla") == sigla]
        if len(est) != 1:
            sys.exit(f"Estación {nombre} no encontrada o ambigua ({len(est)})")
        for dia, v in (est[0].get("STACK-DAY") or {}).items():
            if re.fullmatch(r"\d{4}-\d\d-\d\d", dia) and dia < hoy and num((v or {}).get("ET-SUM")) is not None:
                datos.setdefault(dia, {})[col] = num(v["ET-SUM"])
    filas = {}
    if destino.exists():
        for r in csv.DictReader(open(destino, encoding="utf-8")):
            filas[r["fecha"]] = {c: r.get(c, "") or "" for c in COLS}
    nuevos = corregidos = 0
    for dia, v in sorted(datos.items()):
        fila = dict(filas.get(dia) or {c: "" for c in COLS}); fila["fecha"] = dia
        for col, _, _ in ESTACIONES:
            if col in v:
                fila[col] = "%g" % round(v[col], 2)
        vals = [float(fila[c]) for c, _, _ in ESTACIONES if fila[c] != ""]
        if len(vals) >= 2:
            fila["promedio"] = "%g" % round(sum(vals) / len(vals), 3)
        if dia not in filas:
            nuevos += 1
        elif fila != filas[dia]:
            corregidos += 1
        filas[dia] = fila
    with open(destino, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLS, lineterminator="\n")
        w.writeheader()
        for dia in sorted(filas):
            w.writerow(filas[dia])
    print(f"OK: {nuevos} día(s) nuevos, {corregidos} corregidos; último día {max(filas) if filas else '-'}; total {len(filas)}")

main()
