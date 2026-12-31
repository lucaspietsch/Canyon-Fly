"""Camadas que vêm de bases prontas do IBGE: cidades, estradas, rios e lagos. Corta pelo setor, simplifica e grava GeoJSON.
Uso: python camadas_ibge.py SETOR PASTA_IBGE PASTA_RECORTES SIDRA.json SAIDA"""
import collections, glob, json, os, sys
import numpy as np
import rasterio
from pyogrio.raw import read
from rasterio.features import shapes
from scipy import ndimage
from shapely import from_wkb, make_valid, simplify
from shapely.geometry import LineString, Point, mapping, shape
from shapely.ops import linemerge, substring, unary_union
import area

SC, RS = 'BC25_SC', 'BC100_RS'
BASES = {SC: ('bc25_sc_2020-10-01/bc25_sc_2020-10-01.gpkg', 'IBGE BC25 Santa Catarina 1:25.000', '2020 (ortofotos de 2010-2012)'),
         RS: ('bc100rs/bc100_rs_2021-09-30.gpkg', 'IBGE BC100 Rio Grande do Sul 1:100.000', '2021 (imagens de 2013 a 2020)')}

# Trechos com nome decidido pelo Lucas (só o trecho; o resto da linha fica com o nome do IBGE e confirmar).
# Início: a linha do IBGE cruza a borda do cânion (data/kml/bordas-itaimbezinho.kml). Fim: sai do cânion medido no DEM (camada 09).
DECIDIDOS = [dict(base=SC, nome_ibge='Rio Pavão', nome='Rio do Boi', nome_fonte='Lucas, 31/12/2026', inicio=(-50.08031, -29.15937), fim=(-50.05528, -29.20371),
                  nota='o IBGE chama de Rio Pavão; no cânion Itaimbezinho o nome é Rio do Boi. Falta confirmar onde o nome muda fora do cânion')]


def dividir(b, nome, l, p):
    """Separa o trecho decidido do resto da linha."""
    for d in DECIDIDOS:
        if d['nome_ibge'] != nome:
            continue
        if d['base'] != b:                        # a outra base desenha o mesmo rio acima do cânion
            if l.distance(area.para_utm(Point(d["inicio"]))) < 1000:
                p = {**p, 'nota_nome': d['nota'], 'confirmar': True}
            continue
        m = max(partes(l, 'LineString'), key=lambda x: x.length)
        a, z = (area.para_utm(Point(d[k])) for k in ('inicio', 'fim'))
        if max(m.distance(a), m.distance(z)) > 60:
            continue
        s0, s1 = sorted((m.project(a), m.project(z)))
        resto = [x for x in partes(l, 'LineString') if x is not m] + [substring(m, 0, s0), substring(m, s1, m.length)]
        meio = substring(m, s0, s1)
        yield meio, {**p, 'nome': d['nome'], 'nome_fonte': d['nome_fonte'], 'nome_ibge': nome, 'km_no_setor': round(meio.length / 1000, 1), 'foz_no_mar': False}
        for x in resto:
            yield x, {**p, 'km_no_setor': round(x.length / 1000, 1), 'nota_nome': d['nota'], 'confirmar': True}
        return
    yield l, p


def ler(arq, camada=None):
    m, _, g, d = read(arq, layer=camada, bbox=CAIXA)
    c = dict(zip(m['fields'], d))
    for i, w in enumerate(g):
        if w is not None:
            yield {k: (None if v[i] is None or v[i] != v[i] else v[i]) for k, v in c.items()}, area.para_utm(make_valid(from_wkb(w)))


def gravar(nome, feicoes, tol=15):
    """feicoes = (geometria UTM, propriedades). Toda feição leva fonte, ano e confirmar."""
    r = []
    for g, p in feicoes:
        assert {'fonte', 'ano', 'confirmar'} <= p.keys(), p
        if tol and g.geom_type not in ('Point', 'MultiPoint'):
            g = simplify(g, tol)
        if g.is_empty:
            continue
        g = mapping(area.para_geo(g))
        arr = lambda c: [arr(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 5), round(c[1], 5)]
        if g['type'] == 'GeometryCollection':
            continue
        g['coordinates'] = arr(g['coordinates'])
        r.append({'type': 'Feature', 'properties': {k: v.item() if hasattr(v, 'item') else v for k, v in p.items() if v is not None}, 'geometry': g})
    f = os.path.join(SAIDA, f'{ID.split("-")[0]}_{nome}.geojson')
    json.dump({'type': 'FeatureCollection', 'name': nome, 'features': r}, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{nome}: {len(r)} feições, {os.path.getsize(f) / 1e6:.2f} MB', collections.Counter(x['properties'].get('tipo') for x in r).most_common(12))


def mar(wbm):
    """Faixa de mar até 10 km da costa, da máscara do DEM (classe 1)."""
    with rasterio.open(wbm) as d:
        m, t = d.read(1) == 1, d.transform
    faixa = m & (ndimage.distance_transform_edt(m) * 30 <= area.CFG['faixa_mar_km'] * 1000)
    todo = unary_union([shape(g).buffer(0) for g, v in shapes(m.astype('u1'), m, transform=t)])
    return unary_union([shape(g).buffer(0) for g, v in shapes(faixa.astype('u1'), faixa, transform=t)]), todo


def partes(g, tipo):
    gs = getattr(g, 'geoms', [g])
    return [x for x in gs if x.geom_type == tipo and not x.is_empty]


def main():
    I = lambda p: os.path.join(IBGE, p)
    faixa, todo_mar = mar(os.path.join(REC, 'wbm30.tif'))
    A = area.setor(ID, faixa)
    A = max(partes(A, 'Polygon'), key=lambda g: g.area)
    terra = A.difference(todo_mar)
    json.dump({'setor': mapping(A), 'terra': mapping(terra), 'faixa_mar': mapping(faixa.intersection(A))}, open(os.path.join(REC, 'area_utm.json'), 'w'))
    print('setor km2', A.area / 1e6, 'terra', terra.area / 1e6)

    # municípios
    F, muns, sid = [], {}, json.load(open(SIDRA))
    for uf in ('RS', 'SC'):
        for p, g in ler(I(f'{uf}_Municipios_2025/{uf}_Municipios_2025.shp')):
            c = g.intersection(A)
            if c.area > 1e4:
                muns[f"{p['NM_MUN']} ({uf})"] = g
                pop = sid[f"{p['NM_MUN']} ({uf})"]['populacao']
                F.append((c, dict(tipo='município', nome=p['NM_MUN'], uf=uf, codigo_ibge=p['CD_MUN'], area_km2=round(g.area / 1e6, 1),
                                  parte_no_setor_pct=round(100 * c.area / g.area), populacao_2022=int(pop['População residente']), hab_km2_2022=pop['Densidade demográfica'],
                                  fonte='IBGE Malha Municipal; Censo 2022 (SIDRA 4714)', ano='2025', confirmar=False)))
    gravar('00-municipios', F, 60)

    # 1 cidades
    F, sedes = [], []
    urb = [(p, g) for p, g in ler(glob.glob(I('AreasUrbanizadas2022_Brasil/*/*.shp'))[0]) if g.intersects(A)]
    for nome, m in muns.items():
        grupos = collections.defaultdict(list)
        for p, g in urb:
            if m.contains(g.representative_point()):
                grupos[p['Densidade'], p['Tipo'], p['DataImagem']].append(g)
        for (dens, tipo, dt), gs in grupos.items():
            g = unary_union(gs).intersection(A)
            if g.area > 0:
                F.append((g, dict(tipo='mancha urbana', municipio=nome, densidade=dens, classe=tipo, area_ha=round(g.area / 1e4, 1),
                                  fonte='IBGE Áreas Urbanizadas do Brasil 2022', ano=dt, confirmar=False)))
    for uf in ('RS', 'SC'):
        for p, g in ler(I(f'{uf}_bairros_CD2022/{uf}_bairros_CD2022.shp')):
            c = g.intersection(A)
            if c.area > 1e4:
                F.append((c, dict(tipo='bairro', nome=p['NM_BAIRRO'], municipio=f"{p['NM_MUN']} ({uf})", fonte='IBGE Malha de Bairros, Censo 2022', ano='2022', confirmar=False)))
    for p, g in ler(I('Localidades_Brasil_gpkg/BR_localidades_2022.gpkg')):
        if g.within(A) and not any(w in p['NM_LOCALIDADE'] for w in ('Fazenda', 'Sítio', 'Granja', 'Estância')):      # sem nome de propriedade rural
            sede = p['CT_LOCALIDADE'] == 'Cidade'
            mun = f"{p['NM_MUN']} ({p['SIGLA_UF']})"
            pop = sid.get(mun, {}).get('populacao', {}) if sede else {}
            F.append((g, dict(tipo='sede municipal' if sede else 'localidade', categoria=p['CT_LOCALIDADE'], nome=p['NM_LOCALIDADE'], municipio=mun,
                              populacao_municipio_2022=pop.get('População residente'), hab_km2_municipio_2022=pop.get('Densidade demográfica'),
                              fonte='IBGE Localidades do Brasil 2022', ano='2022', confirmar=False)))
    gravar('01-cidades', F, 12)

    # 2 estradas e pontes
    F = []
    for b, (arq, fonte, ano) in BASES.items():
        grupos = collections.defaultdict(list)
        for p, g in ler(I(arq), 'rod_trecho_rodoviario_l'):
            c = g.intersection(A)
            if c.is_empty:
                continue
            prin = p['jurisdicao'] in ('Federal', 'Estadual/Distrital') or p['revestimento'] == 'Pavimentado'
            grupos[prin, p.get('sigla'), p['jurisdicao'], p['revestimento'], p['situacaofisica']] += partes(c, 'LineString')
        for (prin, sigla, j, rev, sit), gs in grupos.items():
            m = linemerge(gs) if len(gs) > 1 else gs[0]
            F.append((m, dict(tipo='estrada principal' if prin else 'estrada local', sigla=sigla, jurisdicao=j, revestimento=rev, situacao=sit,
                              km=round(m.length / 1000, 1), fonte=fonte, ano=ano, confirmar=rev in (None, 'Desconhecido'))))
        for cam, t in (('tra_ponte_p', 'ponte'), ('tra_ponte_l', 'ponte'), ('tra_passagem_elevada_viaduto_p', 'viaduto'),
                       ('tra_passagem_elevada_viaduto_l', 'viaduto'), ('tra_tunel_l', 'túnel'), ('fer_trecho_ferroviario_l', 'ferrovia')):
            try:
                fs = list(ler(I(arq), cam))
            except Exception as e:      # a BC100 RS não tem algumas dessas camadas
                if 'could not be opened' not in str(e):
                    raise
                continue
            for p, g in fs:
                if g.intersects(A):
                    F.append((g.interpolate(.5, normalized=True) if t != 'ferrovia' and 'Line' in g.geom_type else g,
                              dict(tipo=t, nome=p['nome'], extensao_m=round(g.length) or None, fonte=fonte, ano=ano, confirmar=False)))
    gravar('02-estradas', F, 20)

    # 4 lagos (antes dos rios, porque a largura do rio sai dos polígonos de água)
    F, corpos = [], []
    for b, (arq, fonte, ano) in BASES.items():
        for p, g in ler(I(arq), 'hid_massa_dagua_a'):
            c = g.intersection(A)
            n = p['nome']
            if c.area < 2000 or n == 'Oceano Atlântico' or p['tipomassadagua'] == 'Oceano':
                continue
            rio = p['tipomassadagua'] == 'Rio' or (n or '').startswith(('Rio', 'Arroio'))
            tipo = 'rio (leito largo)' if rio else 'lagoa' if 'Lago' in (p['tipomassadagua'] or '') or (n or '').startswith('Lago') else \
                'represa ou açude' if p['tipomassadagua'] == 'Represa/açude' or (n or '').startswith('Barragem') else 'corpo de água sem tipo na fonte'
            if rio:
                corpos.append(g)         # só leito de rio conta na largura; lagoa atravessada não
            if (n or '').startswith('Açude'):
                n = None                 # nome de pessoa: não publicar
            F.append((c, dict(tipo=tipo, nome=n, area_ha=round(c.area / 1e4, 1), fonte=fonte, ano=ano, confirmar=tipo.startswith('corpo'))))
    for p, g in ler(I('vege_area/vege_area.shp')):
        c = g.intersection(terra)
        if c.area > 1e4 and p['cd_fito'] == 'P' and 'Pa' in p['leg_carga'].split('.')[0]:
            F.append((c, dict(tipo='banhado provável', legenda_ibge=p['leg_carga'], area_ha=round(c.area / 1e4),
                              nota='área com influência fluvial ou lacustre no mapa do IBGE; mistura uso agropecuário',
                              fonte='IBGE Vegetação 1:250.000, versão 2026', ano='2026', confirmar=True)))
    gravar('04-lagos', F, 12)
    agua = unary_union([c.buffer(1) for c in corpos])

    # 3 rios
    F = []
    trechos = collections.defaultdict(list)
    for b, (arq, fonte, ano) in BASES.items():
        for p, g in ler(I(arq), 'hid_trecho_drenagem_l'):
            c = g.intersection(A)
            if p['nome'] and p['nome'] != 'Oceano Atlântico' and not c.is_empty:
                trechos[b, p['nome']] += partes(c, 'LineString')
    for (b, nome), gs in sorted(trechos.items()):
        u = unary_union(gs)
        grupos = partes(unary_union([g.buffer(400) for g in gs]), 'Polygon')      # homônimos distantes viram feições separadas
        for z in grupos:
            m = [g for g in gs if g.intersects(z)]
            l = linemerge(m) if len(m) > 1 else m[0]
            larg = []
            for x in partes(l, 'LineString'):
                for s in np.arange(100, x.length, 200):
                    q = x.interpolate(s)
                    if agua.contains(q):
                        a, c = x.interpolate(s - 5), x.interpolate(min(s + 5, x.length))
                        dx, dy = c.x - a.x, c.y - a.y
                        n = np.hypot(dx, dy) or 1
                        corte = LineString([(q.x - dy / n * 400, q.y + dx / n * 400), (q.x + dy / n * 400, q.y - dx / n * 400)]).intersection(agua)
                        larg.append(next((k.length for k in partes(corte, 'LineString') if k.distance(q) < 1), np.nan))
            larg = np.array([v for v in larg if v == v and v < 700])
            foz = l.distance(todo_mar) < 300
            F += dividir(b, nome, l, dict(tipo='rio', nome=nome, km_no_setor=round(l.length / 1000, 1), foz_no_mar=bool(foz),
                              largura_mediana_m=round(float(np.median(larg))) if len(larg) >= 3 else None,
                              largura_max_m=round(float(np.percentile(larg, 95))) if len(larg) >= 3 else None,
                              largura_nota=None if len(larg) >= 3 else 'estreito demais para ter leito desenhado na fonte',
                              fonte=BASES[b][1], ano=BASES[b][2], confirmar=False))
    gravar('03-rios', F, 20)


if __name__ == '__main__':
    ID, IBGE, REC, SIDRA, SAIDA = sys.argv[1:]
    os.makedirs(SAIDA, exist_ok=True)
    b = area.para_geo(area.setor(ID).buffer(12000)).bounds
    CAIXA = tuple(float(x) for x in b)
    main()
