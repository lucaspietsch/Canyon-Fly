#!/usr/bin/env python3
"""Converte o export.kml do Lucas em ruas da sede, sem importar estradas/trilhas de todo o município.
Conserva vértices e recorta apenas na borda urbana. Na Getúlio, reúne as duas pistas num eixo médio.
"""
from pathlib import Path
import xml.etree.ElementTree as ET
import json, math, unicodedata, collections
ROOT=Path(__file__).resolve().parents[2]
NS={'k':'http://www.opengis.net/kml/2.2'}
LAT,LON,MLAT,MLON=-29.0491915,-50.1451915,110540.,97316.
def normal(t):return ''.join(c for c in unicodedata.normalize('NFD',t.lower()) if unicodedata.category(c)!='Mn')
def coords(el):return [tuple(map(float,a.split(',')[:2])) for a in el.findtext('k:coordinates','',NS).split()]
def local(p):return ((p[0]-LON)*MLON,(p[1]-LAT)*MLAT)
def dentro(p,poly):
 x,y=p;c=False
 for a,b in zip(poly,poly[1:]+poly[:1]):
  if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:c=not c
 return c
def recorta(L,poly):
 runs=[];run=[]
 for A,B in zip(L,L[1:]):
  dx,dy=B[0]-A[0],B[1]-A[1];ts=[0.,1.]
  for C,D in zip(poly,poly[1:]+poly[:1]):
   ex,ey=D[0]-C[0],D[1]-C[1];det=dx*ey-dy*ex
   if abs(det)<1e-20:continue
   cx,cy=C[0]-A[0],C[1]-A[1];t=(cx*ey-cy*ex)/det;u=(cx*dy-cy*dx)/det
   if 0<t<1 and 0<=u<=1:ts.append(t)
  ts=sorted(set(ts))
  for lo,hi in zip(ts,ts[1:]):
   mid=(lo+hi)/2
   if dentro((A[0]+dx*mid,A[1]+dy*mid),poly):
    a=(A[0]+dx*lo,A[1]+dy*lo);b=(A[0]+dx*hi,A[1]+dy*hi)
    if run and math.dist(run[-1],a)>1e-9:runs.append(run);run=[]
    if not run:run=[a]
    run.append(b)
   elif run:runs.append(run);run=[]
 if run:runs.append(run)
 return [L for L in runs if len(L)>1 and sum(math.dist(local(a),local(b)) for a,b in zip(L,L[1:]))>2]
def eixo_getulio(Ls):
 # A avenida é monotônica em longitude neste recorte. Média das pistas quando há mais de um eixo.
 seg=[(a,b) for L in Ls for a,b in zip(L,L[1:]) if abs(a[0]-b[0])>1e-12]
 xs=sorted(set([p[0] for L in Ls for p in L]+[LON+x/MLON for x in range(-1200,1500,10) if any(min(a[0],b[0])<=LON+x/MLON<=max(a[0],b[0]) for a,b in seg)]))
 out=[]
 for x in xs:
  ys=[a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]) for a,b in seg if min(a[0],b[0])-1e-12<=x<=max(a[0],b[0])+1e-12]
  # Compartilhar vértice não dá peso extra à mesma pista.
  ys=sorted(set(round(y,10) for y in ys))
  if ys:out.append((x,sum(ys)/len(ys)))
 return out

def gera(source=ROOT/'docs/cidade/referencias/ruas-centro-export.kml'):
 poly=None
 for pm in ET.parse(ROOT/'data/kml/parque.kml').findall('.//k:Placemark',NS):
  if 'aarea de cambara' in normal(pm.findtext('k:name','',NS)):
   poly=coords(pm.find('.//k:Polygon/k:outerBoundaryIs/k:LinearRing',NS));break
 if not poly:raise ValueError('Polígono urbano da sede ausente')
 vias=[];avenida=[];ids=set();nomes=set();anonimas=0
 allowed={'primary','secondary','tertiary','residential','unclassified','living_street','primary_link','secondary_link','tertiary_link'}
 for pm in ET.parse(source).findall('.//k:Placemark',NS):
  tags={a.attrib['name']:a.findtext('k:value','',NS) for a in pm.findall('k:ExtendedData/k:Data',NS)}
  if tags.get('highway') not in allowed or tags.get('access')=='private':continue
  nome=pm.findtext('k:name','',NS).strip();ident=tags.get('@id','')
  if ident in ids:continue
  for el in pm.findall('.//k:LineString',NS):
   for pts in recorta(coords(el),poly):
    ids.add(ident)
    if normal(nome)=='avenida getulio vargas':avenida.append(pts);continue
    titulo=nome or 'Rua sem nome'
    if not nome:anonimas+=1
    vias.append((titulo,ident,pts));nomes.add(titulo)
 if not avenida:raise ValueError('Avenida Getúlio Vargas não encontrada no recorte')
 eixo=eixo_getulio(avenida)
 vias.insert(0,('Avenida Getúlio Vargas','eixo-medio',eixo))
 ET.register_namespace('',NS['k']);root=ET.Element('{'+NS['k']+'}kml');doc=ET.SubElement(root,'Document');ET.SubElement(doc,'name').text='ruas do centro — KML do Lucas'
 for i,(nome,ident,pts) in enumerate(vias):
  pm=ET.SubElement(doc,'Placemark');ET.SubElement(pm,'name').text=nome+' · '+ident
  ls=ET.SubElement(pm,'LineString');ET.SubElement(ls,'coordinates').text=' '.join(f'{lo:.8f},{la:.8f},0' for lo,la in pts)
 xml=ET.tostring(root,encoding='unicode')
 report={'fonte':'docs/cidade/referencias/ruas-centro-export.kml','trechosUrbanos':len(vias),'nomesDeRuas':len(nomes)+1,'trechosGetulioOriginais':len(avenida),'semNome':anonimas,'vertices':sum(len(v) for _,_,v in vias),'recorte':'aarea de cambara do sul (polígono do jogo)','crs':'WGS84 / longitude,latitude','getulio':'eixo médio das pistas; faixa total de 12 m, canteiro de 1,4 m'}
 return xml,report
if __name__=='__main__':
 xml,report=gera()
 (ROOT/'t3d/src/mundo/dados/kml-cidade.js').write_text('/* GERADO por docs/cidade/importa_ruas_kml.py a partir do KML enviado pelo Lucas. */\nexport const KML_CIDADE = '+json.dumps(xml,ensure_ascii=False)+';\n')
 (ROOT/'docs/cidade/referencias/ruas-centro-importacao.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(report,ensure_ascii=False))
