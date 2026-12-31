"""Camadas derivadas da cobertura (Sentinel-2), do relevo (DEM) e da vegetação do IBGE: floresta, campo, plantações,
silvicultura, relevo e litoral. Uso: python camadas_s2.py SETOR PASTA_IBGE PASTA_RECORTES SIDRA.json SAIDA"""
import collections, json, os, sys
import numpy as np
import rasterio
from rasterio.features import rasterize, shapes
from scipy import ndimage
from shapely import simplify
from shapely.geometry import LineString, shape
from shapely.ops import linemerge, unary_union
import area
import camadas_ibge as ib
from cobertura_s2 import DATAS, abrir, limpar

FS2 = 'Classificação própria sobre Copernicus Sentinel-2 L2A (04/03, 28/04, 01/08 e 25/09/2026)'
FDEM = 'Copernicus DEM GLO-30'
FVEG = 'IBGE Vegetação 1:250.000, versão 2026'
FPAM = 'IBGE PAM (SIDRA 1612 e 1613)'
FPEVS = 'IBGE PEVS (SIDRA 5930)'


def poligonos(m, t, minimo_ha):
    """Uma máscara em polígonos, sem as manchas menores que o mínimo."""
    px = abs(t.a * t.e) / 1e4
    m = limpar(m, max(2, int(minimo_ha / px)))
    return [g for g in (shape(s).buffer(0) for s, v in shapes(m.astype('u1'), m, transform=t)) if g.area >= minimo_ha * 1e4]


def forma(g):
    """Comprimento, largura e azimute (0-180, a partir do norte) pelos momentos de área: o retângulo mínimo
    copia a orientação dos pixels e daria azimute falso de 0 ou 90. Azimute None se a mancha não for alongada."""
    x, y = np.array(g.exterior.coords).T
    x, y = x - x[0], y - y[0]
    k = x[:-1] * y[1:] - x[1:] * y[:-1]
    a = k.sum() / 2
    cx, cy = ((x[:-1] + x[1:]) * k).sum() / 6 / a, ((y[:-1] + y[1:]) * k).sum() / 6 / a
    x, y = x - cx, y - cy
    k = x[:-1] * y[1:] - x[1:] * y[:-1]
    xx = ((x[:-1] ** 2 + x[:-1] * x[1:] + x[1:] ** 2) * k).sum() / 12 / a
    yy = ((y[:-1] ** 2 + y[:-1] * y[1:] + y[1:] ** 2) * k).sum() / 12 / a
    xy = ((x[:-1] * y[1:] + 2 * x[:-1] * y[:-1] + 2 * x[1:] * y[1:] + x[1:] * y[:-1]) * k).sum() / 24 / a
    v, e = np.linalg.eigh([[xx, xy], [xy, yy]])
    w, L = np.sqrt(12 * np.maximum(v, 1))                      # lados do retângulo de mesmos momentos
    return L, w, np.degrees(np.arctan2(e[0, 1], e[1, 1])) % 180 if L > 1.4 * w else None


def main():
    rec = ib.REC
    c, perfil = abrir(os.path.join(rec, 'cobertura20.tif'))
    c, t = c[0], perfil['transform']
    alt = abrir(os.path.join(rec, 'dem30.tif'), perfil)
    G = {k: shape(v) for k, v in json.load(open(os.path.join(rec, 'area_utm.json'))).items()}
    A, terra = G['setor'], G['terra']
    gy, gx = np.gradient(ndimage.gaussian_filter(alt, 1), 20)
    decl = np.degrees(np.arctan(np.hypot(gx, gy)))
    sid = json.load(open(ib.SIDRA))
    muns = {f"{f['properties']['nome']} ({f['properties']['uf']})": area.para_utm(shape(f['geometry'])) for f in
            json.load(open(os.path.join(ib.SAIDA, f'{ib.ID.split("-")[0]}_00-municipios.geojson')))['features']}
    onde = lambda g: next((n for n, m in muns.items() if m.contains(g.representative_point())), None)
    zm = {n: rasterize([m], c.shape, transform=t).astype(bool) for n, m in muns.items()}

    # vegetação do IBGE em raster de índices
    veg = [(p, g) for p, g in ib.ler(os.path.join(ib.IBGE, 'vege_area/vege_area.shp')) if g.intersects(terra)]
    iv = rasterize([(g, i + 1) for i, (p, g) in enumerate(veg)], c.shape, transform=t, dtype='int32')
    fito = np.array([''] + [p['cd_fito'] or '' for p, _ in veg])[iv]
    natural = np.array([False] + [str(p['leg_sup']).startswith('Vegetação Natural') for p, _ in veg])[iv]
    pinus = np.array([False] + ['Rp' in p['leg_carga'] for p, _ in veg])[iv]
    contato = {p['cd_fito']: p['nm_contat'] for p, _ in veg if p['nm_contat']}
    print('contatos', contato)
    dren = []
    for b, (arq, _, _) in ib.BASES.items():
        dren += [g for p, g in ib.ler(os.path.join(ib.IBGE, arq), 'hid_trecho_drenagem_l') if g.intersects(A)]
    perto = ndimage.distance_transform_edt(rasterize(dren, c.shape, transform=t, all_touched=True) == 0) * 20 <= 80
    gal = perto & np.isin(fito, ('E', 'EM')) & (alt > 600)

    # 5 floresta
    F, f = [], c == 8
    TIPOS = [('mata de galeria provável', gal, 'floresta a até 80 m de curso de água, na região de campos do IBGE'),
             ('ombrófila densa', fito == 'D', None), ('ombrófila mista', fito == 'M', None),
             ('contato entre ombrófila densa e mista', fito == 'OM', 'o IBGE mapeia as duas misturadas'),
             ('contato entre estacional e mista', fito == 'NM', 'o IBGE mapeia as duas misturadas'),
             ('mata em região de campos', np.isin(fito, ('E', 'EM')), 'capões e matas fora da beira de rio; mista provável'),
             ('restinga ou mata de planície provável', np.isin(fito, ('P', 'OP')), 'área de formação pioneira do IBGE')]
    resta = f.copy()
    for nome, m, nota in TIPOS:
        for g in poligonos(resta & m, t, 3):
            F.append((g, dict(tipo=nome, area_ha=round(g.area / 1e4, 1), nota=nota, fonte=f'{FS2}; tipo: {FVEG}', ano='2026',
                              confirmar=nome not in ('ombrófila densa', 'ombrófila mista') or bool(alt[G_T(g.representative_point(), t)] < 60))))
        resta &= ~m
    ib.gravar('05-floresta', F, 30)

    # 6 campo
    F, k = [], c == 10
    for nome, m, nota in (('campo do planalto (estepe gramíneo-lenhosa)', k & (alt > 700) & natural & (fito == 'E'), 'vegetação natural dominante no IBGE; pode incluir pasto plantado'),
                          ('campo ou pastagem do planalto', k & (alt > 700) & ~(natural & (fito == 'E')), 'o IBGE marca uso agropecuário dominante; nativo ou plantado não se separa aqui'),
                          ('pastagem ou campo de encosta e planície', k & (alt <= 700), 'inclui capoeira baixa e lavoura pequena'),
                          ('pasto ou lavoura de inverno', c == 7, 'verde forte em agosto'),
                          ('campo úmido ou banhado provável', c == 11, 'vegetação baixa, escura e úmida na planície')):
        for g in poligonos(m, t, 4):
            F.append((g, dict(tipo=nome, area_ha=round(g.area / 1e4, 1), nota=nota, fonte=f'{FS2}; tipo: {FVEG}; altitude: {FDEM}',
                              ano='2026', confirmar=True)))
    ib.gravar('06-campo', F, 30)

    # 7 plantações: talhões pela borda espectral
    bordas = np.zeros(c.shape, 'f4')
    for k in DATAS:
        a, _ = abrir(os.path.join(rec, f's2_{k}.tif'))
        for i in (2, 3, 4):
            v = np.log(np.maximum(a[i], 50).astype('f4'))
            bordas = np.maximum(bordas, ndimage.maximum_filter(v, 3) - ndimage.minimum_filter(v, 3))
    lav = np.isin(c, (4, 5))
    F, medidas = [], collections.defaultdict(list)
    miolo, n = ndimage.label(lav & (bordas < .42))
    miolo[np.isin(miolo, np.where(np.bincount(miolo.ravel()) < 6)[0])] = 0
    d, (li, co) = ndimage.distance_transform_edt(miolo == 0, return_indices=True)
    talhao = np.where(lav & (d <= 1.5), miolo[li, co], 0)
    for s, v in shapes(talhao.astype('int32'), talhao > 0, transform=t):
        g = shape(s).buffer(0)
        if g.area < 1e4 or g.geom_type != 'Polygon':
            continue
        L, w, az = forma(g)
        q = G_T(g.representative_point(), t)
        arroz = c[q] == 4
        medidas['arroz irrigado provável' if arroz else 'outra lavoura temporária', bool(alt[q] > 600)].append((g.area / 1e4, L, w, az, g.area / (L * w)))
        if g.area >= 3e4:
            F.append((g, dict(tipo='talhão', cultura='arroz irrigado provável' if arroz else 'lavoura temporária sem cultura definida', area_ha=round(g.area / 1e4, 1),
                              comprimento_m=round(L), largura_m=round(w), azimute_graus=None if az is None else round(az), forma='faixa' if L > 3 * w else 'retângulo' if g.area > .85 * L * w else 'irregular',
                              fonte=FS2, ano='2026', confirmar=True)))
    cult = {'Arroz (em casca)': 'arroz', 'Soja (em grão)': 'soja', 'Milho (em grão)': 'milho', 'Maçã': 'maçã', 'Uva': 'uva', 'Banana (cacho)': 'banana', 'Fumo (em folha)': 'fumo',
            'Batata-inglesa': 'batata', 'Maracujá': 'maracujá', 'Mandioca': 'mandioca'}
    for nome, m in muns.items():
        s = sid[nome]
        ha = {cult[k]: int(v) for g in ('lavoura_temporaria_ha', 'lavoura_permanente_ha') for k, v in s.get(g, {}).items() if k in cult}
        if ha:
            F.append((m.representative_point(), dict(tipo='produção do município (não localizada)', municipio=nome, **{f'{k}_ha': v for k, v in sorted(ha.items(), key=lambda x: -x[1])},
                                                     nota='área plantada no município inteiro, mesmo a parte fora do setor', fonte=FPAM, ano='2025', confirmar=False)))
    ib.gravar('07-plantacoes', F, 15)
    resumo = {}
    for (k, alto), v in medidas.items():
        resumo[f"{k}, {'planalto' if alto else 'planície e encosta'}"] = estatistica(v)

    # 8 silvicultura
    F = []
    for g in poligonos(c == 9, t, 2):
        q, mun = G_T(g.representative_point(), t), onde(g)
        s = sid.get(mun, {}).get('silvicultura_ha', {})
        tot = s.get('Total')
        L, w, az = forma(g)
        pct = round(100 * s.get('Pinus', 0) / tot) if tot else None
        F.append((g, dict(tipo='silvicultura provável', especie='pinus provável' if pinus[q] and (pct or 0) > 80 else None, pinus_no_municipio_pct=pct, municipio=mun,
                          ibge_marca_pinus_na_area=bool(pinus[q]), area_ha=round(g.area / 1e4, 1), azimute_graus=None if az is None else round(az),
                          fonte=f'{FS2}; espécie: {FVEG} e {FPEVS}', ano='2026; PEVS 2025', confirmar=True)))
    for nome, m in muns.items():
        s = sid[nome].get('silvicultura_ha')
        if s:
            F.append((m.representative_point(), dict(tipo='silvicultura do município (não localizada)', municipio=nome, total_ha=int(s['Total']), pinus_ha=int(s.get('Pinus', 0)),
                                                     eucalipto_ha=int(s.get('Eucalipto', 0)), acacia_negra_ha=int(s.get('Acácia negra', 0)), fonte=FPEVS, ano='2025', confirmar=False)))
    ib.gravar('08-silvicultura', F, 20)
    resumo['conferencia_municipal'] = {n: dict(arroz_s2_ha=round(float((zm[n] & (c == 4)).sum() * .04)), arroz_pam_ha=int(sid[n].get('lavoura_temporaria_ha', {}).get('Arroz (em casca)', 0)),
        silvicultura_s2_ha=round(float((zm[n] & (c == 9)).sum() * .04)), silvicultura_pevs_ha=int(sid[n].get('silvicultura_ha', {}).get('Total', 0)))
        for n, m in muns.items() if m.area * .97 <= next(x for x in [sid[n]['populacao']['Área da unidade territorial']]) * 1e6 * 1.0 and (zm[n].sum() * 4e-4) > .97 * sid[n]['populacao']['Área da unidade territorial']}
    resumo['cobertura_km2'] = {int(i): round(float((c == i).sum() * 4e-4), 1) for i in range(1, 12)}

    # 9 relevo (na grade de 30 m, sem reamostrar a altitude)
    with rasterio.open(os.path.join(rec, 'dem30.tif')) as d:
        z, t3 = d.read(1), d.transform
    dentro = rasterize([terra], z.shape, transform=t3).astype(bool)
    zs = ndimage.gaussian_filter(z, 1)
    gy, gx = np.gradient(zs, 30)
    dg = np.degrees(np.arctan(np.hypot(gx, gy)))
    F, lim = [], [-10, 20, 100, 300, 600, 900, 1050, 1300]
    for a, b in zip(lim, lim[1:]):
        for g in poligonos((z >= a) & (z < b) & dentro, t3, 40):
            F.append((g, dict(tipo='faixa de altitude', de_m=max(a, 0), ate_m=b, fonte=FDEM, ano='2010-2014', confirmar=False)))
    r = 33                                                     # 1 km
    baixo = ndimage.minimum_filter(zs, 2 * r + 1)
    plan = limpar((zs > 700) & (dg < 20), 300)
    l, _ = ndimage.label(plan)
    plan = l == np.bincount(l.ravel())[1:].argmax() + 1
    esc = limpar((dg > 25) & (zs > 80) & dentro, 60)
    for g in poligonos(esc, t3, 15):
        F.append((g, dict(tipo='escarpa ou encosta íngreme', declividade_minima_graus=25, area_ha=round(g.area / 1e4), fonte=FDEM, ano='2010-2014', confirmar=False)))
    fech = ndimage.minimum_filter(ndimage.maximum_filter(zs, 2 * r + 1), 2 * r + 1)      # fecha vales de até 2 km de largura
    prof = fech - zs
    topo = ndimage.maximum_filter(zs, 2 * r + 1)
    can = limpar((prof > 250) & (topo > 850) & dentro, 100)
    can = ndimage.binary_opening(can, iterations=2)
    rios = [(p['nome'], g) for b, (arq, _, _) in ib.BASES.items() for p, g in ib.ler(os.path.join(ib.IBGE, arq), 'hid_trecho_drenagem_l') if p['nome'] and g.intersects(A)]
    nomes = {'Itaimbezinho': (-29.189, -50.076), 'Fortaleza': (-29.060, -49.962)}      # meio do traçado do KML do Lucas; docs/topografia/fortaleza.md
    pn = {n: area.para_utm(shape({'type': 'Point', 'coordinates': (lo, la)})) for n, (la, lo) in nomes.items()}
    l, n = ndimage.label(can)
    gs = {i: g for i in range(1, n + 1) if (l == i).sum() >= 120 for g in [unary_union([shape(s).buffer(0) for s, v in shapes((l == i).astype('u1'), l == i, transform=t3)])]}
    dono = {min(gs, key=lambda i: gs[i].distance(q)): k for k, q in pn.items()}
    trecho = {p['nome']: area.para_utm(shape(f['geometry'])) for f in json.load(open(os.path.join(ib.SAIDA, f'{ib.ID.split("-")[0]}_03-rios.geojson')))['features']
              for p in [f['properties']] if 'nome_fonte' in p}
    for i, g in gs.items():
        m = l == i
        cont = collections.Counter()
        for nm, x in rios:
            if x.intersects(g):
                cont[nm] += x.intersection(g).length
        proj = [dono[i]] if i in dono else []
        ibge = cont.most_common(1)[0][0] if cont else None
        dec = next((q for q in ib.DECIDIDOS if q['nome_ibge'] == ibge and g.intersects(trecho[q['nome']])), None)
        F.append((g, dict(tipo='cânion ou vale encaixado', nome=' e '.join(proj) or None, rio=dec['nome'] if dec else ibge, rio_nome_fonte=dec['nome_fonte'] if dec else 'IBGE' if ibge else None, rio_ibge=ibge, area_ha=round(g.area / 1e4),
                          profundidade_max_m=round(float(prof[m].max())), profundidade_mediana_m=round(float(np.median(prof[m]))), fundo_m=round(float(z[m].min())),
                          borda_max_m=round(float(topo[m].max())), criterio='mais de 250 m abaixo da superfície que liga as bordas a até 1 km',
                          fonte=FDEM + ('; nome: KML do Lucas e docs/topografia' if proj else '; rio: IBGE'), ano='2010-2014', confirmar=not proj)))
    beira = plan & ndimage.binary_dilation(~plan) & (zs - baixo > 250) & dentro
    ct = [shape(s).buffer(0) for s, v in shapes(plan.astype('u1'), plan, transform=t3)]
    zona = unary_union([shape(s).buffer(45) for s, v in shapes(beira.astype('u1'), beira, transform=t3)])
    lin = [simplify(LineString(a.coords), 40).intersection(zona) for g in ct for a in (g.exterior, *g.interiors) if a.length > 6000]
    lin = [x for g in lin for x in ib.partes(g, 'LineString')]
    lin = [x for x in ib.partes(linemerge(lin), 'LineString') if x.length > 400]
    m = linemerge(lin)
    F.append((m, dict(tipo='borda da serra', km=round(m.length / 1000, 1), criterio='limite do planalto com queda maior que 250 m em até 1 km', fonte=FDEM, ano='2010-2014', confirmar=False)))
    for g in poligonos((zs < 60) & (dg < 3) & dentro, t3, 100):
        F.append((g, dict(tipo='planície', area_ha=round(g.area / 1e4), fonte=FDEM, ano='2010-2014', confirmar=False)))
    for b, (arq, fonte, ano) in ib.BASES.items():
        for cam in ('rel_elemento_fisiografico_natural_p', 'rel_elemento_fisiografico_natural_l', 'rel_pico_p'):
            try:
                fs = list(ib.ler(os.path.join(ib.IBGE, arq), cam))
            except Exception as e:
                if 'could not be opened' not in str(e):
                    raise
                continue
            for p, g in fs:
                if p['nome'] and p['tipoelemnat'] != 'Praia' and g.intersects(A):
                    F.append((g.intersection(A), dict(tipo=(p['tipoelemnat'] or 'pico').lower(), nome=p['nome'].strip(), fonte=fonte, ano=ano, confirmar=False)))
    ib.gravar('09-relevo', F, 45)
    resumo['altitude'] = dict(max_m=round(float(z[dentro].max())), borda_km=round(m.length / 1000, 1), borda_altitude_q10_50_90=[round(float(x)) for x in np.percentile(z[beira], (10, 50, 90))])

    # 10 litoral
    mar = G['faixa_mar']
    F = [(mar, dict(tipo='mar', faixa_km=10, area_km2=round(mar.area / 1e6), fonte=FDEM + ' (máscara de água)', ano='2010-2014', confirmar=False))]
    dm = ndimage.distance_transform_edt(abrir(os.path.join(rec, 'wbm30.tif'), perfil, rasterio.enums.Resampling.nearest) != 1) * 20
    for nome, m, cf in (('praia', (c == 3) & (dm < 260), False), ('duna ou areal', (c == 3) & (dm >= 260), True), ('costão provável', (dm < 160) & (decl > 12) & (c > 0) & (c != 3), True)):
        for g in poligonos(m, t, .5 if nome != 'praia' else 1):
            F.append((g, dict(tipo=nome, area_ha=round(g.area / 1e4, 1), fonte=FS2 if 'cost' not in nome else FDEM + ' (encosta de mais de 12° junto ao mar)', ano='2026' if 'cost' not in nome else '2010-2014', confirmar=cf)))
    for b, (arq, fonte, ano) in ib.BASES.items():
        for cam, tipo in (('rel_elemento_fisiografico_natural_a', 'duna'), ('rel_elemento_fisiografico_natural_p', 'nome de praia'), ('hid_quebramar_molhe_l', 'molhe'), ('hid_foz_maritima_p', 'barra ou foz')):
            try:
                fs = list(ib.ler(os.path.join(ib.IBGE, arq), cam))
            except Exception as e:
                if 'could not be opened' not in str(e):
                    raise
                continue
            for p, g in fs:
                if g.intersects(A) and (tipo not in ('duna', 'nome de praia') or p['tipoelemnat'] == {'duna': 'Duna'}.get(tipo, 'Praia')):
                    F.append((g.intersection(A), dict(tipo=tipo, nome=p['nome'], fonte=fonte, ano=ano, confirmar=False)))
    ib.gravar('10-litoral', F, 10)
    json.dump(resumo, open(os.path.join(ib.SAIDA, '..', 'resumo.json'), 'w'), ensure_ascii=False, indent=1)


def estatistica(v):
    """v = lista de (ha, comprimento, largura, azimute, preenchimento)."""
    faixa = lambda i: [round(float(y), 1) for y in np.percentile([x[i] for x in v], (25, 50, 75))]
    az = [(x[3], x[0]) for x in v if x[3] is not None]
    h = np.histogram([a for a, _ in az], 18, (0, 180), weights=[p for _, p in az])[0]
    return dict(talhoes=len(v), area_ha_q25_50_75=faixa(0), comprimento_m=faixa(1), largura_m=faixa(2),
                faixas_pct=round(100 * float(np.mean([x[1] > 3 * x[2] for x in v]))),
                azimutes_mais_comuns_pct_da_area={f'{10 * i}-{10 * i + 10}': round(100 * float(h[i] / h.sum())) for i in np.argsort(-h)[:4]})


def G_T(p, t):
    col, lin = ~t * (p.x, p.y)
    return int(lin), int(col)


if __name__ == '__main__':
    ib.ID, ib.IBGE, ib.REC, ib.SIDRA, ib.SAIDA = sys.argv[1:]
    ib.CAIXA = tuple(float(x) for x in area.para_geo(area.setor(ib.ID).buffer(12000)).bounds)
    main()
