"""Recorte do Copernicus GLO-30 e da sua máscara de água para um setor, por Range. Altitude inalterada (m, EGM2008).
Uso: python dem_recorte.py SETOR PASTA   -> dem30.tif e wbm30.tif em UTM 22S, 30 m (bilinear / vizinho)"""
import os, sys
import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from area import GEO, UTM, grade
from pyproj import Transformer

B = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/'


def main():
    ident, pasta = sys.argv[1:]
    x0, y1, w, h = grade(ident, 30, 600)
    t = from_origin(x0, y1, 30, 30)
    lo, la = Transformer.from_crs(UTM, GEO, always_xy=True).transform([x0, x0 + w * 30] * 2, [y1, y1, y1 - h * 30, y1 - h * 30])
    dem, agua = np.zeros((h, w), 'f4'), np.ones((h, w), 'u1')
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='5'):
        for s in range(int(np.ceil(-max(la))), int(np.ceil(-min(la))) + 1):
            for o in range(int(np.ceil(-max(lo))), int(np.ceil(-min(lo))) + 1):
                n = f'Copernicus_DSM_COG_10_S{s:02}_00_W{o:03}_00'
                for alvo, arq, r in ((dem, 'DEM', Resampling.bilinear), (agua, 'AUXFILES/WBM', Resampling.nearest)):
                    u = f'{B}{n}_DEM/' + (f'{n}_DEM.tif' if arq == 'DEM' else f'AUXFILES/{n}_WBM.tif')
                    try:
                        with rasterio.open(u) as d:
                            tmp = np.full((h, w), -9999, 'f4')
                            reproject(rasterio.band(d, 1), tmp, dst_transform=t, dst_crs=UTM, dst_nodata=-9999, resampling=r)
                    except rasterio.errors.RasterioIOError as e:   # célula só de mar não existe
                        print('sem célula', n, arq, e)
                        continue
                    alvo[tmp > -9000] = tmp[tmp > -9000]
                print(n, flush=True)
    for a, f in ((dem, 'dem30.tif'), (agua, 'wbm30.tif')):
        with rasterio.open(os.path.join(pasta, f), 'w', driver='GTiff', width=w, height=h, count=1, dtype=a.dtype, crs=UTM,
                           transform=t, compress='deflate', tiled=True) as d:
            d.write(a, 1)
    print('altitude', dem.min(), dem.max())


if __name__ == '__main__':
    main()
