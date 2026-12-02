import {compactaGrupo} from '../compactacao.js';
import {Group,Mesh,BoxGeometry,CylinderGeometry,SphereGeometry,MeshStandardMaterial} from 'three';
import {U} from '../config.js';
export const MODELOS_BRASILEIROS=['Volkswagen Gol','Fiat Uno','Chevrolet Chevette','Volkswagen Kombi'];
export function apoiaVeiculo(g,cen,{entreEixos=2.6*U,bitola=1.5*U}={}){
 const yaw=g.rotation.y,tx=Math.sin(yaw),tz=Math.cos(yaw),nx=Math.cos(yaw),nz=-Math.sin(yaw),h=[];
 for(const a of [-1,1])for(const b of [-1,1]){const x=g.position.x+tx*a*entreEixos/2+nx*b*bitola/2,z=g.position.z+tz*a*entreEixos/2+nz*b*bitola/2;h.push(cen.chao(x,z,cen.relevo(x,z)+2*U));}
 if(!h.every(Number.isFinite))return false;
 g.rotation.order='YXZ';g.rotation.x=-Math.atan2((h[2]+h[3]-h[0]-h[1])/2,entreEixos);g.rotation.z=Math.atan2((h[1]+h[3]-h[0]-h[2])/2,bitola);
 g.position.y=h.reduce((a,b)=>a+b)/4+.035;return true;
}
export function criarCarroBrasileiro(tipo=0,cor=0x7a3338){
 const g=new Group(),rodas=[],m=c=>new MeshStandardMaterial({color:c,roughness:.65}),pintura=m(cor),borracha=m(0x181c20),vidro=m(0x688b9a),metal=m(0xb2b4ae),luz=m(0xf2db9d),traseira=m(0x982e2d);g.name=MODELOS_BRASILEIROS[tipo];g.userData.modelo=g.name;g.userData.eletronico={nome:g.name,tipo:"veiculo"};
 const box=(w,h,d,mat,x,y,z)=>{const o=new Mesh(new BoxGeometry(w*U,h*U,d*U),mat);o.position.set(x*U,y*U,z*U);g.add(o);return o;};
 const kombi=tipo===3,uno=tipo===1,compr=kombi?4.35:tipo===2?4.1:3.8;
 box(1.65,.58,compr,pintura,0,.73,0);box(1.44,kombi?1.2:.74,kombi?3.65:uno?2.5:2.05,pintura,0,kombi?1.45:1.27,kombi?-.1:-.22);
 box(1.46,kombi?.65:.48,kombi?3.4:uno?2.4:1.92,vidro,0,kombi?1.57:1.35,kombi?-.05:-.22);box(1.52,.10,kombi?3.72:uno?2.52:2.14,pintura,0,kombi?2.1:1.66,kombi?-.1:-.22);
 for(const z of [-compr/2,compr/2])box(1.7,.12,.16,metal,0,.47,z);
 for(const x of [-.56,.56]){box(.34,.22,.055,luz,x,.86,compr/2+.03);box(.25,.2,.055,traseira,x,.88,-compr/2-.03);}
 for(const x of [-.76,.76])for(const z of [-1.22,1.2]){const piv=new Group();piv.position.set(x*U,.32*U,z*U);const roda=new Mesh(new CylinderGeometry(.32*U,.32*U,.19*U,12),borracha);roda.rotation.z=Math.PI/2;piv.add(roda);const hub=new Mesh(new CylinderGeometry(.16*U,.16*U,.20*U,8),metal);hub.rotation.z=Math.PI/2;piv.add(hub);g.add(piv);rodas.push(piv);}
 box(.35,.27,.03,metal,0,.69,compr/2+.075);
 const antigos=new Set();g.traverse(o=>{if(o.isMesh)antigos.add(o.material);});const material=compactaGrupo(g,rodas);rodas.forEach(r=>compactaGrupo(r,[],material));antigos.forEach(m=>m.dispose());
 return{g,rodas,tick(dt,v){for(const r of rodas)r.rotation.x+=v*dt/(.32*U);},dispose(){g.removeFromParent();const gs=new Set(),ms=new Set();g.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}};
}
