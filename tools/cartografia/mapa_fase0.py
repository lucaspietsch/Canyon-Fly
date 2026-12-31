"""Mapa e áreas da Fase 0. Uso: python3 mapa_fase0.py PASTA_DE_DADOS SAIDA.png
Relevo: Copernicus GLO-30 em visão reduzida (1/8), por Range. Costa e lagoas: máscara de água (WBM) do mesmo DEM."""
import json, os, sys, urllib.error
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from cog import Cog

AQUI = os.path.dirname(os.path.abspath(__file__))
B = 'https://copernicus-dem-30m.s3.amazonaws.com/'
KLAT, COS = 110.85, np.cos(np.radians(29.0))        # km por grau de latitude perto de 29 S
N, S, O, L = -27.72, -30.32, -51.62, -48.30           # moldura
PX = .2                                               # km por pixel
W, H = int((L - O) * 111.32 * COS / PX), int((N - S) * KLAT / PX)
lat = N - (np.arange(H) + .5) * PX / KLAT
lon = O + (np.arange(W) + .5) * PX / (111.32 * COS)
ACEL = PX * PX * np.cos(np.radians(lat)) / COS        # km2 por pixel, corrigido pela latitude


def xy(la, lo):
    return (lo - O) * 111.32 * COS / PX, (N - la) * KLAT / PX


def carregar(dados):
    os.makedirs(dados, exist_ok=True)
    alt, agua, lidos = np.zeros((H, W), 'f4'), np.ones((H, W), 'u1'), 0
    for la in range(28, 32):
        for lo in range(49, 53):
            # a célula Sxx cobre de -xx a -(xx-1); Wyyy cobre de -yyy a -(yyy-1)
            nome = f'Copernicus_DSM_COG_10_S{la:02}_00_W{lo:03}_00'
            arq = os.path.join(dados, nome + '_r8.npz')
            if not os.path.exists(arq):
                try:
                    d = Cog(f'{B}{nome}_DEM/{nome}_DEM.tif')
                except urllib.error.HTTPError as e:
                    if e.code == 404:                 # célula só de mar: não existe no produto
                        continue
                    raise
                m = Cog(f'{B}{nome}_DEM/AUXFILES/{nome}_WBM.tif')
                n = len(d.niveis) - 1
                a = d.janela(n, 0, 0, *d.forma(n))[:, :, 0]
                w = m.janela(0, 0, 0, *m.forma(0))[::8, ::8, 0]
                np.savez_compressed(arq, a=a, w=w)
                lidos += d.lidos + m.lidos
            z = np.load(arq)
            li = np.where((lat <= -la + 1) & (lat > -la))[0]
            co = np.where((lon >= -lo) & (lon < -lo + 1))[0]
            if len(li) and len(co):
                f = z['a'].shape[0]
                i = ((-la + 1 - lat[li]) * f).astype(int).clip(0, f - 1)
                j = ((lon[co] + lo) * f).astype(int).clip(0, f - 1)
                alt[np.ix_(li, co)] = z['a'][np.ix_(i, j)]
                agua[np.ix_(li, co)] = z['w'][np.ix_(i, j)]
    return alt, agua, lidos


def mascara(pts):
    im = Image.new('1', (W, H))
    ImageDraw.Draw(im).polygon([xy(*p) for p in pts], fill=1)
    return np.array(im)


def dilatar(m, km):
    r = int(round(km / PX))
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    d = np.zeros((H + 2 * r, W + 2 * r), 'f4')
    d[:2 * r + 1, :2 * r + 1] = x * x + y * y <= r * r
    f = np.fft.irfft2(np.fft.rfft2(np.pad(m.astype('f4'), ((0, 2 * r), (0, 2 * r)))) * np.fft.rfft2(d), d.shape)
    return f[r:r + H, r:r + W] > .5


def borda(m, e=1):
    b = np.zeros_like(m)
    for d in range(1, e + 1):
        for ax in (0, 1):
            for s in (d, -d):
                b |= m & ~np.roll(m, s, ax)
    return b


def main():
    dados, saida = sys.argv[1:3]
    cfg = json.load(open(os.path.join(AQUI, 'setores.json')))
    alt, agua, lidos = carregar(dados)
    # a máscara do DEM classifica o Guaíba e a Lagoa dos Patos como 'oceano'; aqui contam como água interior
    agua[(agua == 1) & (lon < -50.5)[None, :]] = 2
    mar = agua == 1
    vs = cfg['vertices']
    ext = cfg['extensao_vacaria']
    k = [v[0] for v in vs].index(ext['entre'][1])
    pol = [v[1:] for v in vs]
    polv = pol[:k] + [ext['vertice'][1:]] + pol[k:]
    costa = dilatar(~mar, cfg['faixa_mar_km']) & mar
    # a faixa de mar só vale no trecho de costa entre as margens sul e norte do polígono
    ls, ln = min(p[0] for p in pol) - 10 / KLAT, max(p[0] for p in pol) + 10 / KLAT
    costa &= ((lat > ls) & (lat < ln))[:, None]
    P, PV = mascara(pol), mascara(polv)
    A = dilatar(P, cfg['margem_km']) | costa
    AV = dilatar(PV, cfg['margem_km']) | costa
    km2 = lambda m: float((m * ACEL[:, None]).sum())
    r = {'poligono': km2(P), 'com_vacaria': km2(PV), 'area_total': km2(A), 'area_total_com_vacaria': km2(AV),
         'terra': km2(A & ~mar), 'mar': km2(A & mar)}
    donos = np.zeros((H, W), int)
    for i, s in enumerate(cfg['setores'], 1):
        donos[mascara(s['poligono']) & (donos == 0)] = i
        m = donos == i
        r[s['id']] = {'total': km2(m & A), 'terra': km2(m & A & ~mar), 'mar': km2(m & A & mar), 'total_com_vacaria': km2(m & AV)}
    r['sem_setor'] = km2(AV & (donos == 0))
    dentro = {c[0]: bool(P[int(xy(*c[1:])[1]), int(xy(*c[1:])[0])]) for c in cfg['outras_cidades'] + [ext['vertice']]}
    print(json.dumps({'km2': r, 'dentro_do_poligono': dentro, 'bytes_lidos': lidos}, ensure_ascii=False, indent=1))

    gy, gx = np.gradient(alt, PX * 1000)
    luz = np.clip(.78 + (gx + gy) * 1.6, .45, 1.08)   # sol a noroeste
    # tons em degraus: mantém o PNG leve e a paleta fiel às cores dos setores
    base = np.interp(alt, [0, 100, 600, 1000, 1800], [236, 230, 214, 200, 182])
    img = np.repeat((np.round(base * luz / 11) * 11)[:, :, None], 3, 2)
    for i, s in enumerate(cfg['setores'], 1):
        c = np.array([int(s['cor'][j:j + 2], 16) for j in (1, 3, 5)])
        m = (donos == i) & AV
        f = np.where(A, .42, .20)[m][:, None]
        img[m] = img[m] * (1 - f) + c * f
    img[mar] = img[mar] * .35 + np.array([176, 205, 226]) * .65
    img[agua == 2] = img[agua == 3] = (96, 150, 190)
    img[borda(~mar)] = (40, 70, 100)
    listras = (np.add.outer(np.arange(H), np.arange(W)) // 9) % 2 == 0
    for i in range(1, len(cfg['setores']) + 1):
        img[borda((donos == i) & AV)] = (255, 255, 255)
    img[borda(A, 2)] = (90, 20, 20)
    img[borda(AV, 2) & ~borda(A, 2) & ~A & listras] = (90, 20, 20)
    im = Image.fromarray(img.clip(0, 255).astype('u1'))
    PE = 150
    q = Image.new('RGB', (W, H + PE), 'white')
    q.paste(im, (0, 0))
    d = ImageDraw.Draw(q)
    fo = lambda t, b=True: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if b else ''}.ttf", t)
    tx = lambda p, t, f, **k: d.text(p, t, font=f, fill=k.pop('fill', 'black'), stroke_width=3, stroke_fill='white', **k)
    pts = [xy(*p) for p in pol]
    d.line(pts + pts[:1], fill='black', width=4)
    va, vb, vv = xy(*pol[k - 1]), xy(*pol[k]), xy(*ext['vertice'][1:])
    for a, b in ((va, vv), (vv, vb)):
        n = int(np.hypot(b[0] - a[0], b[1] - a[1]) // 12)
        for i in range(0, n, 2):
            d.line([tuple(a[j] + (b[j] - a[j]) * (i + e) / n for j in (0, 1)) for e in (0, 1)], fill='black', width=3)
    lado = {'Porto Alegre': 'rb', 'Garopaba': 'e', 'São Joaquim': 'e', 'Caxias do Sul': 'e', 'Urubici': 'c', 'Vacaria': 'c',
            'Jacinto Machado': 'c', 'Osório': 'e', 'Tubarão': 'e', 'S. Francisco de Paula': 'e'}
    for nome, la, lo in vs + [ext['vertice']] + cfg['outras_cidades']:
        x, y = xy(la, lo)
        forte = any(nome == v[0] for v in vs)
        R = 7 if forte else 5
        d.ellipse([x - R, y - R, x + R, y + R], fill='black' if forte else 'white', outline='black', width=2)
        pos, anc = {'e': ((x - 12, y), 'rm'), 'c': ((x, y - 11), 'mb'), 'rb': ((x, y + 11), 'mt')}.get(lado.get(nome), ((x + 12, y), 'lm'))
        tx(pos, nome, fo(19 if forte else 16, forte), anchor=anc)
    for i, s in enumerate(cfg['setores'], 1):
        li, co = np.where((donos == i) & A & ~mar)
        dx, dy = {1: (-60, 40), 2: (-10, -45), 3: (30, 60), 4: (20, -50), 5: (-40, 20)}[i]
        x, y = np.median(co) + dx, np.median(li) + dy
        d.ellipse([x - 24, y - 24, x + 24, y + 24], fill=s['cor'], outline='white', width=3)
        d.text((x, y), str(i), font=fo(28), fill='white', anchor='mm')
    d.text((W - 60, 66), 'N', font=fo(30), fill='black', anchor='mt')
    d.polygon([(W - 60, 18), (W - 76, 60), (W - 60, 50), (W - 44, 60)], fill='black')
    x0, y0 = W - 330, H - 40
    for i in range(2):
        d.rectangle([x0 + i * 125, y0, x0 + (i + 1) * 125, y0 + 9], fill='black' if i == 0 else 'white', outline='black')
        d.text((x0 + i * 125, y0 - 4), str(i * 25), font=fo(16, 0), fill='black', anchor='mb')
    d.text((x0 + 250, y0 - 4), '50 km', font=fo(16, 0), fill='black', anchor='mb')
    for i, s in enumerate(cfg['setores'], 1):
        x, y = 16 + ((i - 1) % 3) * W // 3, H + 12 + ((i - 1) // 3) * 28
        d.rectangle([x, y + 2, x + 18, y + 18], fill=s['cor'])
        mil = f"{r[s['id']]['total']:,.0f}".replace(',', '.')
        d.text((x + 26, y), f"{i}. {s['nome']}: {mil} km²", font=fo(15, 0), fill='black')
    d.text((16, H + 74), 'Linha preta: polígono pedido. Linha vinho: margem de 10 km + 10 km de mar. Tracejado e tom claro: extensão proposta para incluir Vacaria.', font=fo(14, 0), fill='black')
    d.text((16, H + 96), 'Relevo, costa e lagoas: Copernicus WorldDEM-30 (GLO-30, dados de 2010-2014) e sua máscara de água. © DLR e.V. 2010-2014 e © Airbus Defence and Space', font=fo(12, 0), fill='#333')
    d.text((16, H + 112), 'GmbH 2014-2018, fornecido sob o COPERNICUS pela União Europeia e ESA; todos os direitos reservados. Sedes: municipios-brasileiros (MIT), a conferir com o IBGE.', font=fo(12, 0), fill='#333')
    d.text((16, H + 128), 'Estradas, rios e limites municipais não desenhados: OSM e IBGE estão bloqueados neste ambiente.', font=fo(12, 0), fill='#333')
    cs = sorted(q.getcolors(1 << 24), reverse=True)[:256]
    pal = Image.new('P', (1, 1))
    pal.putpalette([v for _, c in cs for v in c])
    q.quantize(palette=pal, dither=Image.Dither.NONE).save(saida, optimize=True)


if __name__ == '__main__':
    main()
