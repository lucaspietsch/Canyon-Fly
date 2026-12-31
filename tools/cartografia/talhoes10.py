"""Forma, tamanho e direção dos talhões em recortes de 6 x 6 km a 10 m. Uso: python talhoes10.py PASTA_RECORTES SAIDA.json PASTA_PNG"""
import json, os, sys
import numpy as np
import rasterio
from PIL import Image
from pyproj import Transformer
from rasterio.features import shapes
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from scipy import ndimage
from shapely.geometry import shape
from camadas_s2 import estatistica, forma
from area import GEO, UTM

S = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'
LUGARES = {'Jacinto Machado, vale do rio': (-28.981, -49.735, 'JFP'), 'Turvo, planície do arroz': (-28.925, -49.655, 'JFP'), 'Praia Grande, planície': (-29.215, -49.905, 'JFN'),
           'Sombrio, planície': (-29.075, -49.665, 'JFN'), 'Cambará do Sul, sudoeste': (-29.12, -50.22, 'JEN')}
DATAS = {'20260304': 'S2B', '20260801': 'S2B', '20260925': 'S2C'}


def main():
    rec, saida, png = sys.argv[1:]
    r = {}
    with rasterio.open(os.path.join(rec, 'cobertura20.tif')) as cob, rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3'):
        for nome, (la, lo, q) in LUGARES.items():
            x, y = (round(v / 100) * 100 for v in Transformer.from_crs(GEO, UTM, always_xy=True).transform(lo, la))
            b = (x - 3000, y - 3000, x + 3000, y + 3000)
            borda = np.zeros((600, 600), 'f4')
            for d, sat in DATAS.items():
                v = []
                for banda in ('B02', 'B03', 'B04', 'B08'):
                    with rasterio.open(f'{S}22/{q[0]}/{q[1:]}/2026/{int(d[4:6])}/{sat}_22{q}_{d}_0_L2A/{banda}.tif') as o:
                        v.append(o.read(1, window=from_bounds(*b, o.transform), boundless=True).astype('f4'))
                for w in v[2:]:
                    w = np.log(np.maximum(w, 50))
                    borda = np.maximum(borda, np.hypot(ndimage.sobel(w, 0), ndimage.sobel(w, 1)) / 8)
                if d == '20260801':
                    f = (np.clip(np.stack(v[2::-1], -1) / 1600, 0, 1) ** .7 * 255).astype('u1')
                    Image.fromarray(f).save(os.path.join(png, nome.split(',')[0].replace(' ', '_') + '.png'))
            c = cob.read(1, window=from_bounds(*b, cob.transform)).repeat(2, 0).repeat(2, 1)
            lav = np.isin(c, (4, 5, 7))
            t = from_origin(b[0], b[3], 10, 10)
            l, n = ndimage.label(lav & (borda < .09))
            l[np.isin(l, np.where(np.bincount(l.ravel()) < 25)[0])] = 0
            dist, (li, co) = ndimage.distance_transform_edt(l == 0, return_indices=True)
            l = np.where(lav & (dist <= 1.5), l[li, co], 0).astype('int32')
            med = []
            for s, k in shapes(l, l > 0, transform=t):
                g = shape(s).buffer(0)
                if g.geom_type == 'Polygon' and g.area >= 5000:
                    L, w, az = forma(g)
                    med.append((g.area / 1e4, L, w, az, g.area / (L * w)))
            r[nome] = dict(centro=(la, lo), lavoura_pct=round(100 * float(lav.mean())), **estatistica(med))
            print(nome, r[nome], flush=True)
    json.dump(r, open(saida, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
