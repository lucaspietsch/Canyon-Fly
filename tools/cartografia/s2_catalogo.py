"""Lista cenas Sentinel-2 L2A do bucket público sentinel-cogs e ordena por nuvem.
Uso: python3 s2_catalogo.py ANO TILES MESES > cenas.tsv    (ex.: 2026 22JEN,22JFN 1,4,7,10)
Só lê a listagem e o JSON de cada cena (cerca de 22 KB cada). Uma cena quase vazia aparece com 0% de
nuvem; por isso a cobertura do quadro é medida pela área imageada e filtrada (mínimo 70%)."""
import json, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

S = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'


def ler(u):
    with urllib.request.urlopen(u, timeout=60) as f:
        return f.read().decode()


def area(g):
    ps = [g['coordinates'][0]] if g['type'] == 'Polygon' else [p[0] for p in g['coordinates']]
    return sum(abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2 for p in ps)


def cena(j):
    t, m, p = j
    try:
        d = json.loads(ler(S + p + p.split('/')[-2] + '.json'))
    except OSError as e:
        print('sem metadado:', p, e, file=sys.stderr)
        return None
    q = d['properties']
    return t, m, p.split('/')[-2], q['eo:cloud_cover'], area(d['geometry'])


def main():
    ano, tiles, meses = sys.argv[1], sys.argv[2].split(','), sys.argv[3].split(',')
    fila = []
    for t in tiles:
        for m in meses:
            x = ler(f'{S}?list-type=2&delimiter=/&prefix=sentinel-s2-l2a-cogs/{t[:2]}/{t[2]}/{t[3:]}/{ano}/{m}/')
            fila += [(t, int(m), p) for p in re.findall(r'<Prefix>([^<]*L2A/)', x)]
    with ThreadPoolExecutor(8) as ex:
        r = [c for c in ex.map(cena, fila) if c]
    maior = {t: max(c[4] for c in r if c[0] == t) for t in {c[0] for c in r}}
    print('tile\tmes\tcena\tnuvem_%\tquadro_coberto_%')
    for t, m, n, nuvem, a in sorted(r, key=lambda c: (c[0], c[1], c[3])):
        if a / maior[t] >= .7:
            print(f'{t}\t{m}\t{n}\t{nuvem:.1f}\t{100 * a / maior[t]:.0f}')


if __name__ == '__main__':
    main()
