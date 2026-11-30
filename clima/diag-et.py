import json, re, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (compatible; campo-clima/1.0; diagnostico)"}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120) as r:
        return r.read().decode("utf-8")
html = get("https://agrometeorologia.cl/evapotranspiracion/")
tmp = re.search(r'data-ts-map-tmp=["\']?(tmp_\d+)', html).group(1)
base = f"https://agrometeorologia.cl/json/{tmp}/"
print("TMP", tmp)
for nom in ["items-ET.json", "items-resumen.json", "items-HELADAS.json"]:
    try:
        lst = json.loads(get(base + nom))
    except Exception as e:
        print("FALLA", nom, e); continue
    est = [s for s in lst if s.get("nombre") == "Liceo Agrícola Chincolco"]
    print("\n==", nom, "estaciones", len(lst), "coinciden", len(est))
    for s in est:
        o = {k: (v if not isinstance(v, dict) else dict(sorted(v.items())[-8:])) for k, v in s.items()}
        print(json.dumps(o, ensure_ascii=False)[:2500])
