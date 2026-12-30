#!/usr/bin/env python3
"""Máscara de cobertura do Cânion Fortaleza: mata, campo, rocha, solo/estrada (10 m).

Fontes: ESA WorldCover 2021 v200 (CC BY 4.0) para mata e campo; inclinação do Copernicus GLO-30 para a rocha dos paredões
(sombra ou musgo de parede não vira mata); a rota da estrada do jogo para o solo.
  1. python3 tools/topografo/gera_mascara.py --bruto PASTA   recria data/mascaras/fortaleza-base.* (PASTA com ESA_WorldCover_..._S30W051_Map.tif e Copernicus_..._S30_00_W050_00_DEM.tif)
  2. python3 tools/topografo/gera_mascara.py                 aplica data/mascaras/correcao-fortaleza.json e grava t3d/src/mundo/dados/mascara-fortaleza.js
Correção manual: em correcao-fortaleza.json, { "nome", "classe": "mata|campo|rocha|solo", "pontos": [[lat, lon], ...] }; o último polígono vale sobre os anteriores e sobre a fonte.
"""
import base64, json, math, os, re, sys, zlib
import numpy as np
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(R, "data", "mascaras"); CLASSES = ["mata", "campo", "rocha", "solo"]
REF = (-29.06593937, -49.96361203); ROT = 1.14838; ESC = 2.92723; RT = 6371008.8                    # iguais a KML em mundo/config.js
X0, X1, Z0, Z1 = -15200, 13000, -12600, 5200                                                         # janela do Fortaleza (u)
PAREDE_GRAUS, ROCHA_CAMPO_GRAUS, MIN_PIXELS = 57, 42, 3                                              # acima disto é parede (mesmo que o mapa diga mata) · campo íngreme · manchas menores que isto são ruído

def lat_lon(x, z):
    d = math.hypot(x, z) / ESC; a = math.atan2(z, x) + ROT
    return REF[0] + math.degrees(math.cos(a) * d / RT), REF[1] + math.degrees(math.sin(a) * d / (RT * math.cos(math.radians(REF[0]))))

def componentes(m):
    """rótulo das manchas (vizinhança de 8) e tamanho de cada uma"""
    h, w = m.shape; r = np.zeros(m.shape, int); tam = [0]
    for j, i in zip(*np.nonzero(m)):
        if r[j, i]: continue
        n = len(tam); f = [(j, i)]; r[j, i] = n; q = 0
        while f:
            a, b = f.pop(); q += 1
            for c in range(max(0, a - 1), min(h, a + 2)):
                for d in range(max(0, b - 1), min(w, b + 2)):
                    if m[c, d] and not r[c, d]: r[c, d] = n; f.append((c, d))
        tam.append(q)
    return r, np.array(tam)

def bruto(pasta):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from tif import Tif
    acha = lambda p: next(os.path.join(pasta, f) for f in sorted(os.listdir(pasta)) if re.search(p, f, re.I) and f.endswith(".tif"))
    c = [lat_lon(x, z) for x in (X0, X1) for z in (Z0, Z1)]; cx = (max(p[0] for p in c), min(p[0] for p in c), min(p[1] for p in c), max(p[1] for p in c))
    W, C = Tif(acha("worldcover|^wc")), Tif(acha("copernicus|^cop")); w, la, lo = W.recorte(*cx); a, ca, co = C.recorte(cx[0] + .001, cx[1] - .001, max(-50, cx[2] - .001), cx[3] + .001)
    k = math.cos(math.radians(REF[0])) * 111195; gy, gx = np.gradient(a, C.dlat * 111195, C.dlon * k); incl = np.degrees(np.arctan(np.hypot(gx, gy)))
    j = np.clip(np.rint((ca - (la - np.arange(w.shape[0]) * W.dlat)) / C.dlat).astype(int), 0, a.shape[0] - 1); i = np.clip(np.rint((lo + np.arange(w.shape[1]) * W.dlon - co) / C.dlon).astype(int), 0, a.shape[1] - 1); s = incl[np.ix_(j, i)]; s[:, lo + np.arange(w.shape[1]) * W.dlon < co] = 0          # a oeste de -50 não há Copernicus na área: planalto sem paredes
    m = np.full(w.shape, 1, "u1"); m[w == 10] = 0; r, t = componentes(m == 0); m[(m == 0) & (t[r] < MIN_PIXELS)] = 1
    m[(s > PAREDE_GRAUS) | ((s > ROCHA_CAMPO_GRAUS) & (m == 1))] = 2; m[(w == 50) | ((w == 60) & (s < 20))] = 3; m[(w == 60) & (s >= 20)] = 2
    open(os.path.join(D, "fortaleza-base.bin"), "wb").write(zlib.compress(m.tobytes(), 9))
    json.dump({"nx": m.shape[1], "nz": m.shape[0], "lat0": la, "lon0": lo, "dlat": W.dlat, "dlon": W.dlon, "classes": CLASSES, "formato": "zlib, uint8, linha 0 = norte", "fonte": "ESA WorldCover 2021 v200 (CC BY 4.0) + inclinação do Copernicus GLO-30"}, open(os.path.join(D, "fortaleza-base.json"), "w"), ensure_ascii=False, indent=1)

def pinta(m, g, pts, v):
    """polígono em lat/lon (par-ímpar), testado no centro do pixel"""
    P = [((lo - g["lon0"]) / g["dlon"], (g["lat0"] - la) / g["dlat"]) for la, lo in pts]
    j0, j1 = max(0, math.floor(min(p[1] for p in P))), min(g["nz"] - 1, math.ceil(max(p[1] for p in P)))
    for j in range(j0, j1 + 1):
        x = sorted(a[0] + (b[0] - a[0]) * (j - a[1]) / (b[1] - a[1]) for a, b in zip(P, P[1:] + P[:1]) if (a[1] > j) != (b[1] > j))
        for a, b in zip(x[::2], x[1::2]): m[j, max(0, math.ceil(a)):max(0, math.floor(b) + 1)] = v

def principal():
    g = json.load(open(os.path.join(D, "fortaleza-base.json"))); m = np.frombuffer(zlib.decompress(open(os.path.join(D, "fortaleza-base.bin"), "rb").read()), "u1").reshape(g["nz"], g["nx"]).copy()
    rota = json.loads(re.search(r"ROTA_VERTICE = (\[\[.*?\]\]);", open(os.path.join(R, "t3d/src/mundo/dados/vertice-fortaleza.js")).read(), re.S).group(1))
    for a, b in zip(rota, rota[1:]):                                                                 # estrada: faixa de 12 m
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 8))
        for k in range(n):
            for ox in (-12, 0, 12):
                for oz in (-12, 0, 12):
                    la, lo = lat_lon(a[0] + (b[0] - a[0]) * k / n + ox, a[1] + (b[1] - a[1]) * k / n + oz); j, i = round((g["lat0"] - la) / g["dlat"]), round((lo - g["lon0"]) / g["dlon"])
                    if 0 <= j < g["nz"] and 0 <= i < g["nx"]: m[j, i] = 3
    cor = json.load(open(os.path.join(D, "correcao-fortaleza.json")))["poligonos"]
    for q in cor: pinta(m, g, q["pontos"], CLASSES.index(q["classe"]))
    f = m.ravel(); c = np.flatnonzero(np.r_[True, f[1:] != f[:-1]]); o = bytearray()
    for v, n in zip(f[c], np.diff(np.r_[c, f.size])):                                                 # corridas: (tamanho << 2 | classe) em varint
        k = int(n) << 2 | int(v)
        while k > 127: o.append(k & 127 | 128); k >>= 7
        o.append(k)
    js = "/* GERADO por tools/topografo/gera_mascara.py — não edite à mão: corrija em data/mascaras/correcao-fortaleza.json e rode o script.\n   Fonte: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0; adaptado. */\n"
    js += "export const MASCARA_FORTALEZA = " + json.dumps({k: g[k] for k in ("nx", "nz", "lat0", "lon0", "dlat", "dlon", "classes")}) + ";\nexport const MASCARA_FORTALEZA_B64 = \"" + base64.b64encode(bytes(o)).decode() + "\";\n"
    open(os.path.join(R, "t3d/src/mundo/dados/mascara-fortaleza.js"), "w").write(js)
    print({n: round(float((m == k).mean() * 100), 1) for k, n in enumerate(CLASSES)}, "correções:", len(cor), len(js) // 1024, "KB")

if __name__ == "__main__":
    if "--bruto" in sys.argv: bruto(sys.argv[sys.argv.index("--bruto") + 1])
    principal()
