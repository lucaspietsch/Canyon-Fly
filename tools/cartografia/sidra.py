"""Produção agrícola, silvicultura e população por município (API do SIDRA/IBGE).
Uso: python sidra.py SAIDA.json COD_MUN[,COD_MUN...]"""
import json, sys, urllib.request

TAB = {'lavoura_temporaria_ha': 't/1612/{n}/v/109/p/last/c81/all', 'lavoura_permanente_ha': 't/1613/{n}/v/2313/p/last/c82/all',
       'silvicultura_ha': 't/5930/{n}/v/6549/p/last/c734/all', 'populacao': 't/4714/{n}/v/93,6318,614/p/last'}


def main():
    muns, r = 'n6/' + sys.argv[2], {}
    for k, t in TAB.items():
        with urllib.request.urlopen('https://apisidra.ibge.gov.br/values/' + t.format(n=muns), timeout=90) as f:
            linhas = json.load(f)[1:]
        for x in linhas:
            if x['V'] in ('-', '..', '...', 'X', '0'):
                continue
            item = x.get('D4N') or x['D2N']
            r.setdefault(x['D1N'], {}).setdefault(k, {'ano': x['D3N']})[item] = float(x['V'])
    json.dump(r, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
