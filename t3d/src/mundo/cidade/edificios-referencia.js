import {Group,Mesh,BoxGeometry,CylinderGeometry,SphereGeometry,MeshStandardMaterial,Matrix4,Quaternion,Vector3,Euler,PlaneGeometry,CircleGeometry} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {canvasTex} from '../../lib.js';

export function tipoEdificioReferencia(nome){
 if(/^Casa histórica do Sr\./.test(nome))return 'casa-historica';
 if(/^Centro Cultural Dr\./.test(nome))return 'centro-cultural';
 if(/^Du Perau/.test(nome))return 'pub';
 if(/^Restaurante Galpão Costaneira/.test(nome))return 'costaneira';
 if(/^Casa do Mel$/.test(nome))return 'casa-do-mel';
 if(/^O Casarão Cantina/.test(nome))return 'casarao';
 return null;
}
// Modelos em metros, frente em +Z. As peças são unidas por material antes de entrar no cenário.
export function criarEdificioReferencia(tipo,{largura:w,profundidade:d}){
 const g=new Group();g.name='referencia:'+tipo;g.userData.referencia=tipo;g.userData.colisores=[];g.userData.pisos=[];g.userData.rampas=[];
 const grupos=new Map(),materiais=new Map(),texturas=[],m4=new Matrix4(),v=new Vector3(),q=new Quaternion(),e=new Euler();
 const mat=(id,cor,map=null)=>{if(!materiais.has(id))materiais.set(id,new MeshStandardMaterial({color:cor,map,roughness:id==='vidro'?.25:.88,metalness:id==='vidro'?.15:0}));return id;};
 function madeira(vertical,envelhecida){const t=canvasTex(128,128,(c,W,H)=>{const pal=tipo==='costaneira'?['#827466','#554b40','#a0927a']:tipo==='casa-do-mel'?['#ded7bd','#bcb292','#eee7d1']:null;c.fillStyle=pal?pal[0]:envelhecida?'#d9c5a2':'#dcae24';c.fillRect(0,0,W,H);for(let k=0;k<16;k++){const p=k*8;c.fillStyle=pal?pal[1]:k%3===0?'#b59269':envelhecida?'#c7b18e':'#c6921c';if(vertical)c.fillRect(p,0,1,H);else c.fillRect(0,p,W,1);for(let j=0;j<3;j++){c.fillStyle=pal?pal[j%2?2:1]:envelhecida?(j%2?'#e8dcc4':'#bda17c'):'#e8bd39';const a=(k*37+j*17)%128,b=p+2+j;if(vertical)c.fillRect(b,a,1,13);else c.fillRect(a,b,13,1);}}},{repeat:[1,1],aniso:2});texturas.push(t);return t;}
 const telha=canvasTex(128,128,(c,W,H)=>{c.fillStyle=tipo==='casa-historica'?'#4b392b':'#815b43';c.fillRect(0,0,W,H);for(let y=0;y<H;y+=16)for(let x=0;x<W;x+=8){c.fillStyle=(x+y)%24?'#67513e':'#96745a';c.fillRect(x+1,y+1,5,13);c.fillStyle='#342c25';c.fillRect(x,y,1,16);}},{repeat:[1,1],aniso:2});texturas.push(telha);
 const rustico=['costaneira','casa-do-mel','casarao'].includes(tipo);
 const parede=mat('parede',tipo==='pub'?0xc5ae94:0xffffff,tipo==='pub'?null:madeira(tipo==='centro-cultural'||rustico,tipo==='casa-historica'));
 if(rustico)materiais.get('parede').color.set(tipo==='casarao'?0xf5d672:0xffffff);
 const trim=mat('molduras',tipo==='casa-historica'?0xe9dfcd:0x65392c),vidro=mat('vidro',0x476477),telhado=mat('telhado',0xffffff,telha),pedra=mat('pedra',0x9e9586),base=mat('base',0xe8e2d6),escuro=mat('escuro',0x3a3029),metal=mat('metal',0x756d60);
 function add(geo,id,x=0,y=0,z=0,rx=0,ry=0,rz=0){let a=geo.index?geo.toNonIndexed():geo; if(a!==geo)geo.dispose();q.setFromEuler(e.set(rx,ry,rz));a.applyMatrix4(m4.compose(v.set(x,y,z),q,new Vector3(1,1,1)));if(!grupos.has(id))grupos.set(id,[]);grupos.get(id).push(a);}
 function box(x,y,z,W,H,D,id,rx=0,ry=0,rz=0){add(new BoxGeometry(W,H,D),id,x,y+H/2,z,rx,ry,rz);}
 function coll(x,z,W,D){g.userData.colisores.push({x,z,w:W,d:D});}
 function piso(x,z,W,D,y){g.userData.pisos.push({x,z,w:W,d:D,y});}
 function linha(a,b,r,id){const A=new Vector3(...a),B=new Vector3(...b),L=A.distanceTo(B),geo=new CylinderGeometry(r,r,L,5);geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),B.sub(A).normalize()));geo.translate(...new Vector3(...a).add(new Vector3(...b)).multiplyScalar(.5).toArray());add(geo,id);}
 function janela(x,y,z,W,H,{id=trim,cols=2,rows=3,side=false}={}){const win=(a,b,c,ww,hh,dd,m)=>side?box(x+c,b,z+a,dd,hh,ww,m):box(x+a,b,z+c,ww,hh,dd,m);win(0,y,0,W+.16,H+.16,.12,id);win(0,y+.05,.072,W-.08,H-.08,.03,vidro);for(let k=1;k<cols;k++)win(-W/2+k*W/cols,y+.03,.10,.035,H-.02,.04,id);for(let k=1;k<rows;k++)win(0,y+k*H/rows,.10,W-.04,.035,.04,id);win(0,y-.08,.08,W+.27,.09,.22,id);}
 function porta(x,y,z,W,H,id=trim,aberta=false){box(x-W/2-.055,y,z,.11,H+.12,.18,id);box(x+W/2+.055,y,z,.11,H+.12,.18,id);box(x,y+H,z,W+.22,.13,.18,id);if(!aberta){if(tipo==='centro-cultural'){box(x,y+.04,z-.025,W,H-.04,.08,escuro);for(const s of [-1,1])box(x+s*W*.42,y+.04,z+.01,W*.16,H-.06,.08,id);return;}box(x,y+.04,z-.025,W,H-.04,.08,id);for(const dx of [-1,1])for(const h of [.28,H*.52])box(x+dx*W*.22,y+h,z+.03,W*.34,H*.32,.025,base);box(x+W*.32,y+H*.46,z+.09,.035,.10,.04,metal);}}
 function empena(x,z,W,D,h,r,id=parede){const a=new BoxGeometry(W,r,D),p=a.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setX(i,0);a.computeVertexNormals();add(a,id,x,h+r/2,z);}
 function telhadoDuasAguas(x,z,W,D,h,r){const beiral=.24,meia=W/2+beiral,altura=r+beiral*r/(W/2),ang=Math.atan2(altura,meia),L=Math.hypot(meia,altura);for(const s of [-1,1]){const geo=new BoxGeometry(L,.11,D+.5);geo.rotateZ(-s*ang);add(geo,telhado,x+s*meia/2,h+r-altura/2,z);for(const f of [-1,1])linha([x,h+r+.07,z+f*(D/2+.27)],[x+s*meia,h+r-altura,z+f*(D/2+.27)],.065,trim);}linha([x,h+r+.07,z-D/2-.24],[x,h+r+.07,z+D/2+.24],.075,trim);}
 function corpo(x,z,W,D,h,{aberto=false,portaX=0,portaW=1.35,chao=0}={}){box(x,-.55,z,W,.55+chao,D,pedra);box(x,chao,z-D/2+.10,W,h-chao,.2,parede);for(const s of [-1,1])box(x+s*(W/2-.10),chao,z,.2,h-chao,D,parede);const f=z+D/2;const esquerda=portaX-portaW/2-(x-W/2),direita=x+W/2-(portaX+portaW/2);box(x-W/2+esquerda/2,chao,f,esquerda,h-chao,.2,parede);box(portaX+portaW/2+direita/2,chao,f,direita,h-chao,.2,parede);box(portaX,chao+2.75,f,portaW,h-chao-2.75,.2,parede);porta(portaX,chao,f+.12,portaW,2.75,trim,aberto);if(aberto){coll(x,z-D/2,W,.22);for(const s of [-1,1])coll(x+s*(W/2-.1),z,.22,D);coll(x-W/2+esquerda/2,f,esquerda,.22);coll(portaX+portaW/2+direita/2,f,direita,.22);piso(x,z,W-.22,D,chao+.02);}}
 function placa(texto,x,y,z,W,H,redonda=false){const t=canvasTex(256,96,(c,a,b)=>{c.fillStyle=tipo==='costaneira'?'#873d2c':tipo==='casarao'?'#e3bd52':'#3c352b';c.fillRect(0,0,a,b);c.strokeStyle='#d9c8a0';c.lineWidth=5;c.strokeRect(4,4,a-8,b-8);c.fillStyle=tipo==='casarao'?'#393a23':'#eadbb7';c.textAlign='center';c.textBaseline='middle';c.font='bold 22px Georgia';texto.split('\n').forEach((s,i,L)=>c.fillText(s,a/2,b*(i+1)/(L.length+1)));},{aniso:2});texturas.push(t);const id=mat('placa-'+texturas.length,0xffffff,t);const p=redonda?new CircleGeometry(W/2,24):new PlaneGeometry(W,H);add(p,id,x,y+H/2,z);}
 if(tipo==='casa-historica'){
  const W=w*.84,x=-w*.08,h=3.6,r=3.65;corpo(x,0,W,d,h,{portaX:x,portaW:1.05});empena(x,0,W,d,h,r);telhadoDuasAguas(x,0,W,d,h,r);
  for(const s of [-1,1]){janela(x+s*W*.31,.85,d/2+.15,1.0,1.65);janela(x+s*.87,4.45,d/2+.16,.64,1.05);}
  for(const z of [-d*.23,d*.12])janela(-W/2+x,.85,z,1,1.6,{side:true});
  const aW=w*.16,ax=w/2-aW/2;box(ax,0,0,aW,2.8,d*.93,parede);telhadoDuasAguas(ax,0,aW,d*.93,2.8,.65);porta(ax,0,d*.465+.08,.65,2.35,escuro);box(x,.02,d/2+.28,1.35,.10,.5,pedra);
  const dish=new SphereGeometry(.39,12,6,0,Math.PI*2,0,Math.PI/2);dish.rotateX(Math.PI*.65);add(dish,metal,ax,3.05,d*.32);linha([ax,2.75,d*.32],[ax,3.2,d*.32],.025,metal);
  placa('CASA HISTÓRICA',x,3.0,d/2+.15,1.45,.25);
 }else if(tipo==='centro-cultural'){
  const h=4.6,r=4.3;corpo(0,0,w,d,h,{portaW:1.35});empena(0,0,w,d,h,r);telhadoDuasAguas(0,0,w,d,h,r);
  for(const x of [-w*.38,-w*.20,w*.20,w*.38])janela(x,.85,d/2+.15,.87,2.0,{rows:4});
  for(const x of [-w*.28,0,w*.28])janela(x,4.65,d/2+.16,1.13,1.45);
  for(const s of [-1,1])janela(s*w*.095,6.95,d/2+.16,.61,.9);
  for(const z of [-d*.35,-d*.14,d*.08,d*.30])janela(-w/2,.9,z,.90,1.85,{side:true,rows:4});
  box(0,-.16,d/2+.24,1.7,.16,.55,pedra);box(0,3.55,d/2+.11,w,.08,.16,trim);
  placa('CENTRO CULTURAL\nDR. SANTO BORNÉO',0,3.77,d/2+.17,2.1,.52);
 }else if(tipo==='costaneira'){
  const h=6.1,r=1.7,D=d-1.4,z=-.7,f=d/2-1.4;corpo(0,z,w,D,h,{portaW:1.5});empena(0,z,w,D,h,r);telhadoDuasAguas(0,z,w,D,h,r);
  const madeiraEscura=mat('madeira-escura',0x594b3e),balaustre=mat('balaustres',0x96836a),fundo=mat('fundo-vitrine',0x242d2b);
  box(0,0,f+.08,w,3.0,.13,madeiraEscura);porta(0,.05,f+.18,1.5,2.7,madeiraEscura);
  // Sacada corrida, pilares e balaústres; as peças são unidas por material.
  box(0,3.04,f+.63,w,.18,1.3,madeiraEscura);for(const x of [-w*.46,-w*.17,w*.17,w*.46]){box(x,0,f+1.2,.18,3.1,.18,balaustre);box(x,3.22,f+1.2,.13,1.05,.13,balaustre);}
  for(let x=-w/2+.18;x<w/2;x+=.23)box(x,3.22,f+1.2,.045,.94,.045,balaustre);box(0,4.15,f+1.2,w,.12,.15,balaustre);box(0,3.22,f+1.2,w,.10,.15,balaustre);
  for(const x of [-w*.33,-w*.11,w*.11,w*.33]){box(x,4.32,f+.14,1.15,.78,.06,fundo);add(new CircleGeometry(.575,12,0,Math.PI),fundo,x,5.10,f+.18);}
  for(const x of [-w*.33,w*.33]){janela(x,.9,f+.17,2.0,1.3,{cols:3,rows:2,id:madeiraEscura});box(x,.1,f+.27,2.3,.6,.24,pedra);}
  placa('GALPÃO COSTANEIRA\nRestaurante',0,3.35,f+1.30,w*.68,.68);
  for(let x=-w/2;x<w/2;x+=.34)add(new CircleGeometry(.16,6,Math.PI,Math.PI),balaustre,x,6.03,f+.28);
  for(const x of [-w*.46,w*.46])linha([x,2.40,f+1.16],[x,3.08,f+.45],.06,balaustre);
 }else if(tipo==='casa-do-mel'){
  const h=3.25,r=1.05,f=d/2;corpo(0,0,w,d,h,{portaX:-w*.27,portaW:.95});empena(0,0,w,d,h,r);telhadoDuasAguas(0,0,w,d,h,r);
  const tabuas=mat('tabuas-castanhas',0x614238),creme=mat('creme',0xe0d6b7);
  for(const x of [-w*.41,-w*.12])janela(x,.85,f+.13,1.1,1.55,{id:creme,cols:3,rows:3});
  const x=w*.23,W=w*.48;box(x,0,f+.12,W,h,.16,tabuas);box(x,-.48,f+.18,W,.65,.20,pedra);
  janela(x,1.0,f+.24,W*.68,1.75,{id:tabuas,cols:2,rows:1});
  for(let xx=x-W/2+.1;xx<x+W/2;xx+=.22)box(xx,0,f+.23,.025,h,.035,escuro);
  // Vitrine lateral de esquina e acesso com pequenos degraus.
  box(w/2+.05,0,d*.14,.12,h,d*.60,tabuas);janela(w/2+.15,1.0,d*.16,d*.39,1.65,{id:tabuas,cols:2,rows:1,side:true});
  for(let i=0;i<3;i++)box(w*.36,-.42+i*.14,d*.43-i*.20,w*.20,.14*(i+1),.28,pedra);
  placa('CASA\nDO MEL',w*.025,1.55,f+.31,.85,1.15);
  for(const zz of [-d*.27,d*.31])box(w*.30,h+.50,zz,.12,.65,.12,metal);
 }else if(tipo==='casarao'){
  const h=3.2,f=d/2,D=d-1.5,z=-.75,W=w*.80,x=-w*.10;box(x,-.55,z,W,.55,D,pedra);box(x,0,z,W,h,D,parede);
  // Cobertura baixa em dois patamares e faixa contínua de janelas.
  const tinta=mat('amarelo-casarao',0xe5bd48),caixilho=mat('caixilhos',0x846347);box(x,0,f-1.5,W,h,.12,tinta);
  empena(x,z,W,D,h,.65,tinta);telhadoDuasAguas(x,z,W,D,h,.65);
  const altoW=W*.72,altoD=D*.69;box(x,h-.05,z,altoW,.65,altoD,tinta);empena(x,z,altoW,altoD,h+.60,.35,tinta);telhadoDuasAguas(x,z,altoW,altoD,h+.60,.35);
  const n=8;for(let i=0;i<n;i++)janela(x-W*.44+i*W*.88/(n-1),1.85,f-1.32,W*.095,.57,{id:caixilho,rows:1,cols:1});
  placa('Galeteria O Casarão',x,.58,f-1.29,W*.88,.96);
  const px=w*.40,pw=w*.20;box(px,0,z,pw,2.9,D,tinta);porta(px,.05,f-1.35,pw*.63,2.6,caixilho);
  for(const dx of [-1,1])box(px+dx*pw*.46,0,f-.13,.14,2.95,.14,caixilho);box(px,2.9,f-.65,pw+.35,.15,1.9,telhado);box(px,2.7,f-.02,pw,.15,.15,caixilho);
  for(const dx of [-1,1])linha([px+dx*pw*.45,2.1,f-.13],[px+dx*pw*.15,2.75,f-.13],.055,caixilho);
  box(px,-.12,f-.65,pw,.12,1.5,pedra);
 }else{
  const h=4.6,frente=d/2-2.3,D=d-2.3,z=-1.15;corpo(0,z,w,D,h,{aberto:true,portaX:-w*.16,portaW:1.45,chao:.5});
  // Duas empenas, varanda com colunas e balaústres, vitrine e sacada em madeira.
  const W1=w*.62,x1=-w*.19,W2=w*.38,x2=w*.31;empena(x1,z,W1,D,h,2.45);telhadoDuasAguas(x1,z,W1,D,h,2.45);empena(x2,z+.15,W2,D-.3,h,1.9);telhadoDuasAguas(x2,z+.15,W2,D-.3,h,1.9);
  janela(w*.29,1.25,frente+.16,w*.31,1.65,{cols:3,rows:1});for(const x of [-w*.39,-w*.07])janela(x,1.25,frente+.16,.9,1.6);
  janela(w*.31,5.02,frente+.15,.85,1.05);porta(x1,4.6,frente+.15,.8,1.8,trim);box(x1,4.55,frente+.52,2.1,.14,.95,trim);
  for(const s of [-1,1])box(x1+s*1.0,4.65,frente+.86,.075,.8,.075,trim);box(x1,5.35,frente+.86,2.1,.055,.07,trim);for(let i=0;i<11;i++)box(x1-.95+i*.19,4.65,frente+.86,.03,.73,.03,trim);
  const pW=w*.70,pX=-w*.15;box(pX,-.35,frente+1.1,pW,.85,2.2,base);piso(pX,frente+1.1,pW,2.2,.52);
  const acesso=-w*.16;for(const s of [-1,1]){const x=pX+s*(pW/2-.2);add(new CylinderGeometry(.13,.16,2.8,8),base,x,1.92,frente+1.95);}
  const roof=new BoxGeometry(pW+.4,.1,2.55);roof.rotateX(.20);add(roof,telhado,pX,3.45,frente+1.1);box(pX,3.14,frente+2.37,pW+.4,.20,.12,trim);for(let x=pX-pW/2;x<pX+pW/2;x+=.22)add(new SphereGeometry(.085,6,4),trim,x,3.10,frente+2.39);
  const segmentos=[[pX-pW/2,acesso-.85],[acesso+.85,pX+pW/2]];
  for(const [a,b]of segmentos){if(b<=a)continue;box((a+b)/2,.57,frente+2.04,b-a,.13,.18,base);box((a+b)/2,1.40,frente+2.04,b-a,.12,.22,base);for(let x=a+.13;x<b-.08;x+=.27){add(new CylinderGeometry(.05,.07,.7,6),base,x,1.05,frente+2.04);add(new SphereGeometry(.09,6,4),base,x,1.04,frente+2.04);}}
  // Rampa curta, com corredor livre até a porta do interior existente.
  const rz=frente+2.47,rd=.86,rampa=new BoxGeometry(1.65,.52,rd),rp=rampa.attributes.position;for(let i=0;i<rp.count;i++)if(rp.getZ(i)>0&&rp.getY(i)>0)rp.setY(i,-.24);rampa.computeVertexNormals();add(rampa,pedra,acesso,.26,rz);g.userData.rampas.push({x:acesso,z:rz,w:1.65,d:rd,y0:.52,y1:.02});
  // Balcão e mesas continuam acessíveis, sem colisão na entrada e na varanda.
  box(0,.5,-d/2+1.0,w*.55,1.0,.65,trim);box(0,1.5,-d/2+1.0,w*.58,.08,.75,escuro);coll(0,-d/2+1,w*.58,.75);
  for(const x of [-w*.29,w*.23])for(const zz of [-d*.19,d*.02]){box(x,1.17,zz,1.0,.09,1.0,trim);box(x,.5,zz,.1,.67,.1,escuro);coll(x,zz,1,1);for(const s of [-1,1])box(x+s*.7,.5,zz,.36,.40,.4,trim);}
  placa('GASTRO\nPUB',w*.29,3.25,frente+.18,1.25,1.25,true);
 }
 // Repetição em unidades métricas, sem uma textura/imagem por janela.
 for(const [id,lista]of grupos){if(id==='parede'||id==='telhado')for(const a of lista){const uv=a.attributes.uv,pos=a.attributes.position,n=a.attributes.normal;for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));const u=nx>nz?pos.getZ(i):pos.getX(i),vv=ny>.6?pos.getZ(i):pos.getY(i);uv.setXY(i,u/2,vv/2);}}const geo=mergeGeometries(lista);lista.forEach(a=>a.dispose());const mesh=new Mesh(geo,materiais.get(id));mesh.name=tipo+':'+id;mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);}
 g.userData.descartar=()=>{materiais.forEach(m=>m.dispose());texturas.forEach(t=>t.dispose());};return g;
}
