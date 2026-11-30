import json, re, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (compatible; campo-clima/1.0; diagnostico)"}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120) as r:
        return r.read().decode("utf-8")
tmp = re.search(r'data-ts-map-tmp=["\']?(tmp_\d+)', get("https://agrometeorologia.cl/evapotranspiracion/")).group(1)
base = f"https://agrometeorologia.cl/json/{tmp}/"
et = json.loads(get(base + "items-ET.json"))
for nom, sig in [("Liceo Agrícola Chincolco", "DMC"), ("El Tártaro", "DMC"), ("Tilama", "CEAZA")]:
    e = [s for s in et if s.get("nombre") == nom and s.get("institucion_sigla") == sig]
    print("\n==", nom, len(e))
    for s in e:
        print({k: v for k, v in s.items() if k != "STACK-DAY"}.get("id"), list(s.keys()))
        print(json.dumps(s.get("STACK-DAY"), ensure_ascii=False))
for ruta in ["historicos/ET/days.json", "historicos/et/days.json", "historicos/ETO/days.json"]:
    try:
        d = get(base + ruta); print("\nOK", ruta, len(d), d[:300])
    except Exception as ex:
        print("\nFALLA", ruta, ex)
