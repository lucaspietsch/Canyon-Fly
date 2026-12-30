"""Drenagem do Itaimbezinho: baixa o SRTM 30 m (Terrarium), calcula D8 + acumulação e grava t3d/src/mundo/dados/drenagem-itaimbezinho.js.
USO: python3 tools/drenagem_itaimbezinho.py   (requer numpy; os tiles e intermediários ficam numa pasta temporária)"""
import os,tempfile; RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(tempfile.mkdtemp())
# Drenagem D8 do cânion a partir do SRTM 30 m (tiles Terrarium): enche depressões, calcula direção e acumulação
import sys,os,math,json,heapq,urllib.request
sys.path.insert(0,os.path.join(RAIZ,'tools'))
import baixar_elevacao as be
import numpy as np
Z=13
LA0,LA1,LO0,LO1=-29.26,-29.12,-50.14,-50.02
x0,y0=be.tile_de(LA1,LO0,Z);x1,y1=be.tile_de(LA0,LO1,Z)
tx0,ty0,tx1,ty1=int(x0),int(y0),int(x1),int(y1)
M=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256))
for ty in range(ty0,ty1+1):
  for tx in range(tx0,tx1+1):
    f=f'{Z}_{tx}_{ty}.png'
    if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(be.URL_TILES.format(z=Z,x=tx,y=ty),timeout=40).read())
    w,h,b,o=be.ler_png(open(f,'rb').read());a=np.frombuffer(bytes(o),np.uint8).reshape(h,w,b).astype(float)
    M[(ty-ty0)*256:(ty-ty0+1)*256,(tx-tx0)*256:(tx-tx0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
np.save('dem.npy',M)
n=2**Z
def ll(i,j): # linha,coluna -> lat,lon
  X=tx0+(j+.5)/256;Y=ty0+(i+.5)/256;return math.degrees(math.atan(math.sinh(math.pi*(1-2*Y/n)))),X/n*360-180
def ij(la,lo): x,y=be.tile_de(la,lo,Z);return int((y-ty0)*256),int((x-tx0)*256)
H,W=M.shape;px=156543.034*math.cos(math.radians(29.19))/n
print('grade',H,W,'pixel m',round(px,1),'alt',M.min(),M.max())
# priority-flood com direção de escoamento
D=np.full((H,W),-1,int);F=M.copy();vis=np.zeros((H,W),bool);pq=[];ordem=[]
for i in range(H):
  for j in range(W):
    if i in(0,H-1) or j in(0,W-1): heapq.heappush(pq,(F[i,j],i,j));vis[i,j]=True
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
while pq:
  h,i,j=heapq.heappop(pq);ordem.append((i,j))
  for di,dj in N8:
    a,b=i+di,j+dj
    if 0<=a<H and 0<=b<W and not vis[a,b]: vis[a,b]=True;F[a,b]=max(F[a,b],h+1e-4);D[a,b]=i*W+j;heapq.heappush(pq,(F[a,b],a,b))
# D8 de maior declive sobre a superfície cheia
D8=np.full((H,W),-1,int)
for i in range(1,H-1):
  for j in range(1,W-1):
    m=0;k=D[i,j]
    for di,dj in N8:
      s=(F[i,j]-F[i+di,j+dj])/math.hypot(di,dj)
      if s>m:m=s;k=(i+di)*W+j+dj
    D8[i,j]=k
A=np.ones(H*W);d=D8.ravel();
for q in np.argsort(-F.ravel(),kind='stable'):
  if d[q]>=0:A[d[q]]+=A[q]
A=A.reshape(H,W)*px*px/1e6 # km²
np.save('acc.npy',A);np.save('d8.npy',D8);json.dump(dict(tx0=tx0,ty0=ty0,Z=Z,H=H,W=W,px=px),open('meta.json','w'))
import numpy as np,json,math,sys
import baixar_elevacao as be
M=np.load('dem.npy');A=np.load('acc.npy');D=np.load('d8.npy');m=json.load(open('meta.json'));H,W,Z,px=m['H'],m['W'],m['Z'],m['px'];n=2**Z
def ij(la,lo): x,y=be.tile_de(la,lo,Z);return (y-m['ty0'])*256,(x-m['tx0'])*256
def ll(i,j): X=m['tx0']+(j+.5)/256;Y=m['ty0']+(i+.5)/256;return math.degrees(math.atan(math.sinh(math.pi*(1-2*Y/n)))),X/n*360-180
# tronco: do ponto de entrada no cânion (maior acumulação perto da cabeceira) até a saída a leste
i0,j0=map(int,ij(-29.1605,-50.0862));w=A[i0-8:i0+9,j0-8:j0+9];a,b=np.unravel_index(w.argmax(),w.shape);k=(i0-8+a)*W+j0-8+b
P=[]
while k>=0:
  i,j=divmod(k,W);la,lo=ll(i,j);P.append((la,lo,M[i,j],A[i,j]));k=D[i,j]
  if lo>-50.056:break
print(len(P),'células; alt',P[0][2],P[-1][2],'area',P[0][3],P[-1][3])
# suaviza a escada do D8 (±4 células) e guarda 1 a cada 3
Q=np.array([p[:2] for p in P]);
for _ in range(3): Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
for _ in range(4):
  K=Q.copy();K[2:-2]=(Q[:-4]+Q[1:-3]+Q[2:-2]+Q[3:-1]+Q[4:])/5;Q=K
R=[(round(float(Q[q][1]),6),round(float(Q[q][0]),6),round(float(P[q][3]),2)) for q in range(0,len(Q),3)]
# quedas: células de drenagem no planalto que despencam para o vale
C=[]
for i in range(8,H-8):
  for j in range(8,W-8):
    la,lo=ll(i,j)
    if A[i,j]<.1 or not(-29.222<la<-29.157 and -50.108<lo<-50.055):continue
    k=i*W+j;z=M[i,j]
    for _ in range(7):
      if k>=0:k=D.ravel()[k]
    if k<0:continue
    q=z-M.ravel()[k]
    if q>55:C.append((A[i,j],q,la,lo))
C.sort(reverse=True);F=[]
for c in C:
  if c[0]>6:continue
  if all(math.hypot((c[2]-f[2])*111320,(c[3]-f[3])*97200)>220 for f in F):F.append(c)
F=F[:12]
for f in F:print('queda',[round(float(x),4) for x in f])
out='''/* Drenagem do cânion calculada a partir do SRTM 30 m (tiles Terrarium/AWS Open Data) por tools/drenagem_itaimbezinho.py:
   depressões preenchidas (priority-flood), direção de escoamento D8 e acumulação de área. NÃO é levantamento hidrográfico.
   RIO: [lon, lat, área drenada em km²] da cabeceira do cânion até a saída a leste. QUEDAS: afluentes que despencam da borda. */
export const DRENAGEM_RIO = '''+json.dumps(R,separators=(',',':'))+''';
export const DRENAGEM_QUEDAS = '''+json.dumps([[round(float(f[3]),5),round(float(f[2]),5),round(float(f[0]),2)] for f in F],separators=(',',':'))+''';
'''
open(RAIZ+'/t3d/src/mundo/dados/drenagem-itaimbezinho.js','w').write(out);print(len(R),'pontos')
# o tronco acima começa onde o DEM volta a mostrar a fenda (km 1): a cabeceira, o eixo e o arroio Perdizes vêm das bordas do KML
import subprocess;subprocess.run([sys.executable,RAIZ+'/tools/itaimbezinho_piloto.py'],check=True)
