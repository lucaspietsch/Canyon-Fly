#!/usr/bin/env python3
"""Gera t3d/src/mundo/dados/relevo-fortaleza.js: altitudes reais do Cânion Fortaleza na grade do jogo.

Fonte da verdade: data/terrain (SRTM 30 m, WGS84 lat/lon, altitude ortométrica EGM96).
A leste da cobertura do SRTM do projeto entra data/terrain/fortaleza-leste (Copernicus GLO-30), com emenda suave.
Uso:  python3 tools/gera_relevo_fortaleza.py [--copernicus PASTA_COM_TIF]   (a opção só recria o recorte do leste; precisa de rasterio)
"""
import array, base64, json, math, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(R, "data", "terrain")
REF = (-29.06593937, -49.96361203); ROT = 1.14838; ESC = 2.92723; RT = 6371008.8   # iguais a KML.ref / rotacao / escala em mundo/config.js
X0, X1, Z0, Z1, P = -15200, 13000, -12600, 5200, 100                                # janela e passo em unidades do jogo (100 u = 34 m, a resolução do DEM)

def lat_lon(x, z):
    d = math.hypot(x, z) / ESC; a = math.atan2(z, x) + ROT
    return REF[0] + math.degrees(math.cos(a) * d / RT), REF[1] + math.degrees(math.sin(a) * d / (RT * math.cos(math.radians(REF[0]))))

def le(nome):
    m = json.load(open(os.path.join(D, nome + ".json"))); g = array.array("h"); g.frombytes(open(os.path.join(D, nome + ".bin"), "rb").read()[: m["nx"] * m["nz"] * 2]); return m, g

def amostra(mg, la, lo):
    m, g = mg; i = (lo - m["lon0"]) / m["dlon"]; j = (m["lat0"] - la) / m["dlat"]
    i = min(max(i, 0), m["nx"] - 1.001); j = min(max(j, 0), m["nz"] - 1.001); a, b = int(i), int(j); f, h = i - a, j - b; k = b * m["nx"] + a; n = m["nx"]
    return ((g[k] * (1 - f) + g[k + 1] * f) * (1 - h) + (g[k + n] * (1 - f) + g[k + n + 1] * f) * h) / m["escala"]

def folga(m, la, lo):                                    # distância (m) até a beira da cobertura; negativa = fora
    s = m["lat0"] - (m["nz"] - 1) * m["dlat"]; e = m["lon0"] + (m["nx"] - 1) * m["dlon"]; c = math.cos(math.radians(la)) * 111195
    return min((la - s) * 111195, (m["lat0"] - la) * 111195, (lo - m["lon0"]) * c, (e - lo) * c)

def recria_leste(pasta):
    import rasterio
    cantos = [lat_lon(x, z) for x in (X0, X1) for z in (Z0, Z1)]
    la0, la1 = max(c[0] for c in cantos) + .002, min(c[0] for c in cantos) - .002; lo0, lo1 = -49.945, max(c[1] for c in cantos) + .002
    dl = 1 / 3600; nx, nz = int((lo1 - lo0) / dl) + 1, int((la0 - la1) / dl) + 1; T = []
    for f in sorted(os.listdir(pasta)):
        if f.endswith(".tif") and os.path.getsize(os.path.join(pasta, f)) > 1e5: r = rasterio.open(os.path.join(pasta, f)); T.append((r, r.read(1)))
    g = array.array("h")
    for j in range(nz):
        for i in range(nx):
            la, lo = la0 - j * dl, lo0 + i * dl; v = 0
            for r, a in T:
                b = r.bounds
                if b.left <= lo < b.right and b.bottom < la <= b.top: y, x = r.index(lo, la); v = float(a[min(y, a.shape[0] - 1), min(x, a.shape[1] - 1)]); break
            g.append(round(v * 10))
    json.dump({"lat0": la0, "lon0": lo0, "dlat": dl, "dlon": dl, "nx": nx, "nz": nz, "escala": 10, "min": min(g) / 10, "max": max(g) / 10, "fonte": "Copernicus DEM GLO-30", "nota": "só completa a leste a janela do Fortaleza; linha 0 = norte"}, open(os.path.join(D, "fortaleza-leste.json"), "w"), ensure_ascii=False, indent=1)
    open(os.path.join(D, "fortaleza-leste.bin"), "wb").write(g.tobytes())

if __name__ == "__main__":
    if "--copernicus" in sys.argv: recria_leste(sys.argv[sys.argv.index("--copernicus") + 1])
    base, leste = le("elevacao"), le("fortaleza-leste"); nx, nz = (X1 - X0) // P + 1, (Z1 - Z0) // P + 1; g = array.array("h"); fora = 0
    for j in range(nz):
        for i in range(nx):
            la, lo = lat_lon(X0 + i * P, Z0 + j * P); f = folga(base[0], la, lo); k = min(1, max(0, f / 500)); k = k * k * (3 - 2 * k)
            if k < 1 and folga(leste[0], la, lo) < 0: k = 1; fora += f < 0
            g.append(round(10 * ((amostra(base, la, lo) * k if k else 0) + (amostra(leste, la, lo) * (1 - k) if k < 1 else 0))))
    js = "/* GERADO por tools/gera_relevo_fortaleza.py a partir de data/terrain — não edite à mão.\n   Altitude (decímetros, int16 em base64) nos nós de uma grade em coordenadas do jogo. Linha a linha: z cresce, x cresce. */\n"
    js += "export const RELEVO_FORTALEZA = " + json.dumps({"x0": X0, "z0": Z0, "passo": P, "nx": nx, "nz": nz, "escala": 10}) + ";\nexport const RELEVO_FORTALEZA_B64 = \"" + base64.b64encode(g.tobytes()).decode() + "\";\n"
    open(os.path.join(R, "t3d", "src", "mundo", "dados", "relevo-fortaleza.js"), "w").write(js); print(nx, nz, "min", min(g) / 10, "max", max(g) / 10, "nós sem cobertura:", fora, len(js) // 1024, "KB")
