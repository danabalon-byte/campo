import json, math, re, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (compatible; campo-clima/1.0; diagnostico)"}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120) as r:
        return r.read().decode("utf-8")
tmp = re.search(r'data-ts-map-tmp=["\']?(tmp_\d+)', get("https://agrometeorologia.cl/evapotranspiracion/")).group(1)
base = f"https://agrometeorologia.cl/json/{tmp}/"
et = json.loads(get(base + "items-ET.json"))
try:
    rs = {s["id"]: s for s in json.loads(get(base + "items-resumen.json"))}
except Exception as e:
    rs = {}; print("sin resumen", e)
LAT, LON = -32.2225, -70.83167
def km(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))
fil = []
for s in et:
    try:
        d = km(LAT, LON, float(s["latitud"]), float(s["longitud"]))
    except Exception:
        continue
    fil.append((d, s))
fil.sort(key=lambda t: t[0])
print("TMP", tmp, "total", len(fil))
for d, s in fil[:25]:
    sd = s.get("STACK-DAY", {}) or {}
    dias = sorted(k for k in sd if re.fullmatch(r"\d{4}-\d\d-\d\d", k))
    ult = [(k[5:], (sd[k] or {}).get("ET-SUM")) for k in dias[-6:]]
    r = (rs.get(s["id"], {}).get("STACK-DAY", {}) or {})
    rd = sorted(k for k in r if re.fullmatch(r"\d{4}-\d\d-\d\d", k) and (r[k] or {}).get("TA-MAX"))
    print(f'{d:6.1f} km | {s["nombre"]} | {s.get("institucion_sigla")} | {s.get("comuna")} | {s.get("elevacion")} m | {s.get("status_name")} | ET: {ult} | ultimo TA-MAX: {rd[-1][5:] if rd else None}')
