import {compactaGrupo} from '../compactacao.js';
import {Group,Mesh,BoxGeometry,CylinderGeometry,SphereGeometry,TorusGeometry,MeshStandardMaterial,Float32BufferAttribute} from 'three';
import {U} from '../config.js';
export const CARGAS_MADEIRA={toras:{diametrosM:[1.8,1.7,1.44],comprimentoM:10.5},gigante:{diametrosM:[2.5],comprimentoM:10.5},tabuas:{camadas:35,larguraM:2.5,alturaM:3.64,comprimentoM:7.8}};
/** Transporte histórico: carreta de bois por padrão; motor:true cria caminhão dos anos 1950. Medidas em metros. */
export function criarCaminhaoMadeira(tipo='toras',cor=0x6c786d,{motor=false}={}){
 if(!CARGAS_MADEIRA[tipo])throw Error('Carga desconhecida: '+tipo);
 const g=new Group(),carga=new Group(),rodas=[];g.name='caminhao-1950-'+tipo;g.scale.setScalar(U);g.userData.carga=tipo;g.userData.medidas=CARGAS_MADEIRA[tipo];g.add(carga);
 const mat=(color,extra={})=>new MeshStandardMaterial({color,roughness:.85,...extra}),pintura=mat(cor),metal=mat(0x8b918b,{metalness:.6,roughness:.5}),pneu=mat(0x222522),vidro=mat(0x233941,{metalness:.2,roughness:.3}),madeira=mat(0x806345),casca=mat(0x655b49,{vertexColors:true}),corte=mat(0xc7a977),cinta=mat(0x352d26);
 const box=(p,w,h,d,m,x,y,z)=>{const o=new Mesh(new BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
 const oval=(p,m,x,y,z,a,b,c)=>{const o=new Mesh(new SphereGeometry(1,20,14),m);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;};
 /* CARRETA DE BOIS (pedido do Lucas: nada de carro nas vilas de 1950): estrado de madeira sobre duas rodas grandes de raios, cambão comprido e DUAS JUNTAS de bois com canga.
    Mesma carga (toras/tábuas) e mesma API do antigo caminhão: g, carga, rodas, tick(dt, vel). */
 let pernasBois=[];
 if(motor){
  g.userData.tracao='motor';g.userData.modelo='Caminhão Chevrolet/Ford · década de 1950';
  box(g,2.5,.25,12.8,metal,0,.9,-.25);box(g,2.6,.22,9.6,madeira,0,1.32,-2.15);
  box(g,2.45,1.65,2.25,pintura,0,2.0,4.0);box(g,2.12,.7,2.0,vidro,0,2.42,4.05);box(g,2.5,.18,2.4,pintura,0,2.93,4.0);
  box(g,2.0,.92,1.9,pintura,0,1.6,6.05);box(g,2.35,.25,.25,metal,0,.88,7.12);
  for(const x of [-.84,.84])oval(g,pintura,x,1.16,5.65,.53,.58,1.48);
  for(const x of [-.76,.76]){const f=box(g,.38,.3,.05,metal,x,1.7,7.02);}
  box(g,1.18,.6,.05,pneu,0,1.4,7.03);for(let i=0;i<5;i++)box(g,1.12,.045,.06,metal,0,1.17+i*.12,7.06);
  for(const x of [-1.18,1.18])for(const z of [-5,-2.8,5.6]){const w=new Group();w.position.set(x,.68,z);const r=new Mesh(new CylinderGeometry(.68,.68,.42,14),pneu);r.rotation.z=Math.PI/2;w.add(r);const h=new Mesh(new CylinderGeometry(.28,.28,.44,10),metal);h.rotation.z=Math.PI/2;w.add(h);g.add(w);rodas.push(w);}
 }else{
 box(g,2.6,.22,9.6,madeira,0,1.32,-2.15);for(const s of [-1,1])box(g,.14,.5,9.6,madeira,s*1.3,1.6,-2.15);box(g,.22,.22,7.5,madeira,0,1.2,4.6);
 for(const s of [-1,1]){const wheel=new Group();wheel.position.set(s*1.95,1.2,-2.2);g.add(wheel);const aro=new Mesh(new TorusGeometry(1.15,.09,6,24),madeira);aro.rotation.y=Math.PI/2;wheel.add(aro);const cubo=new Mesh(new CylinderGeometry(.22,.22,.45,12),cinta);cubo.rotation.z=Math.PI/2;wheel.add(cubo);
  for(let k=0;k<10;k++){const r=new Mesh(new BoxGeometry(.07,2.2,.07),madeira);r.rotation.x=k*Math.PI/10;wheel.add(r);}rodas.push(wheel);}
 box(g,.12,.12,4.1,madeira,0,1.05,5.2);
 const boi=(z,pelo)=>{const b=new Group();b.position.set(0,0,z);g.add(b);(g.userData.juntas||(g.userData.juntas=[])).push(b);const m=mat(pelo),esc=mat(0x2a221c),chifre=mat(0xe8dcc0);const pernas=[];
  for(const s of [-1,1]){const c=new Group();c.position.x=s*.75;b.add(c);box(c,.85,.95,2.0,m,0,1.35,0);box(c,.55,.55,.7,m,0,1.55,1.25);box(c,.5,.48,.5,m,0,1.35,1.7);
   for(const h of [-1,1]){const cr=new Mesh(new CylinderGeometry(.03,.06,.5,5),chifre);cr.position.set(h*.3,1.75,1.5);cr.rotation.z=h*-1.1;c.add(cr);}
   box(c,.08,.7,.08,esc,0,1.2,-1.05);for(const [px,pz] of [[-.28,.7],[.28,.7],[-.28,-.7],[.28,-.7]]){const piv=new Group();piv.position.set(px,.9,pz);const p=new Mesh(new BoxGeometry(.18,.9,.2),m);p.position.y=-.45;piv.add(p);const casco=new Mesh(new BoxGeometry(.2,.1,.22),esc);casco.position.y=-.92;piv.add(casco);c.add(piv);pernas.push(piv);}}
  box(b,2.3,.16,.18,madeira,0,1.95,1.2);return pernas;};
 pernasBois=[...boi(7.2,0x8a5a3a),...boi(10.4,0xd8cfc0)];
 g.userData.bois=pernasBois;
 }
 if(tipo==='tabuas'){
  for(let y=0;y<35;y++)for(let x=0;x<6;x++){const p=box(carga,.395,.082,7.8-(x%3)*.07,mat(0x9b805d+y%4*0x030302),-.99+x*.40,1.49+y*.104,-2.15);p.position.x+=Math.sin(y*2.3)*.025;}
  for(const z of [-5.3,-2.2,1.0]){box(carga,2.55,.055,.10,cinta,0,5.08,z);for(const s of [-1,1])box(carga,.055,3.69,.10,cinta,s*1.26,3.26,z);}
 }else{
  const specs=tipo==='gigante'?[[0,2.73,1.25]]:[[-.87,2.24,.90],[.90,2.19,.85],[0,3.65,.72]];
  for(const [i,[x,y,r]]of specs.entries()){
   const trunk=new Mesh(new CylinderGeometry(r*.95,r,10.5,24),casca);const attr=trunk.geometry.attributes.position,colors=[];for(let k=0;k<attr.count;k++){const x=attr.getX(k),y=attr.getY(k),z=attr.getZ(k),a=Math.atan2(z,x),f=1+.025*Math.sin(a*7)+.012*Math.sin(a*13+y*.4);attr.setX(k,x*f);attr.setZ(k,z*f);const c=.76+.20*Math.abs(Math.sin(a*11+y*.7));colors.push(c,c*.98,c*.91);}trunk.geometry.setAttribute('color',new Float32BufferAttribute(colors,3));trunk.geometry.computeVertexNormals();trunk.rotation.x=Math.PI/2;trunk.position.set(x,y,-2.0);carga.add(trunk);
   for(const side of [-1,1]){const disc=new Mesh(new CylinderGeometry(r*.97,r*.97,.025,28),corte);disc.rotation.x=Math.PI/2;disc.position.set(x,y,-2.0+side*5.265);carga.add(disc);for(let k=1;k<=8;k++){const ring=new Mesh(new TorusGeometry(r*k/9,.008,4,36),madeira);ring.position.set(x,y,disc.position.z+side*.016);carga.add(ring);}}
   for(let k=0;k<12;k++){const a=k/12*Math.PI*2;box(carga,.035,.035,10.4,madeira,x+Math.sin(a)*r,y+Math.cos(a)*r,-2);}
  }
  for(const z of [-5.4,.7]){for(const s of [-1,1])box(carga,.10,3.1,.12,cinta,s*1.77,2.78,z);box(carga,3.55,.10,.12,cinta,0,4.25,z);}
 }
 const material=compactaGrupo(g,[carga,...rodas,...(g.userData.juntas||[])]);compactaGrupo(carga,[],material);rodas.forEach(r=>compactaGrupo(r,[],material));
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return{g,carga,rodas,tipo,tick(dt,velMS=0){for(const w of rodas)w.rotation.x+=velMS*dt/(motor?.68:1.15);g.userData.passo=(g.userData.passo||0)+dt*(velMS>.1?4:0);const a=velMS>.1?.35:0;(g.userData.bois||[]).forEach((p,i)=>{p.rotation.x=Math.sin(g.userData.passo+(i%4<2?0:Math.PI)+(i%2)*.9)*a;});},dispose(){g.removeFromParent();const gs=new Set(),ms=new Set();g.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);});gs.forEach(x=>{if(!x.userData.compartilhada)x.dispose();});ms.forEach(x=>x.dispose());}};
}
