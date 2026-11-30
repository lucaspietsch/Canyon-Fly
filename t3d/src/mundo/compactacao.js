import {Mesh,Matrix4,Float32BufferAttribute,MeshStandardMaterial} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Objetos opacos de cenário: uma malha colorida, preservando partes móveis separadas.
export function compactaGrupo(p,ignora=[],mat=new MeshStandardMaterial({vertexColors:true,roughness:.8})){
 p.updateWorldMatrix(true,true);const inv=new Matrix4().copy(p.matrixWorld).invert(),gs=[],rem=[];
 p.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;for(let a=o.parent;a&&a!==p;a=a.parent)if(ignora.includes(a))return;if(ignora.includes(o))return;
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new Matrix4().multiplyMatrices(inv,o.matrixWorld));const c=o.material.color,attr=o.material.vertexColors?g.attributes.color:null,colors=[];
  for(let k=0;k<g.attributes.position.count;k++)colors.push(c.r*(attr?attr.getX(k):1),c.g*(attr?attr.getY(k):1),c.b*(attr?attr.getZ(k):1));g.setAttribute('color',new Float32BufferAttribute(colors,3));g.deleteAttribute('uv');gs.push(g);rem.push(o);
 });if(!gs.length)return;const merged=mergeGeometries(gs);gs.forEach(g=>g.dispose());const old=new Set();rem.forEach(o=>{old.add(o.geometry);o.removeFromParent();});old.forEach(g=>g.dispose());p.add(new Mesh(merged,mat));return mat;
}
