import {Mesh,Matrix4,Float32BufferAttribute,MeshStandardMaterial} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Corpo em uma malha; mantém quadris/joelhos articulados. Só usado nas comitivas.
export function compactaAnimal(q){
 const originais=new Set();q.g.traverse(o=>{if(o.isMesh)originais.add(o.material);});
 const mat=new MeshStandardMaterial({vertexColors:true,roughness:.9}),raiz=q.g;
 function junta(p,ignora=[]){p.updateWorldMatrix(true,true);const inv=new Matrix4().copy(p.matrixWorld).invert(),gs=[],rem=[];
  p.traverse(o=>{if(!o.isMesh)return;for(let a=o.parent;a&&a!==p;a=a.parent)if(ignora.includes(a))return;if(ignora.includes(o))return;
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new Matrix4().multiplyMatrices(inv,o.matrixWorld));const c=o.material.color,colors=[];for(let k=0;k<g.attributes.position.count;k++)colors.push(c.r,c.g,c.b);g.setAttribute('color',new Float32BufferAttribute(colors,3));g.deleteAttribute('uv');gs.push(g);rem.push(o);
  });if(!gs.length)return;const merged=mergeGeometries(gs);gs.forEach(g=>g.dispose());const old=new Set();rem.forEach(o=>{old.add(o.geometry);o.removeFromParent();});old.forEach(g=>{if(!g.userData.compartilhada)g.dispose();});p.add(new Mesh(merged,mat));
 }
 junta(raiz,[...q.pernas,...(q.preserva||[])]);for(const p of q.preserva||[])junta(p);q.pernas.forEach((p,i)=>{junta(p,[q.joelhos[i]]);junta(q.joelhos[i]);});originais.forEach(m=>m.dispose());return q;
}
