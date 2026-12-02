import {Raycaster,Vector3,Box3} from 'three';
import {U} from '../config.js';
// Varredura do segmento inteiro evita atravessar uma parede entre dois quadros.
// Só usa sólidos visíveis: as barreiras antigas do mapa não são obstáculos de voo.
export function criarColisaoVoo(M){
 const ray=new Raycaster(),origem=new Vector3(),dir=new Vector3(),segmento=new Box3(),cache=new WeakMap();let malhas=[],proxima=0;
 function atualiza(){const set=new Set(),adiciona=o=>{if(!o?.isMesh)return;for(let p=o;p;p=p.parent)if(/gaucho|quadrupede|pit-voo|npc-|pessoa-/i.test(p.name))return;const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.every(m=>m.transparent||m.visible===false))return;set.add(o);};M.cen.grupo.traverse(o=>{if(o.userData.pisoCaminhavel||o.isInstancedMesh&&/arauc|arvore|florest|mata/i.test(o.name+' '+o.parent?.name)||/^fortaleza-paredao|^rocha-itaim/.test(o.name))adiciona(o);});for(const g of M.cidade?.S.zonas.values()||[])g.traverse(adiciona);for(const v of M.lugares?.S.vivos.values()||[])v.o.g?.traverse(adiciona);malhas=[...set];}
 function testa(de,ate,t){if(t>=proxima){atualiza();proxima=t+.75;}origem.set(de.x,de.y+U,de.z);dir.set(ate.x-de.x,ate.y-de.y,ate.z-de.z);const comprimento=dir.length();if(comprimento<.001)return null;dir.divideScalar(comprimento);ray.set(origem,dir);ray.near=0;ray.far=comprimento+.5*U;segmento.setFromPoints([origem,origem.clone().addScaledVector(dir,ray.far)]).expandByScalar(.5*U);let hit=null;
  for(const m of malhas){if(!m.parent)continue;let visivel=true;for(let p=m;p;p=p.parent)if(!p.visible){visivel=false;break;}if(!visivel)continue;let c=cache.get(m);if(!c||c.geo!==m.geometry||c.versao!==m.geometry.attributes.position.version||c.instancia!==m.instanceMatrix?.version||c.count!==m.count){m.updateWorldMatrix(true,false);if(m.isInstancedMesh)m.computeBoundingBox();else m.geometry.computeBoundingBox();c={instancia:m.instanceMatrix?.version,count:m.count,geo:m.geometry,versao:m.geometry.attributes.position.version,box:(m.isInstancedMesh?m.boundingBox:m.geometry.boundingBox).clone().applyMatrix4(m.matrixWorld)};cache.set(m,c);}if(!c.box.intersectsBox(segmento))continue;const q=ray.intersectObject(m,false)[0];if(q&&(!hit||q.distance<hit.distance))hit=q;}
  if(!hit)return null;const p=origem.clone().addScaledVector(dir,Math.max(0,hit.distance-.7*U));return{x:p.x,y:p.y-U,z:p.z,ponto:hit.point.clone(),objeto:hit.object.name||'obstáculo'};
 }
 return{testa,atualiza};
}
