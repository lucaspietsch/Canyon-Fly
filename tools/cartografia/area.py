"""Geometria da área e dos setores (shapely, metros em UTM 22S). Usado por todos os scripts do setor."""
import json, os
import numpy as np
from pyproj import Transformer
from shapely.geometry import Polygon
from shapely.ops import transform

AQUI = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(os.path.join(AQUI, 'setores.json')))
UTM, GEO = 'EPSG:32722', 'EPSG:4326'
_p = Transformer.from_crs(GEO, UTM, always_xy=True).transform
_g = Transformer.from_crs(UTM, GEO, always_xy=True).transform
para_utm = lambda g: transform(_p, g)
para_geo = lambda g: transform(_g, g)


def poligono():
    return para_utm(Polygon([(lo, la) for _, la, lo in CFG['vertices']]).segmentize(.02))


def setor(ident, mar=None):
    """Setor cortado pela área (polígono + margem + faixa de mar, se a geometria do mar for dada), em UTM."""
    s = next(s for s in CFG['setores'] if s['id'] == ident)
    ret = para_utm(Polygon([(lo, la) for la, lo in s['poligono']]).segmentize(.02))
    a = poligono().buffer(CFG['margem_km'] * 1000)
    return ret.intersection(a if mar is None else a.union(mar))


def grade(ident, passo, folga=0):
    """Grade UTM (x0, y1, largura, altura) alinhada ao passo, cobrindo o setor + faixa de mar."""
    x0, y0, x1, y1 = setor(ident).buffer(folga).bounds
    x0, y0 = np.floor(np.array([x0, y0]) / 100) * 100
    x1, y1 = np.ceil(np.array([x1, y1]) / 100) * 100
    return x0, y1, int((x1 - x0) / passo), int((y1 - y0) / passo)
