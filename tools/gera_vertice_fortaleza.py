"""Gera t3d/src/mundo/dados/vertice-fortaleza.js: borda do canion pelo DEM e estrada real (KML) em volta do vertice do Fortaleza.
Uso: python3 tools/gera_vertice_fortaleza.py [entrada.json] [saida.js]
A entrada (tools/vertice-fortaleza-entrada.json) guarda o que o jogo desenhava ANTES da correcao: borda e estrada do KML ja em
coordenadas do mundo, planalto do parque, rios e a grade do DEM na area. Precisa de numpy, scipy e shapely."""
import sys,pathlib
RAIZ=pathlib.Path(__file__).resolve().parents[1]
ENTRADA=sys.argv[1] if len(sys.argv)>1 else RAIZ/'tools/vertice-fortaleza-entrada.json'
SAIDA=sys.argv[2] if len(sys.argv)>2 else RAIZ/'t3d/src/mundo/dados/vertice-fortaleza.js'
import json,math,numpy as np
D=json.load(open(ENTRADA));TH=1.14838;ESC=2.92723;U=2.94
REF=(-29.06593937,-49.96361203);RT=6371008.8
def EN(x,z):  # mundo -> metros leste, norte
    x=np.asarray(x,float);z=np.asarray(z,float);d=np.hypot(x,z)/ESC;a=np.arctan2(z,x)+TH;return np.sin(a)*d,np.cos(a)*d
def LL(x,z):
    e,n=EN(x,z);return float(REF[0]+math.degrees(n/RT)),float(REF[1]+math.degrees(e/(RT*math.cos(math.radians(REF[0])))))
# ===== borda
from shapely.geometry import LineString,Point,Polygon
from scipy.ndimage import map_coordinates
g=D['g'];A=np.array(g['alt']).reshape(g['nz'],g['nx']);P=g['p'];gz,gx=np.gradient(A,P/ESC);INC=np.degrees(np.arctan(np.hypot(gx,gz)))
def W(e,n):
    e=np.asarray(e,float);n=np.asarray(n,float);d=np.hypot(e,n)*ESC;b=np.arctan2(e,n)-TH;return np.cos(b)*d,np.sin(b)*d
def smp(V,e,n):
    x,z=W(e,n);return map_coordinates(V,[(z-g['Z0'])/P,(x-g['X0'])/P],order=1,mode='nearest')
TR=str(RAIZ/'data/terrain')+'/';_m=json.load(open(TR+'elevacao.json'));REG=[(_m,np.fromfile(TR+'elevacao.bin','<i2'))]
for r_ in _m.get('regioes',[]):REG.append((json.load(open(TR+r_+'.json')),np.fromfile(TR+r_+'.bin','<i2')))
def alt1(e,n):
    la=REF[0]+math.degrees(n/RT);lo=REF[1]+math.degrees(e/(RT*math.cos(math.radians(REF[0]))));b=None
    for m,v in REG:
        i=(lo-m['lon0'])/m['dlon'];j=(m['lat0']-la)/m['dlat']
        if 0<=i<=m['nx']-1 and 0<=j<=m['nz']-1 and (b is None or m['dlon']*m['dlat']<b[0]['dlon']*b[0]['dlat']):b=(m,v,i,j)
    m,v,i,j=b;V=v[:m['nx']*m['nz']].reshape(m['nz'],m['nx']);a=min(int(i),m['nx']-2);c=min(int(j),m['nz']-2);x,y=i-a,j-c
    return ((V[c,a]*(1-x)+V[c,a+1]*x)*(1-y)+(V[c+1,a]*(1-x)+V[c+1,a+1]*x)*y)/m['escala']
# --- borda: perfil perpendicular a cada 10 m da borda do KML
q=np.array(D['norteRim']);e,n=EN(q[:,0],q[:,1]);T=Polygon(D['terra']);
kr=LineString(np.c_[e,n]);S=np.arange(0,kr.length,10);p=np.array([kr.interpolate(s).coords[0] for s in S])
x,z=W(p[:,0],p[:,1]);ok=(x>-12700)&(x<-2200)&(z>-5800)&(z<200);p=p[ok]
vao=Polygon(list(zip(e,n))) # lado do vão: polígono fechado pela própria linha (extremos a leste)
print('valido',vao.is_valid);vao=vao.buffer(0)
t=np.gradient(p,axis=0);from scipy.ndimage import gaussian_filter1d as gf
t=np.c_[gf(t[:,0],2),gf(t[:,1],2)];t/=np.hypot(*t.T)[:,None];N=np.c_[-t[:,1],t[:,0]]
sg=np.array([1 if vao.contains(Point(*(a+b*8))) else -1 for a,b in zip(p,N)]);N*=sg[:,None]  # N aponta para dentro do vão
off=np.arange(-120,121,5.);crit=[];o=np.zeros(len(p))
for i,(a,b) in enumerate(zip(p,N)):
    L=a+off[:,None]*b;s=smp(INC,L[:,0],L[:,1])
    for thr in(45,30):
        k=np.where(s>=thr)[0]
        if len(k):o[i]=off[k[0]];crit.append(thr);break
    else:crit.append(0)
crit=np.array(crit);
for c in(45,30,0):print('criterio',c or 'KML','%.0f%%'%(100*np.mean(crit==c)),'deslocamento mediano %.0f m'%np.median(o[crit==c]) if (crit==c).any() else '')
from scipy.ndimage import median_filter
o2=gf(median_filter(o,15),4);b2=p+N*o2[:,None]
can=Polygon(b2).buffer(0);can=can.buffer(14).buffer(-40).buffer(26).simplify(2)
if can.geom_type!='Polygon':print('partes',[round(c.area) for c in can.geoms]);can=max(can.geoms,key=lambda c:c.area)
print('area km2 KML %.2f novo %.2f'%(vao.area/1e6,can.area/1e6))
# encostas >45° fora do polígono (ravinas não cobertas)
zz,xx=np.mgrid[0:A.shape[0],0:A.shape[1]];ge,gn=EN(g['X0']+xx*P,g['Z0']+zz*P);m=(INC>=45)&(ge<-1300)
fora=[(a,b) for a,b in zip(ge[m],gn[m]) if can.distance(Point(a,b))>25 and gn is not None];print('celulas >=45 fora:',len(fora),'de',m.sum(),fora[:5])
# --- estrada
R=np.array(D['road']);re,rn=EN(R[:,0],R[:,1]);k=np.array(D['kml']);ke,kn=EN(k[:,0],k[:,1]);LR=LineString(np.c_[re,rn]);LK=LineString(np.c_[ke,kn])
I=LR.intersection(LK);print('cruzamentos',[(round(c.x),round(c.y)) for c in getattr(I,'geoms',[I]) if c.geom_type=='Point' and c.x>-6000])
for nm in('TIGRE','FORT'):
    r=np.array(D['rios'][nm]);rl=LineString(np.c_[EN(r[:,0],r[:,1])]);J=rl.intersection(LK);print(nm,'cruza estrada real?',J.wkt[:120],'dist nascente-estrada %.0f'%Point(rl.coords[0]).distance(LK))
s=np.arange(0,9000,10);K=np.array([LK.interpolate(v).coords[0] for v in s]);dc=np.array([can.distance(Point(*c)) for c in K]);i=(K[:,0]<-2000)&(K[:,0]>-4700);print('dist real-borda nova no trecho: min %.0f media %.0f max %.0f'%(dc[i].min(),dc[i].mean(),dc[i].max()))
print('KML pts',[(round(a),round(b)) for a,b in zip(ke,kn) if -7000<a<-1900]);print('jogo',[(round(a),round(b),round(c/ESC)) for a,b,c in zip(re[::12],rn[::12],R[::12,2]) if -7500<a<-4200 and b<1500])
# ===== estrada
def bez(a,ta,b,tb,k=.4,n=60):
    a,b=np.array(a),np.array(b);d=np.hypot(*(b-a));c1=a+np.array(ta)*d*k;c2=b-np.array(tb)*d*k;t=np.linspace(0,1,n)[:,None];return (1-t)**3*a+3*(1-t)**2*t*c1+3*(1-t)*t*t*c2+t**3*b
def tan(L,s): a=np.array(L.interpolate(s-15).coords[0]);b=np.array(L.interpolate(s+15).coords[0]);return (b-a)/np.hypot(*(b-a))
def tr(L,a,b): return np.array([L.interpolate(s).coords[0] for s in np.arange(a,b,8)])
X_=Point(-2064,-1040);r0=LR.project(X_)-160;k0=LK.project(X_)+130
melhor=None
for ke1 in(-4371,-4494,-4586):
  i=np.argmin(np.abs(ke-ke1)+1e5*(ke>-4340));k1=LK.project(Point(ke[i],kn[i]))
  for r1x in(-4777,-4985,-5198):
    j=np.argmin(np.abs(re-r1x)+1e5*(rn<-200));r1=LR.project(Point(re[j],rn[j]))
    J=bez(LK.interpolate(k1).coords[0],tan(LK,k1),LR.interpolate(r1).coords[0],tan(LR,r1))
    c=np.vstack([tr(LR,r0-600,r0),bez(LR.interpolate(r0).coords[0],tan(LR,r0),LK.interpolate(k0).coords[0],tan(LK,k0),.4,40),tr(LK,k0,k1),J,tr(LR,r1+8,r1+600)])
    L=LineString(c);c=np.array([L.interpolate(s).coords[0] for s in np.arange(0,L.length,8)])
    def raio(c,h=3):
        a,b,d=c[:-2*h],c[h:-h],c[2*h:];ab=np.hypot(*(b-a).T);bd=np.hypot(*(d-b).T);ad=np.hypot(*(d-a).T);cr=np.abs((b-a)[:,0]*(d-a)[:,1]-(b-a)[:,1]*(d-a)[:,0]);return ab*bd*ad/(2*np.maximum(cr,1e-6))
    for it in range(400):
        rr=raio(c);bad=np.where(rr<30)[0]+3
        if not len(bad):break
        for m in bad:c[m]+=.5*((c[m-2]+c[m-1]+c[m+1]+c[m+2])/4-c[m])
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))];h=gf(np.array([alt1(*v) for v in c]),3);sl=np.abs(np.gradient(h,s))*100
    dd=np.array([can.distance(Point(*v)) for v in c]);sc=sl.max()+.002*s[-1]
    print(ke1,r1x,'compr %.0f raio min %.0f incl max %.0f%% media %.1f%% >12%%: %.0f m dist min %.0f'%(s[-1],raio(c).min(),sl.max(),sl.mean(),(sl>12).sum()*8,dd.min()))
    if melhor is None or sc<melhor[0]:melhor=(sc,c,s,h,sl,dd,r0,r1,ke1,r1x)
_,c,s,h,sl,dd,r0,r1,*esc=melhor;print('escolha',esc,'antes %.0f m depois %.0f m'%(r1-r0,s[-1]-1200),'dist borda min/med/max %.0f/%.0f/%.0f'%(dd[75:-75].min(),dd[75:-75].mean(),dd[75:-75].max()))
# aterro/corte se o greide limitar a 12%
hh=h.copy()
for i in range(1,len(hh)):hh[i]=np.clip(hh[i],hh[i-1]-.12*(s[i]-s[i-1]),hh[i-1]+.12*(s[i]-s[i-1]))
for i in range(len(hh)-2,-1,-1):hh[i]=np.clip(hh[i],hh[i+1]-.12*(s[i+1]-s[i]),hh[i+1]+.12*(s[i+1]-s[i]))
print('corte/aterro max com limite 12%%: %.1f m'%np.abs(hh-h).max())
LN=LineString(c);print('polígono valido',can.is_valid,'rota dentro do canion',LN.intersects(can),'conferencia alt1-dump %.1f'%np.abs(np.array([alt1(*v) for v in c[100:300]])-smp(A,c[100:300,0],c[100:300,1])).max())
for nome_,L_ in(('nova',LN),):
    q_=[L_.interpolate(v) for v in np.arange(0,L_.length,5)];print(nome_,'pontos a cada 5 m:',len(q_),'dentro:',sum(can.contains(v) for v in q_))
for nm in('TIGRE','FORT'):
    r=np.array(D['rios'][nm]);print(nm,'cruza rota nova:',not LineString(np.c_[EN(r[:,0],r[:,1])]).intersection(LN).is_empty)
ROTA_BRUTA,ANEL=c.copy(),np.array(can.exterior.coords)
# ===== arquivo de dados
c,ring=ROTA_BRUTA,ANEL
# rota: suaviza as quinas do KML
c0=c[60:-60];sm=np.c_[gf(c0[:,0],5,mode='nearest'),gf(c0[:,1],5,mode='nearest')]
w=np.minimum(1,np.minimum(np.arange(len(c0)),np.arange(len(c0))[::-1])/20)[:,None];r=c0*(1-w)+sm*w
def raio(c,h=2):
    a,b,d=c[:-2*h],c[h:-h],c[2*h:];ab=np.hypot(*(b-a).T);bd=np.hypot(*(d-b).T);ad=np.hypot(*(d-a).T);cr=np.abs((b-a)[:,0]*(d-a)[:,1]-(b-a)[:,1]*(d-a)[:,0]);return ab*bd*ad/(2*np.maximum(cr,1e-6))
print('raio min %.0f, desvio max do KML %.1f'%(raio(r).min(),np.hypot(*(r-c0).T).max()))
L=LineString(r);r=np.array([L.interpolate(s).coords[0] for s in np.arange(0,L.length,9.5)]);RW=np.c_[W(r[:,0],r[:,1])]
_o=np.array([v[:2] for v in D['road']]);_i=np.argmin(np.hypot(*(_o-RW[0]).T));_j=np.argmin(np.hypot(*(_o-RW[-1]).T));_k=[t for t in range(_j,len(_o)) if _o[t,0]<-14600][0]
RW=np.vstack([_o[100:_i],RW,_o[_j+1:_k]]);print('emendas',np.hypot(*np.diff(RW,axis=0).T).min().round(1),np.hypot(*np.diff(RW,axis=0).T).max().round(1),'raio',(raio(RW)/ESC).min().round(1))
print('rota x %.0f..%.0f z %.0f..%.0f n=%d ini %s fim %s'%(RW[:,0].min(),RW[:,0].max(),RW[:,1].min(),RW[:,1].max(),len(RW),RW[0].round(),RW[-1].round()))
# borda: arco aberto do anel, sem o lado de fechamento a leste
a=np.argmin(np.hypot(*(ring-b2[0]).T));z=np.argmin(np.hypot(*(ring-b2[-1]).T));R0=ring[:-1]
def arco(i,j,p): 
    o=[i]
    while o[-1]!=j:o.append((o[-1]+p)%len(R0))
    return R0[o]
A1,A2=arco(a%len(R0),z%len(R0),1),arco(a%len(R0),z%len(R0),-1);arc=max((A1,A2),key=lambda v:LineString(v).length)
LA=LineString(arc);arc=np.array([LA.interpolate(s).coords[0] for s in np.arange(60,LA.length-60,20)]);BW=np.c_[W(arc[:,0],arc[:,1])]
print('borda',len(BW),'ini',BW[0].round(),'fim',BW[-1].round(),'simples',LineString(BW).is_simple)
nr=np.array(D['norteRim']);i0=[i for i,v in enumerate(nr) if v[0]<-2200][0];i1=[i for i in range(i0,len(nr)) if nr[i][0]>-2200][0];print('original antes',nr[i0-1].round(),'depois',nr[i1].round(),'trecho z',nr[i1][1]);print('terra ini',D['terra'][0],D['bordaPts'][0],'norte ini',nr[0],'terra fim',D['terra'][-4:]);print('FORT',D['rios']['FORT'][:5],'TIGRE',D['rios']['TIGRE'][:6])
def f(V):return '['+','.join('[%.1f,%.1f]'%tuple(v) for v in V)+']'
open(SAIDA,'w').write('''/* VÉRTICE DO CÂNION FORTALEZA (gerado por tools/gera_vertice_fortaleza.py; não editar à mão). Tudo em unidades do mundo, zona 1:1.
   BORDA_VERTICE: linha da borda tirada do DEM (45°; 30° onde não há 45°; KML onde o DEM é suave demais), no sentido do KML "continuação borda fortaleza".
   ROTA_VERTICE: a estrada dentro da área do Fortaleza, da saída do planalto do parque até o limite oeste. O trecho do vértice é o contorno do vértice pela estrada real (KML "estrada até a cidade") em 1:1, com as religações nas duas pontas. */
export const BORDA_VERTICE = '''+f(BW)+''';
export const ROTA_VERTICE = '''+f(RW)+';\n')
