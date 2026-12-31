"""Cobertura do solo do setor a 20 m, por regras sobre 4 cenas Sentinel-2 de estações diferentes.
Provisória: entra no lugar do MapBiomas enquanto o download oficial estiver indisponível.
Uso: python cobertura_s2.py PASTA_RECORTES PASTA_GEOJSON PREFIXO   -> cobertura20.tif (códigos em CLASSES)

Limiares lidos em amostras fotointerpretadas (medianas em docs/cartografia/s01-piloto-canions/RELATORIO.md)."""
import json, os, sys
import numpy as np
import rasterio
from rasterio.features import rasterize
from rasterio.warp import Resampling, reproject
from scipy import ndimage
import area
from shapely.geometry import shape

DATAS = ['20260304', '20260428', '20260801', '20260925']      # verão, outono, inverno, primavera
CLASSES = {0: ('mar ou fora', '#a9cbe0'), 1: ('água doce', '#3f7fc4'), 2: ('área urbana', '#c0392b'), 3: ('praia ou duna', '#f7e3a1'),
           4: ('arroz irrigado provável', '#7ad0c0'), 5: ('outra lavoura temporária', '#e8a33d'), 6: ('solo exposto ou corte raso', '#b98a6a'),
           7: ('pasto ou lavoura de inverno', '#b7d94c'), 8: ('floresta', '#1f6b3a'), 9: ('silvicultura provável', '#6b3f7a'),
           10: ('campo ou pastagem', '#dccb8a'), 11: ('campo úmido ou banhado provável', '#6fa39a')}


# Amostras do planalto (linha0, linha1, coluna0, coluna1 na grade de 20 m), lidas na composição infravermelha de
# 04/03/2026: plantio aparece vermelho-escuro, liso e de borda reta; mata nativa aparece alaranjada e rugosa.
PLANTIO = [(1275, 1325, 850, 900), (1460, 1482, 1003, 1018), (1440, 1465, 905, 930), (1545, 1560, 1045, 1066), (1489, 1520, 1090, 1130),
           (1354, 1385, 1100, 1130), (155, 180, 1320, 1347), (215, 235, 1210, 1245), (160, 185, 1115, 1140), (460, 478, 1035, 1062), (355, 375, 1010, 1025)]
NATIVA = [(1505, 1519, 816, 841), (1570, 1588, 816, 830), (1424, 1434, 1066, 1081), (305, 340, 1100, 1150), (360, 385, 1115, 1175), (200, 225, 965, 1000),
          (1279, 1294, 1106, 1120)]


def separar_plantio(nir, sw, flo):
    """Discriminante linear (Fisher) entre plantio e mata nativa; suaviza dentro da floresta para tirar o ruído de copa."""
    w = ndimage.gaussian_filter(flo.astype('f4'), 1.5) + 1e-6
    f = np.stack([ndimage.gaussian_filter(np.log(np.maximum(b, .005)) * flo, 1.5) / w for b in (*nir, *sw)])
    am = [np.hstack([f[:, a:b, c:d][:, flo[a:b, c:d]] for a, b, c, d in L]) for L in (PLANTIO, NATIVA)]
    m1, m0 = (x.mean(1) for x in am)
    v = np.linalg.solve(sum(np.cov(x) for x in am) + np.eye(len(f)) * 1e-5, m1 - m0)
    k = v @ (m1 + m0) / 2
    print('amostras plantio/nativa bem separadas:', *(f'{100 * np.mean((v @ x > k) == e):.1f}%' for x, e in zip(am, (True, False))))
    return np.tensordot(v, f, 1) > k


def abrir(p, modelo=None, r=Resampling.bilinear):
    with rasterio.open(p) as d:
        if modelo is None:
            return d.read(), d.profile
        o = np.zeros((modelo['height'], modelo['width']), 'f4')
        reproject(rasterio.band(d, 1), o, dst_transform=modelo['transform'], dst_crs=modelo['crs'], resampling=r)
        return o


def limpar(m, minimo):
    """Tira manchas e furos menores que `minimo` pixels."""
    for inv in (False, True):
        a = ~m if inv else m
        l, n = ndimage.label(a)
        peq = np.bincount(l.ravel()) < minimo
        peq[0] = False
        m = m ^ peq[l]
    return m


def main():
    rec, gj, pre = sys.argv[1:]
    nd, mn, nir, sw = [], [], [], []
    for k in DATAS:
        a, perfil = abrir(os.path.join(rec, f's2_{k}.tif'))
        g, r, n, s = (a[i].astype('f4') / 1e4 for i in (1, 2, 3, 4))
        nd.append((n - r) / np.maximum(n + r, 1e-4)); mn.append((g - s) / np.maximum(g + s, 1e-4)); nir.append(n); sw.append(s)
        azul = a[0] / 1e4
    nd, mn, nir, sw = map(np.stack, (nd, mn, nir, sw))
    t, hw = perfil['transform'], nd.shape[1:]
    alt = abrir(os.path.join(rec, 'dem30.tif'), perfil)
    wbm = abrir(os.path.join(rec, 'wbm30.tif'), perfil, Resampling.nearest)
    gy, gx = np.gradient(ndimage.gaussian_filter(alt, 1), 20)
    decl = np.degrees(np.arctan(np.hypot(gx, gy)))
    G = json.load(open(os.path.join(rec, 'area_utm.json')))
    terra = rasterize([G['terra']], hw, transform=t).astype(bool)
    fc = json.load(open(os.path.join(gj, f'{pre}_01-cidades.geojson')))['features']
    urb = rasterize([area.para_utm(shape(f['geometry'])) for f in fc if f['properties']['tipo'] == 'mancha urbana'
                     and f['properties']['densidade'] != 'Loteamento vazio'], hw, transform=t).astype(bool)
    ndm, swm, nirm = np.median(nd, 0), np.median(sw, 0), np.median(nir, 0)
    dcosta = ndimage.distance_transform_edt(wbm != 1) * 20

    c = np.full(hw, 10, 'u1')
    c[(swm < .20) & (alt < 20) & (nd.min(0) < .72) & (ndm < .84)] = 11
    c[(nd[2] > .75) & (nd[2] > nd[0] + .05) & (swm > .13)] = 7
    lav = (np.minimum(nd[0], np.minimum(nd[1], nd[3])) < .35) & (nd.max(0) > .5)
    c[limpar(lav & ((alt < 300) | (np.sort(nd, 0)[0] < .30)), 20)] = 5
    seco = limpar((nd.max(0) < .52) & (swm > .15), 20)
    c[seco] = np.where(alt[seco] < 160, 5, 6)     # na planície é lavoura em pousio; no planalto, solo ou corte raso
    flo = (ndm > .76) & (swm < .185) & (np.sort(nd, 0)[1] > .68)
    flo = limpar(flo, 8)
    c[flo] = 8
    pin = limpar(flo & (alt > 650) & (decl < 22) & separar_plantio(nir, sw, flo), 40) & flo
    c[pin] = 9
    arroz = (alt < 160) & (decl < 5) & (((mn[3] > -.15) & (nd[3] < .45)) | ((mn[2] > -.12) & (nd[2] < .4))) & (nd[:2].max(0) > .3)
    c[limpar(arroz, 25) & ~flo] = 4
    # talhões com estação seca no quadro: vizinhança dominada por lavoura
    dom = ndimage.uniform_filter(np.isin(c, (4, 5)).astype('f4'), 15)
    arr = ndimage.uniform_filter((c == 4).astype('f4'), 25)
    c[(c == 5) & (alt < 160) & (decl < 5) & (arr > .5 * dom) & (arr > .3)] = 4
    c[(nd.max(0) < .30) & (dcosta < 4000) & (np.median(mn, 0) < 0) & (alt < 40)] = 3
    c[urb & ~limpar(flo, 60)] = 2
    c[(nd.max(0) < .30) & (dcosta < 260) & (np.median(mn, 0) < 0) & (azul > .07)] = 3      # praia em frente às cidades
    c[(wbm == 2) | (wbm == 3) | (((mn > 0) & (nd < .25)).sum(0) >= 3) & (alt < 1300) & (decl < 8)] = 1
    # filtro de maioria 3x3, sem mexer em água e cidade
    voto = np.stack([ndimage.uniform_filter((c == k).astype('f4'), 3) for k in range(12)]).argmax(0).astype('u1')
    c = np.where(np.isin(c, (1, 2)), c, voto)
    c[~terra] = 0
    c[~terra & np.isin(wbm, (2, 3)) & rasterize([G['setor']], hw, transform=t).astype(bool)] = 1
    perfil.update(count=1, dtype='uint8', compress='deflate', nodata=None)
    perfil.pop('predictor', None)
    with rasterio.open(os.path.join(rec, 'cobertura20.tif'), 'w', **perfil) as o:
        o.write(c, 1)
    tot = (c > 0).sum()
    for k, (n, _) in CLASSES.items():
        if k:
            print(f'{n}: {(c == k).sum() * 4e-4:.0f} km2 ({100 * (c == k).sum() / tot:.1f}%)')


if __name__ == '__main__':
    main()
