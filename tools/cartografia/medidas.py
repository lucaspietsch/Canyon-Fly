"""Cores por estação, vizinhança entre ambientes e perfil oeste-leste, medidos nos recortes do setor.
Uso: python medidas.py SETOR PASTA_IBGE PASTA_RECORTES SAIDA.json"""
import json, os, sys
import numpy as np
import rasterio
from rasterio.features import rasterize
from scipy import ndimage
from shapely.geometry import Point
import area
import camadas_ibge as ib
from cobertura_s2 import CLASSES, DATAS, abrir


def hexa(rgb, ganho=1):
    """Reflectância linear em cor sRGB. ganho 1 = cor real do material; 3 = clareada, para enxergar."""
    v = np.clip(np.array(rgb) * ganho, 0, 1)
    v = np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)
    return '#%02x%02x%02x' % tuple(int(round(x * 255)) for x in v)


def main():
    ident, ib.IBGE, rec, saida = sys.argv[1:]
    ib.CAIXA = tuple(float(x) for x in area.para_geo(area.setor(ident).buffer(12000)).bounds)
    c, perfil = abrir(os.path.join(rec, 'cobertura20.tif'))
    c, t = c[0], perfil['transform']
    alt = abrir(os.path.join(rec, 'dem30.tif'), perfil)
    G = json.load(open(os.path.join(rec, 'area_utm.json')))
    mar = ndimage.binary_erosion(rasterize([G['faixa_mar']], c.shape, transform=t).astype(bool), iterations=50)
    fito = {k: rasterize([g for p, g in ib.ler(os.path.join(ib.IBGE, 'vege_area/vege_area.shp')) if p['cd_fito'] == k], c.shape, transform=t).astype(bool) for k in 'DM'}
    # núcleo de cada ambiente: longe 40 m da borda, para não misturar cores
    nuc = lambda m: ndimage.binary_erosion(m, iterations=2)
    amb = {'Campo do planalto': nuc((c == 10) & (alt > 850)), 'Pastagem da planície': nuc((c == 10) & (alt < 100)), 'Mata ombrófila densa (encosta)': nuc((c == 8) & fito['D']),
           'Mata do planalto': nuc((c == 8) & (alt > 850)), 'Silvicultura provável': nuc(c == 9), 'Arroz provável': nuc(c == 4), 'Outra lavoura (planície)': nuc((c == 5) & (alt < 160)),
           'Lavoura do planalto': nuc((c == 5) & (alt > 600)), 'Pasto ou lavoura de inverno': nuc(c == 7), 'Corte raso ou solo': nuc(c == 6), 'Campo úmido ou banhado': nuc(c == 11),
           'Praia e duna': ndimage.binary_erosion(c == 3), 'Cidade': nuc(c == 2), 'Lagoas e rios': nuc(c == 1), 'Mar (mais de 1 km da costa)': mar}
    r = {'cores': {k: {'pixels': int(m.sum())} for k, m in amb.items()}}
    for d in DATAS:
        with rasterio.open(os.path.join(rec, f's2_{d}.tif')) as o:
            a = o.read((3, 2, 1, 6))
        ok = (a[0] > 0) & ~np.isin(a[3], (3, 8, 9, 10))                 # tira sombra de nuvem, nuvem e cirro (SCL)
        for k, m in amb.items():
            v = np.median(a[:3, m & ok], 1) / 1e4
            r['cores'][k][d] = dict(refletancia=[round(float(x), 3) for x in v], cor=hexa(v), clareada=hexa(v, 3))
    # comprimento de borda entre pares
    b = np.zeros((12, 12))
    for p, q in ((c[:, 1:], c[:, :-1]), (c[1:], c[:-1])):
        m = p != q
        np.add.at(b, (p[m], q[m]), 1)
    b += b.T
    r['bordas_pct'] = {CLASSES[i][0]: {CLASSES[int(j)][0]: round(100 * b[i, j] / b[i].sum()) for j in np.argsort(-b[i])[:4]} for i in range(1, 12)}
    r['altitude_por_classe'] = {CLASSES[i][0]: [round(float(x)) for x in np.percentile(alt[c == i], (10, 50, 90))] for i in range(1, 12)}
    # perfil na latitude do Itaimbezinho: a cada 5 km, altitude mediana e classe dominante
    y = area.para_utm(Point(-50.085, -29.16)).y
    li = int((t.f - y) / 20)
    perf = []
    for x in range(0, c.shape[1] - 250, 250):
        w = np.s_[li - 25:li + 25, x:x + 250]
        n = np.bincount(c[w].ravel(), minlength=12)
        perf.append(dict(km=round(x * .02), alt_mediana=round(float(np.median(alt[w]))), classes=[CLASSES[int(i)][0] + f' {100 * n[i] // n.sum()}%' for i in np.argsort(-n)[:2] if n[i]]))
    r['perfil'] = perf
    json.dump(r, open(saida, 'w'), ensure_ascii=False, indent=1)
    for k, v in r['cores'].items():
        print(k, v['pixels'], *(v[d]['cor'] + '/' + v[d]['clareada'] for d in DATAS))
    print(json.dumps({k: r[k] for k in ('bordas_pct', 'altitude_por_classe', 'perfil')}, ensure_ascii=False))


if __name__ == '__main__':
    main()
