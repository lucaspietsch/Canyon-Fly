"""Conferência às cegas da cobertura contra uma cena Sentinel-2 que não participou da classificação.
1) python conferencia.py sortear PASTA_RECORTES SEED PASTA_SAIDA AAAAMMDD CENA...  -> pontos.json (com a classe, não abrir antes de julgar)
   e folhas PNG numeradas SEM a classe: cor natural 10 m à esquerda, infravermelho 20 m à direita, 1,2 km de lado.
2) quem confere escreve leitura.json {"1": "floresta", ...} olhando só as folhas.
3) python conferencia.py comparar PASTA_SAIDA -> tabela em Markdown."""
import json, os, sys
import numpy as np
from cobertura_s2 import CLASSES

N = {1: 4, 2: 4, 3: 3, 4: 5, 5: 5, 6: 3, 7: 3, 8: 6, 9: 5, 10: 6, 11: 4}      # estratos, 48 pontos
# grupos que uma única cena de março consegue distinguir
GRUPO = {1: 'água', 2: 'urbano', 3: 'areia', 4: 'lavoura', 5: 'lavoura', 6: 'solo', 7: 'campo', 8: 'floresta', 9: 'silvicultura', 10: 'campo', 11: 'úmido'}


def sortear(rec, seed, saida, data, cenas):
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.windows import from_bounds
    from PIL import Image, ImageDraw, ImageFont
    from pyproj import Transformer
    from area import GEO, UTM
    rng = np.random.default_rng(seed)
    with rasterio.open(os.path.join(rec, 'cobertura20.tif')) as d:
        c, t = d.read(1), d.transform
    geo = Transformer.from_crs(UTM, GEO, always_xy=True)
    pts = []
    for k, n in N.items():
        ids = rng.choice(np.flatnonzero(c == k), n, replace=False)
        for i in ids:
            li, co = divmod(int(i), c.shape[1])
            x, y = t * (co + .5, li + .5)
            lo, la = geo.transform(x, y)
            pts.append(dict(x=x, y=y, lat=round(la, 5), lon=round(lo, 5), classe=k))
    pts = [pts[i] for i in rng.permutation(len(pts))]
    S = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'
    M, Z = 600, 300
    f = ImageFont.truetype('DejaVuSans-Bold.ttf', 22)
    folha = 12
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3'):
        src = [rasterio.open(f'/vsicurl/{S}{q[4:6]}/{q[6]}/{q[7:9]}/{data[:4]}/{int(data[4:6])}/{q}/TCI.tif') for q in cenas]
        mos = rasterio.open(os.path.join(rec, f's2_{data}.tif'))
        for b in range(0, len(pts), folha):
            im = Image.new('RGB', (Z * 2 * 3 + 20, (Z + 6) * 4), 'white')
            for j, p in enumerate(pts[b:b + folha]):
                q = (p['x'] - M, p['y'] - M, p['x'] + M, p['y'] + M)
                a = None
                for s in src:
                    e = s.bounds
                    if e.left <= q[0] and e.right >= q[2] and e.bottom <= q[1] and e.top >= q[3]:
                        a = s.read(window=from_bounds(*q, s.transform)).transpose(1, 2, 0)
                        if a.any():
                            break
                a = np.zeros((120, 120, 3), 'u1') if a is None else a
                a = np.clip((a / 255 * 1.5) ** .85 * 255, 0, 255).astype('u1')
                v = mos.read([4, 5, 3], window=from_bounds(*q, mos.transform), boundless=True).transpose(1, 2, 0) / 1e4
                v = (np.clip(v / np.array((.5, .35, .16)), 0, 1) ** .7 * 255).astype('u1')
                X, Y = (j % 3) * (2 * Z + 10), (j // 3) * (Z + 6)
                for k, w in enumerate((a, v)):
                    im.paste(Image.fromarray(w).resize((Z - 2, Z), 0), (X + k * Z, Y))
                    g = ImageDraw.Draw(im)
                    o = X + k * Z + Z // 2
                    g.rectangle((o - 6, Y + Z // 2 - 6, o + 5, Y + Z // 2 + 5), outline='yellow')
                ImageDraw.Draw(im).text((X + 5, Y + 3), str(b + j + 1), font=f, fill='yellow', stroke_width=2, stroke_fill='black')
            im.save(os.path.join(saida, f'folha{b // folha + 1}.png'))
    json.dump(dict(seed=seed, data=data, cenas=cenas, pontos=pts), open(os.path.join(saida, 'pontos.json'), 'w'))
    print(len(pts), 'pontos')


def comparar(saida):
    P, L = json.load(open(os.path.join(saida, 'pontos.json'))), json.load(open(os.path.join(saida, 'leitura.json')))
    print(f"| # | Lat, lon | Mapa | Lido na cena de {P['data']} | Resultado |\n|---:|---|---|---|---|")
    n = {}
    for i, p in enumerate(P['pontos'], 1):
        lido, _, obs = L[str(i)].partition('|')
        g = GRUPO[p['classe']]
        r = 'sem leitura' if lido == '?' else 'acerto' if lido == g else 'ERRO'
        n.setdefault(CLASSES[p['classe']][0], []).append(r)
        print(f"| {i} | {p['lat']}, {p['lon']} | {CLASSES[p['classe']][0]} | {'não deu para decidir' if lido == '?' else lido}{' (' + obs + ')' if obs else ''} | {r} |")
    print()
    for k, v in n.items():
        print(k, v.count('acerto'), 'de', len(v), 'erros', v.count('ERRO'), 'sem leitura', v.count('sem leitura'))
    t = [x for v in n.values() for x in v]
    print('TOTAL', t.count('acerto'), 'acertos', t.count('ERRO'), 'erros', t.count('sem leitura'), 'sem leitura', len(t))


if __name__ == '__main__':
    if sys.argv[1] == 'sortear':
        sortear(sys.argv[2], int(sys.argv[3]), sys.argv[4], sys.argv[5], sys.argv[6:])
    else:
        comparar(sys.argv[2])
