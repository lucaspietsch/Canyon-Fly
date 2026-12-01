#!/usr/bin/env python3
"""Ruas da sede de Jacinto Machado–SC, a partir do KML fornecido pelo Lucas."""
import json
from importa_praia_grande import gera as importa
from importa_ruas_kml import ROOT
SOURCE=ROOT/'docs/cidade/referencias/jacinto-machado-export.kml'
def gera():
 return importa(SOURCE,center=(-49.76126,-29.00030),regiao='jacinto-machado-sc',nome='Jacinto Machado SC',rotulo='Jacinto Machado–SC',larguras=True)
if __name__=='__main__':
 xml,report=gera()
 (ROOT/'t3d/src/mundo/dados/kml-jacinto-machado.js').write_text('/* GERADO por docs/cidade/importa_jacinto_machado.py. Ruas da sede de Jacinto Machado–SC. */\nexport const KML_JACINTO_MACHADO = '+json.dumps(xml,ensure_ascii=False)+';\n')
 (ROOT/'docs/cidade/referencias/jacinto-machado-importacao.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(report,ensure_ascii=False))
