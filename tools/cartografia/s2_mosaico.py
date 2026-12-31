"""Mosaico Sentinel-2 de um setor a 20 m, por Range (não baixa o quadro inteiro).
Uso: python s2_mosaico.py SETOR AAAAMMDD PASTA CENA [CENA...]   (CENA = nome da pasta no bucket)
Grava B02 B03 B04 B08 B11 SCL em um GeoTIFF UTM 22S. Reflectância = valor / 10000 (desvio já aplicado na origem)."""
import os, sys
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from area import UTM, grade

BANDAS = ['B02', 'B03', 'B04', 'B08', 'B11', 'SCL']
S = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'


def main():
    ident, data, pasta, cenas = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
    x0, y1, w, h = grade(ident, 20)
    saida = np.zeros((len(BANDAS), h, w), 'u2')
    env = dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES',
               GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3', VSI_CACHE='TRUE')
    with rasterio.Env(**env):
        for c in cenas:
            t = c.split('_')[1]
            for i, b in enumerate(BANDAS):
                u = f'{S}{t[:2]}/{t[2]}/{t[3:]}/{data[:4]}/{int(data[4:6])}/{c}/{b}.tif'
                with rasterio.open(u) as d:
                    e = d.bounds
                    a0, a1 = max(e.left, x0), min(e.right, x0 + w * 20)
                    b0, b1 = max(e.bottom, y1 - h * 20), min(e.top, y1)
                    if a0 >= a1 or b0 >= b1:
                        continue
                    n = int((a1 - a0) / 20), int((b1 - b0) / 20)
                    v = d.read(1, window=from_bounds(a0, b0, a1, b1, d.transform), out_shape=(n[1], n[0]),
                               resampling=Resampling.nearest if b == 'SCL' else Resampling.average)
                li, co = int((y1 - b1) / 20), int((a0 - x0) / 20)
                alvo = saida[i, li:li + n[1], co:co + n[0]]
                alvo[alvo == 0] = v[alvo == 0]
            print(c, flush=True)
    with rasterio.open(os.path.join(pasta, f's2_{data}.tif'), 'w', driver='GTiff', width=w, height=h, count=len(BANDAS),
                       dtype='uint16', crs=UTM, transform=from_origin(x0, y1, 20, 20), compress='deflate', predictor=2,
                       tiled=True) as o:
        o.write(saida)
        o.descriptions = BANDAS


if __name__ == '__main__':
    main()
