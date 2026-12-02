#!/usr/bin/env python3
"""Ruas da sede de Jaquirana–RS, preservando o export municipal original."""
import json
from importa_praia_grande import gera as importa
from importa_ruas_kml import ROOT
SOURCE=ROOT/'docs/cidade/referencias/jaquirana-export.kml'
def gera():
 return importa(SOURCE,center=(-50.3594,-28.8834),regiao='jaquirana-rs',nome='Jaquirana RS',rotulo='Jaquirana–RS',larguras=True,uf='RS')
if __name__=='__main__':
 xml,report=gera()
 (ROOT/'t3d/src/mundo/dados/kml-jaquirana.js').write_text('/* GERADO por docs/cidade/importa_jaquirana.py. Recorte urbano de Jaquirana–RS. */\nexport const KML_JAQUIRANA = '+json.dumps(xml,ensure_ascii=False)+';\n')
 (ROOT/'data/kml/jaquirana.kml').write_text(xml+'\n')
 (ROOT/'docs/cidade/referencias/jaquirana-importacao.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(report,ensure_ascii=False))
