#!/usr/bin/env python3
"""Seleciona Praia Grande–SC pelo recorte geográfico, preservando as ruas WGS84 do export.
O mesmo export contém uma área em SP, que não pertence a esta importação.
O contorno urbano é uma envoltória das ruas residenciais, não um limite municipal oficial.
"""
from pathlib import Path
import xml.etree.ElementTree as ET
import json,math
from importa_ruas_kml import NS,ROOT,coords,recorta
SOURCE=ROOT/'docs/cidade/referencias/praia-grande-export.kml'
CENTER=(-49.9543,-29.1951)
def perto(p):return math.hypot((p[0]-CENTER[0])*97200,(p[1]-CENTER[1])*110540)<2500

def hull(pts):
 P=sorted(set(pts));cross=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);a=[];b=[]
 for p in P:
  while len(a)>1 and cross(a[-2],a[-1],p)<=0:a.pop()
  a.append(p)
 for p in reversed(P):
  while len(b)>1 and cross(b[-2],b[-1],p)<=0:b.pop()
  b.append(p)
 return a[:-1]+b[:-1]
def gera(source=SOURCE,*,center=CENTER,regiao='praia-grande-sc',nome='Praia Grande SC',rotulo='Praia Grande–SC',raio=2500,larguras=False,uf='SC'):
 perto=lambda p:math.hypot((p[0]-center[0])*97200,(p[1]-center[1])*110540)<raio
 features=[];res=[];allowed={'primary','secondary','tertiary','residential','unclassified','living_street','primary_link','secondary_link','tertiary_link'}
 for pm in ET.parse(source).findall('.//k:Placemark',NS):
  tags={a.attrib['name']:a.findtext('k:value','',NS) for a in pm.findall('k:ExtendedData/k:Data',NS)}
  if tags.get('highway') not in allowed or tags.get('access')=='private':continue
  for ls in pm.findall('.//k:LineString',NS):
   p=coords(ls)
   if not any(perto(q) for q in p):continue
   features.append((pm.findtext('k:name','',NS),tags.get('@id',''),p,3.5 if tags.get('oneway')=='yes' else 8))
   if tags.get('highway') in {'residential','living_street'}:res.extend(q for q in p if perto(q))
 poly=hull(res)
 if len(poly)<3:raise ValueError('Rede residencial de '+nome+' não encontrada')
 # Pequena margem para não cortar as ruas nas extremidades da envoltória.
 poly=[(center[0]+(x-center[0])*1.04,center[1]+(y-center[1])*1.04) for x,y in poly]
 vias=[]
 for titulo,ident,L,largura in features:
  for i,pts in enumerate(recorta(L,poly)):vias.append((titulo or 'Rua sem nome',ident+(':'+str(i) if i else ''),pts,largura))
 ET.register_namespace('',NS['k']);root=ET.Element('{'+NS['k']+'}kml');doc=ET.SubElement(root,'Document');ET.SubElement(doc,'name').text='ruas de '+nome
 def pm(nome):
  p=ET.SubElement(doc,'Placemark');ET.SubElement(p,'name').text=nome;ex=ET.SubElement(p,'ExtendedData');t=ET.SubElement(ex,'Data',name='regiao');ET.SubElement(t,'value').text=regiao;return p
 p=pm('Cidade '+nome);pg=ET.SubElement(p,'Polygon');outer=ET.SubElement(pg,'outerBoundaryIs');ring=ET.SubElement(outer,'LinearRing');ET.SubElement(ring,'coordinates').text=' '.join(f'{x:.8f},{y:.8f},0' for x,y in poly+[poly[0]])
 for titulo,ident,L,largura in vias:
  p=pm(titulo+' · '+uf+' · '+ident);
  if larguras:
   v=ET.SubElement(p.find('ExtendedData'),'Data',name='larguraM');ET.SubElement(v,'value').text=str(largura)
  ls=ET.SubElement(p,'LineString');ET.SubElement(ls,'coordinates').text=' '.join(f'{x:.8f},{y:.8f},0' for x,y in L)
 best=(1e99,None)
 for _,_,L,_ in vias:
  for a,b in zip(L,L[1:]):
   ax,ay=(a[0]-center[0])*97200,(a[1]-center[1])*110540;dx,dy=(b[0]-a[0])*97200,(b[1]-a[1])*110540;t=max(0,min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy or 1)));q=(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]));dist=math.hypot(ax+t*dx,ay+t*dy)
   if dist<best[0]:best=(dist,q)
 p=pm('Chegada '+nome);point=ET.SubElement(p,'Point');ET.SubElement(point,'coordinates').text=f'{best[1][0]:.8f},{best[1][1]:.8f},0'
 report={'fonte':str(Path(source).resolve().relative_to(ROOT)),'regiao':rotulo,'trechos':len(vias),'nomes':len(set(n for n,_,_,_ in vias)),'vertices':sum(len(L) for _,_,L,_ in vias),'contorno':'envoltória das ruas residenciais em até 2,5 km do centro; não é limite municipal','chegada':best[1]}
 return ET.tostring(root,encoding='unicode'),report
if __name__=='__main__':
 xml,report=gera();(ROOT/'t3d/src/mundo/dados/kml-praia-grande.js').write_text('/* GERADO por docs/cidade/importa_praia_grande.py. Somente o recorte de Praia Grande–SC. */\nexport const KML_PRAIA_GRANDE = '+json.dumps(xml,ensure_ascii=False)+';\n');(ROOT/'docs/cidade/referencias/praia-grande-importacao.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False))
