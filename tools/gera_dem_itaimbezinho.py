#!/usr/bin/env python3
"""Recorta data/terrain/itaimbezinho-30m (Copernicus GLO-30) para o Cânion Itaimbezinho.

O DEM regional dali tem 60 m, grosso demais para um cânion com 200 a 600 m de largura. Nas beiradas do recorte (600 m)
o valor passa aos poucos para o DEM regional, sem degrau.   Uso: python3 tools/gera_dem_itaimbezinho.py PASTA_COM_TIF  (precisa de rasterio)
"""
import array, json, math, os, sys
import rasterio
from gera_relevo_fortaleza import D, amostra, le
LA0, LA1, LO0, LO1, DL, FAIXA = -29.142, -29.236, -50.122, -50.042, 1 / 3600, 600
base = le("fortaleza-itaimbezinho"); nx, nz = round((LO1 - LO0) / DL) + 1, round((LA0 - LA1) / DL) + 1
r = rasterio.open(os.path.join(sys.argv[1], "Copernicus_DSM_COG_10_S30_00_W051_00_DEM.tif")); a = r.read(1); g = array.array("h"); inv = ~r.transform
def cop(la, lo):
    c, l = inv * (lo, la); c -= .5; l -= .5; i, j = int(c), int(l); f, h = c - i, l - j
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - h) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * h
for j in range(nz):
    for i in range(nx):
        la, lo = LA0 - j * DL, LO0 + i * DL; m = min(min(j, nz - 1 - j) * DL * 111195, min(i, nx - 1 - i) * DL * 111195 * math.cos(math.radians(la)))
        k = min(1, m / FAIXA); k = k * k * (3 - 2 * k); g.append(round(10 * (float(cop(la, lo)) * k + amostra(base, la, lo) * (1 - k))))
json.dump({"lat0": LA0, "lon0": LO0, "dlat": DL, "dlon": DL, "nx": nx, "nz": nz, "escala": 10, "min": min(g) / 10, "max": max(g) / 10, "fonte": "Copernicus DEM GLO-30", "nota": "linha 0 = norte; beiradas emendadas com fortaleza-itaimbezinho"}, open(os.path.join(D, "itaimbezinho-30m.json"), "w"))
open(os.path.join(D, "itaimbezinho-30m.bin"), "wb").write(g.tobytes()); print(nx, nz, min(g) / 10, max(g) / 10)
