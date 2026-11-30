import {Vector3,Box3} from 'three';
// Índice XZ das faces realmente desenhadas. Construído uma vez por geometria,
// consultado sem raycast de toda a cena a cada passo.
export function indicePiso(mesh,celula=96){
 mesh.updateWorldMatrix(true,false);const p=mesh.geometry.attributes.position,ix=mesh.geometry.index,grid=new Map(),grandes=[],tris=[],v=new Vector3();
 const n=ix?ix.count:p.count;
 for(let i=0;i<n;i+=3){const q=[];for(let k=0;k<3;k++){v.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(mesh.matrixWorld);q.push(v.x,v.y,v.z);}
  const den=(q[5]-q[8])*(q[0]-q[6])+(q[6]-q[3])*(q[2]-q[8]);if(den>=-1e-7)continue;
  const t={q,den},id=tris.push(t)-1,x0=Math.floor(Math.min(q[0],q[3],q[6])/celula),x1=Math.floor(Math.max(q[0],q[3],q[6])/celula),z0=Math.floor(Math.min(q[2],q[5],q[8])/celula),z1=Math.floor(Math.max(q[2],q[5],q[8])/celula);
  if((x1-x0+1)*(z1-z0+1)>256){grandes.push(id);continue;}
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(id);}
 }
 function altura(x,z,teto=Infinity){let h=null;const lista=grid.get(Math.floor(x/celula)+','+Math.floor(z/celula))||[];
  const testa=id=>{const {q,den}=tris[id],a=((q[5]-q[8])*(x-q[6])+(q[6]-q[3])*(z-q[8]))/den,b=((q[8]-q[2])*(x-q[6])+(q[0]-q[6])*(z-q[8]))/den,c=1-a-b;
   if(a>=-1e-5&&b>=-1e-5&&c>=-1e-5){const y=a*q[1]+b*q[4]+c*q[7];if(y<=teto&&(h===null||y>h))h=y;}};
  lista.forEach(testa);grandes.forEach(testa);return h;
 }
 return {altura,triangulos:tris.length};
}
export function criarApoio(M){
 const original=M.cen.chao,cache=new WeakMap(),limites=new WeakMap();let lista=[],tempo=0;
 function atualiza(){lista=[];M.cen.grupo.traverse(o=>{if(!o.isMesh||!o.userData.pisoCaminhavel)return;lista.push(o);o.updateWorldMatrix(true,false);const versao=o.geometry.attributes.position.version,transformacao=o.matrixWorld.elements.join(','),ant=limites.get(o);if(!ant||ant.geo!==o.geometry||ant.versao!==versao||ant.transformacao!==transformacao){o.geometry.computeBoundingBox();limites.set(o,{geo:o.geometry,versao,transformacao,box:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)});cache.delete(o);}});}

 function chao(x,z,y=1e9){let melhor=null;const base=original(x,z,y),teto=y>=1e8?Infinity:y+7;
  for(const o of lista){if(!o.visible||!o.parent)continue;let visivel=true,conectado=false;for(let p=o.parent;p;p=p.parent){if(p===M.cen.grupo)conectado=true;if(!p.visible){visivel=false;break;}}if(!visivel||!conectado)continue;
   const bb=limites.get(o).box;if(x<bb.min.x||x>bb.max.x||z<bb.min.z||z>bb.max.z)continue;
   let c=cache.get(o);const versao=o.geometry.attributes.position.version;
   if(!c||c.geo!==o.geometry||c.versao!==versao){c={geo:o.geometry,versao,indice:indicePiso(o)};cache.set(o,c);}
   const h=c.indice.altura(x,z,teto);if(h!==null&&(melhor===null||h>melhor))melhor=h;
  }
  if(melhor===null)return base;
  for(const f of (M.cen.extraChao?.superficies||[]))if(f.pisoFixo){const h=f(x,z,y);if(h!==null&&h!==undefined&&h<=teto)melhor=Math.max(melhor,h);}
  // Plataformas e escadas editáveis mantêm o apoio analítico e seus limites de degrau.
  const fixo=M.cen.pisoEstrutural?.(x,z,y);if(fixo!==null&&fixo!==undefined&&fixo<=teto)melhor=Math.max(melhor,fixo);
  return melhor+.015;
 }
 atualiza();M.cen.chao=chao;
 return {chao,atualiza,tick(dt){tempo+=dt;if(tempo>.5){tempo=0;atualiza();}},get malhas(){return lista.length;}};
}
const caixa=new Box3(),p=new Vector3();
export function apoiaPes(rig,chao){
 if(!rig?.av||!rig.pernasA)return 0;
 rig.av.updateMatrixWorld(true);let sobe=0;
 for(const j of rig.pernasA.joelho){const bota=j.children.find(o=>o.isGroup&&o.position.y<-.9);if(!bota)continue;caixa.setFromObject(bota);caixa.getCenter(p);
  const piso=chao(p.x,p.z,rig.av.position.y+4);sobe=Math.max(sobe,piso-caixa.min.y);
 }
 if(Number.isFinite(sobe)&&sobe>0&&sobe<24)rig.av.position.y+=sobe+.015;return sobe;
}
