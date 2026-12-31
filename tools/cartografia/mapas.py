"""Os 4 mapas PNG do setor. Uso: python mapas.py PASTA_RECORTES PASTA_GEOJSON PREFIXO SAIDA"""
import json, os, sys
import numpy as np
import rasterio
from PIL import Image, ImageDraw, ImageFont
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage
from shapely.geometry import Point, box, shape
import area
from cobertura_s2 import CLASSES

PX = 50                                     # metros por pixel
LEG = 470                                   # coluna da legenda
FT = lambda s, b=0: ImageFont.truetype('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf', s)
MAR, RIO, TINTA = '#a9cbe0', '#2f6fb5', '#222222'


def main():
    rec, gj, pre, saida = sys.argv[1:]
    G = {k: shape(v) for k, v in json.load(open(os.path.join(rec, 'area_utm.json'))).items()}
    x0, y0, x1, y1 = G['setor'].bounds
    x0, y1 = x0 - 1500, y1 + 1500
    W, H = int((x1 + 1500 - x0) / PX), int((y1 - y0 + 1500) / PX)
    T = from_origin(x0, y1, PX, PX)
    XY = lambda x, y: ((x - x0) / PX, (y1 - y) / PX)

    def ler(p, r):
        from rasterio.warp import reproject
        with rasterio.open(os.path.join(rec, p)) as d:
            o = np.zeros((H, W), 'f4')
            reproject(rasterio.band(d, 1), o, dst_transform=T, dst_crs=area.UTM, resampling=r)
        return o
    z, wbm, cob = ler('dem30.tif', Resampling.average), ler('wbm30.tif', Resampling.nearest), ler('cobertura20.tif', Resampling.mode).astype('u1')
    masc = lambda g: rasterize([g], (H, W), transform=T).astype(bool)
    dentro, terra = masc(G['setor']), masc(G['terra'])
    gy, gx = np.gradient(z, PX)
    n = np.sqrt(gx ** 2 + gy ** 2 + 1)
    luz = np.clip((.5 * gx + .5 * -gy * -1 + .7) / n / .7, .35, 1.35)       # luz de noroeste
    luz = np.round(luz * 14) / 14                                          # menos tons, PNG menor
    F = {}
    for f in sorted(os.listdir(gj)):
        if f.startswith(pre) and f.endswith('.geojson'):
            F[f.split('_')[1][:2]] = [(area.para_utm(shape(q['geometry'])), q['properties']) for q in json.load(open(os.path.join(gj, f)))['features']]
    cor = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f4')

    def base(arr):
        a = arr.copy()
        a[~dentro] = a[~dentro] * .25 + 235 * .75
        im = Image.new('RGB', (W + LEG, H + 120), 'white')
        im.paste(Image.fromarray(np.clip(a, 0, 255).astype('u1')), (0, 0))
        return im, ImageDraw.Draw(im)

    def linhas(d, g, c, w):
        for p in getattr(g, 'geoms', [g]):
            if p.geom_type in ('Polygon', 'MultiPolygon'):
                for q in getattr(p, 'geoms', [p]):
                    linhas(d, q.exterior, c, w)
                    for i in q.interiors:
                        linhas(d, i, c, w)
            elif p.geom_type != 'Point':
                d.line([XY(*q[:2]) for q in p.coords], fill=c, width=w, joint='curve')

    ocupado = []

    def texto(d, x, y, s, f, c=TINTA, dx=9, halo='white', forcar=False):
        """Escreve sem cobrir outro rótulo; tenta 4 posições."""
        px, py = XY(x, y)
        l = d.textlength(s, font=f)
        h = f.size
        for ox, oy in ((dx, -h / 2), (-dx - l, -h / 2), (-l / 2, -h - dx), (-l / 2, dx - 3)):
            q = (px + ox, py + oy, px + ox + l, py + oy + h)
            if q[0] > 3 and q[2] < W - 3 and q[1] > 3 and q[3] < H - 3 and (forcar or all(q[2] < o[0] or q[0] > o[2] or q[3] < o[1] or q[1] > o[3] for o in ocupado)):
                ocupado.append(q)
                d.text(q[:2], s, font=f, fill=c, stroke_width=3, stroke_fill=halo)
                return True
        return False

    def cidades(d, todas=True):
        for g, p in sorted((x for x in F['01'] if x[1]['tipo'] == 'sede municipal'), key=lambda x: -(x[1].get('populacao_municipio_2022') or 0)):
            a, b = XY(g.x, g.y)
            d.ellipse((a - 5, b - 5, a + 5, b + 5), fill='white', outline='black', width=2)
            ocupado.append((a - 5, b - 5, a + 5, b + 5))
        for g, p in sorted((x for x in F['01'] if x[1]['tipo'] == 'sede municipal'), key=lambda x: x[1]['nome'] not in ('Cambará do Sul', 'Praia Grande', 'Jacinto Machado', 'Torres')):
            texto(d, g.x, g.y, p['nome'], FT(20, p['nome'] in ('Cambará do Sul', 'Praia Grande', 'Jacinto Machado', 'Torres')))

    def moldura(im, d, titulo, itens, fontes):
        linhas(d, G['setor'], '#5a1a22', 3)
        d.rectangle((0, 0, W - 1, H - 1), outline='black')
        lo0, la0 = area.para_geo(Point(x0, y0)).coords[0]
        lo1, la1 = area.para_geo(Point(x1, y1)).coords[0]
        for lo in np.arange(-51, -49, .25):
            p = area.para_utm(Point(lo, la0))
            a = XY(p.x, p.y)[0]
            if 60 < a < W - 60:
                d.line((a, H - 12, a, H), fill='black', width=2)
                d.text((a, H + 5), f'{lo:.2f}°'.replace('.', ','), font=FT(16), fill=TINTA, anchor='mt')
        for la in np.arange(-30, -28, .25):
            p = area.para_utm(Point(lo0, la))
            b = XY(p.x, p.y)[1]
            if 20 < b < H - 20:
                d.line((0, b, 12, b), fill='black', width=2)
                d.text((16, b), f'{la:.2f}°'.replace('.', ','), font=FT(16), fill=TINTA, anchor='lm', stroke_width=3, stroke_fill='white')
        X, Y = W + 22, 14
        for s in titulo.split('\n'):
            d.text((X, Y), s, font=FT(25, 1), fill='black')
            Y += 34
        Y += 10
        for it in itens:
            if it is None:
                Y += 12
                continue
            tipo, c, s = it
            if tipo == 'area':
                d.rectangle((X, Y + 2, X + 32, Y + 21), fill=c, outline='#555555')
            elif tipo == 'linha':
                d.line((X, Y + 12, X + 32, Y + 12), fill=c[0], width=c[1])
            elif tipo == 'ponto':
                d.ellipse((X + 11, Y + 7, X + 21, Y + 17), fill=c, outline='black', width=2)
            if tipo == 'titulo':
                d.text((X, Y + 2), s, font=FT(18, 1), fill=TINTA)
            else:
                d.text((X + 42, Y + 2), s, font=FT(17), fill=TINTA)
            Y += 29
        # escala e norte
        Y = H - 150
        q = 20000 / PX
        d.text((X, Y - 28), 'Escala', font=FT(17, 1), fill=TINTA)
        for i in range(2):
            d.rectangle((X + i * q / 2, Y, X + (i + 1) * q / 2, Y + 11), fill='black' if i == 0 else 'white', outline='black')
        for i, s in enumerate(('0', '10', '20 km')):
            d.text((X + i * q / 2, Y + 16), s, font=FT(16), fill=TINTA, anchor=('lt', 'mt', 'rt')[i])
        N = X + 30, Y + 60
        d.polygon([(N[0], N[1]), (N[0] - 15, N[1] + 42), (N[0], N[1] + 31), (N[0] + 15, N[1] + 42)], fill='black')
        d.text((N[0], N[1] + 45), 'N', font=FT(22, 1), fill='black', anchor='mt')
        d.text((X + 70, Y + 66), 'UTM 22S (EPSG:32722)\nGraus: WGS84', font=FT(15), fill=TINTA, spacing=5)
        for i, s in enumerate(fontes):
            d.text((10, H + 32 + i * 20), s, font=FT(14), fill='#333333')
        return im

    def salvar(im, nome):
        for k in (256, 200, 160, 128, 96, 64):
            f = os.path.join(saida, nome)
            im.quantize(k, method=Image.Quantize.MEDIANCUT if k > 200 else Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f, optimize=True)
            if os.path.getsize(f) < 1e6:
                break
        print(nome, im.size, k, os.path.getsize(f) // 1000, 'kB')

    DEMF = 'Relevo: Copernicus WorldDEM-30 © DLR e.V. 2010-2014 e © Airbus Defence and Space GmbH 2014-2018, fornecido sob o COPERNICUS pela União Europeia e ESA; todos os direitos reservados.'
    S2F = 'Cobertura: classificação própria sobre Copernicus Sentinel-2 L2A de 04/03, 28/04, 01/08 e 25/09/2026. Provisória; o MapBiomas não pôde ser baixado.'
    IBF = 'Vetores: IBGE BC25 Santa Catarina (2020), BC100 Rio Grande do Sul (2021), Malha Municipal 2025 e Localidades 2022.'
    sede = ('ponto', 'white', 'Sede municipal')
    lim = ('linha', ('#5a1a22', 3), 'Limite do setor 1')
    canions = [(g, p) for g, p in F['09'] if p['tipo'].startswith('cânion')]
    borda = [g for g, p in F['09'] if p['tipo'] == 'borda da serra']

    # 1 geral
    ocupado.clear()
    a = np.ones((H, W, 3), 'f4') * cor('#efe9da')
    for g, p in F['09']:
        if p['tipo'] == 'faixa de altitude':
            a[masc(g)] = cor({0: '#dfe8cf', 20: '#dfe8cf', 100: '#e8e6c8', 300: '#e6dcb8', 600: '#dfcfa8', 900: '#d5c096', 1050: '#c8ae84'}[p['de_m']])
    a *= luz[..., None] * .55 + .45
    a[~terra] = cor(MAR)
    a[cob == 1] = cor('#6fa8d6')
    im, d = base(a)
    for g, p in F['00']:
        linhas(d, g, '#b9a7a0', 1)
    for g, p in F['01']:
        if p['tipo'] == 'mancha urbana':
            for q in getattr(g, 'geoms', [g]):
                if q.geom_type == 'Polygon':
                    d.polygon([XY(*c) for c in q.exterior.coords], fill='#d98a7e')
    for g, p in F['03']:
        if p['km_no_setor'] > 12 or 'nome_ibge' in p or 'nota_nome' in p:      # trecho de uma linha dividida, inteira tem mais de 12 km
            linhas(d, g, RIO, 2)
    ords = {'Federal': ('#b3261e', 5), 'Estadual/Distrital': ('#d9822b', 3)}
    for j in ('Estadual/Distrital', 'Federal'):
        for g, p in F['02']:
            if p['tipo'] == 'estrada principal' and p.get('jurisdicao') == j:
                linhas(d, g, ords[j][0], ords[j][1])
    linhas(d, borda[0], '#5b4a2f', 2)
    cidades(d)
    for g, p in canions:
        if p.get('nome'):
            c = g.centroid
            texto(d, c.x, c.y, p['nome'], FT(17, 1), '#5b3a10')
    vistos = set()
    for g, p in F['02']:
        s = p.get('sigla')
        if s and p['tipo'] == 'estrada principal' and s not in vistos and g.length > 6000:
            m = max(getattr(g, 'geoms', [g]), key=lambda q: q.length)
            q = m.interpolate(m.length / 2)
            if texto(d, q.x, q.y, s, FT(15, 1), ords.get(p.get('jurisdicao'), ords['Federal'])[0]):
                vistos.add(s)
    salvar(moldura(im, d, 'Setor 1, piloto\nMapa geral', [('titulo', 0, 'Vias (IBGE)'), ('linha', ords['Federal'], 'Rodovia federal'), ('linha', ords['Estadual/Distrital'], 'Rodovia estadual'), None,
        ('titulo', 0, 'Lugares'), sede, ('area', '#d98a7e', 'Mancha urbana (IBGE 2022)'), ('linha', ('#b9a7a0', 2), 'Limite municipal'), lim, None,
        ('titulo', 0, 'Natureza'), ('linha', (RIO, 2), 'Rio com mais de 12 km no setor'), ('area', '#6fa8d6', 'Lagoa e rio largo'), ('area', MAR, 'Mar'), ('linha', ('#5b4a2f', 2), 'Borda da serra (DEM)'), None,
        ('titulo', 0, 'Altitude'), ('area', '#dfe8cf', 'até 100 m'), ('area', '#e8e6c8', '100 a 300 m'), ('area', '#e6dcb8', '300 a 600 m'), ('area', '#dfcfa8', '600 a 900 m'), ('area', '#d5c096', '900 a 1.050 m'), ('area', '#c8ae84', 'acima de 1.050 m')],
        [IBF, DEMF, 'Mancha urbana: IBGE Áreas Urbanizadas 2022. O OpenStreetMap não pôde ser baixado; ruas e nomes de vias locais não estão aqui.']), 's01_mapa-geral.png')

    # 2 cobertura
    ocupado.clear()
    pal = np.stack([cor(v[1]) for v in CLASSES.values()])
    a = pal[cob] * (luz[..., None] * .25 + .75)
    a[cob == 0] = cor(MAR)
    im, d = base(a)
    cidades(d)
    tot = (cob > 0).sum()
    itens = [('area', v[1], f"{v[0][0].upper() + v[0][1:]}: {100 * (cob == k).sum() / tot:.1f}%".replace('.', ',')) for k, v in CLASSES.items() if k]
    salvar(moldura(im, d, 'Setor 1, piloto\nCobertura do solo, 2026', [('titulo', 0, '% da área em terra')] + itens + [('area', MAR, 'Mar'), None, sede, lim, None,
        ('titulo', 0, 'Conferência às cegas'), ('', 0, '34 de 48 pontos certos'), ('', 0, '12 errados, 2 sem leitura')], [S2F, 'Mancha urbana: IBGE Áreas Urbanizadas 2022. Lagoas e linha de costa: máscara de água do Copernicus WorldDEM-30.', '"Provável": sem prova de campo. Tipos de floresta e campo estão nos GeoJSON 05 e 06, segundo a Vegetação do IBGE 1:250.000.']), 's01_mapa-cobertura.png')

    # 3 relevo
    ocupado.clear()
    niv = np.array([-5, 0, 20, 100, 300, 600, 850, 1000, 1250], 'f4')
    cs = np.stack([cor(h) for h in ('#7fa977', '#8db884', '#a9c98f', '#d3dba0', '#e8d79a', '#d6b06f', '#b98650', '#a06a45', '#f2ece6')])
    a = np.stack([np.interp(z, niv, cs[:, i]) for i in range(3)], -1) * luz[..., None]
    a[~terra] = cor(MAR)
    a[(wbm == 2) & terra] = cor('#6fa8d6')
    im, d = base(a)
    for g, p in canions:
        linhas(d, g, '#1d3f8f', 2)
    linhas(d, borda[0], '#7a0f1c', 2)
    cidades(d)
    for g, p in canions:
        if p.get('nome'):
            c = g.centroid
            texto(d, c.x, c.y, p['nome'], FT(17, 1), '#1d3f8f')
    for g, p in F['09']:
        if p['tipo'] == 'serra' and g.within(G['setor']):
            c = g.centroid
            texto(d, c.x, c.y, p['nome'], FT(16), '#4a2c10', 0)
    salvar(moldura(im, d, 'Setor 1, piloto\nRelevo', [('titulo', 0, 'Altitude (m)')] + [('area', '#%02x%02x%02x' % tuple(int(np.interp(v, niv, cs[:, i])) for i in range(3)), s) for v, s in
        ((10, '0 a 20'), (100, '100'), (300, '300'), (600, '600'), (850, '850'), (1000, '1.000'), (1240, '1.250 (máximo medido: 1.249)'))] + [None, ('titulo', 0, 'Formas'), ('linha', ('#7a0f1c', 2), 'Borda da serra'),
        ('linha', ('#1d3f8f', 2), 'Cânion ou vale encaixado'), ('', 0, '(mais de 250 m de fundura)'), None, sede, lim, ('area', MAR, 'Mar'), ('area', '#6fa8d6', 'Lagoa')],
        [DEMF, 'Grade de 30 m; mede a superfície, com copas e prédios, e suaviza paredes verticais. Borda e cânions: cálculo próprio sobre esse modelo.', 'Nomes de serras: IBGE BC25 e BC100. Nomes Itaimbezinho e Fortaleza: KML do Lucas e docs/topografia.']), 's01_mapa-relevo.png')

    # 4 água
    ocupado.clear()
    a = np.ones((H, W, 3), 'f4') * cor('#f3f1ea') * (luz[..., None] * .35 + .65)
    a[~terra] = cor(MAR)
    a[cob == 11] = cor('#9cc7b4')
    im, d = base(a)
    for g, p in F['04']:
        c = {'lagoa': '#3f7fc4', 'rio (leito largo)': RIO, 'represa ou açude': '#7a4fb0'}.get(p['tipo'], '#5c9ad0')
        if p['tipo'] != 'banhado provável':
            for q in getattr(g, 'geoms', [g]):
                if q.geom_type == 'Polygon':
                    d.polygon([XY(*k) for k in q.exterior.coords], fill=c, outline=c)
    for g, p in F['03']:
        linhas(d, g, RIO, 4 if p.get('largura_mediana_m') or p['km_no_setor'] > 40 else 2 if p['km_no_setor'] > 12 or 'nome_ibge' in p or 'nota_nome' in p else 1)
    cidades(d)
    for g, p in sorted((x for x in F['04'] if x[1]['tipo'] == 'lagoa' and x[1].get('nome')), key=lambda x: -x[1]['area_ha'])[:12]:
        c = g.representative_point()
        texto(d, c.x, c.y, p['nome'], FT(16, 1), '#173f75', 0)
    for g, p in sorted(F['03'], key=lambda x: (not x[1].get('nome_fonte'), -x[1]['km_no_setor']))[:27]:
        m = max(getattr(g, 'geoms', [g]), key=lambda q: q.length)
        q = m.interpolate(m.length / 2)
        texto(d, q.x, q.y, p['nome'], FT(15), '#173f75', 5)
    for g, p in F['10']:
        if p['tipo'] == 'barra ou foz':
            texto(d, g.x, g.y, 'Foz do ' + (p.get('nome') or '').replace('Foz do ', ''), FT(16, 1), '#173f75', 14)
    salvar(moldura(im, d, 'Setor 1, piloto\nÁgua', [('linha', (RIO, 4), 'Rio principal'), ('linha', (RIO, 2), 'Rio de 12 a 40 km'), ('linha', (RIO, 1), 'Rio menor, com nome'), None, ('area', '#3f7fc4', 'Lagoa'), ('area', '#7a4fb0', 'Represa ou açude'),
        ('area', '#5c9ad0', 'Água sem tipo na fonte'), ('area', '#9cc7b4', 'Campo úmido ou banhado provável'), ('area', MAR, 'Mar (faixa de 10 km)'), None, sede, lim],
        [IBF, 'Campo úmido: ' + S2F[11:], 'Rio do Boi: nome decidido pelo Lucas em 31/12/2026 (IBGE: Rio Pavão). Mar: máscara de água do Copernicus WorldDEM-30. Só rios com nome na fonte; os demais cursos de água existem na base e não foram desenhados.']), 's01_mapa-agua.png')


if __name__ == '__main__':
    main()
