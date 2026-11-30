import {Group,Mesh,BoxGeometry,CylinderGeometry,MeshStandardMaterial} from 'three';
import {U} from '../config.js';
import {quadrupede} from '../lugares/hipica.js';
import {compactaAnimal} from './animais-compactos.js';
import {criarCaminhaoMadeira} from './caminhao-madeira.js';
export function criarCarroca(tracao='cavalos'){
 const c=criarCaminhaoMadeira('tabuas'),animais=[];c.g.name='carroca-'+tracao;c.g.userData.tracao=tracao;c.carga.visible=false;
 if(tracao!=='bois'){
  for(const j of c.g.userData.juntas||[])j.removeFromParent();c.g.userData.bois=[];
  for(const s of [-1,1]){const a=compactaAnimal(quadrupede({mula:tracao==='mulas',pelo:s===1?0x765440:0x493c32}));a.g.scale.multiplyScalar(1/U);a.g.position.set(s*.8,0,7.4);c.g.add(a.g);animais.push(a);}
 }
 const m=new MeshStandardMaterial({color:0x9c8866,roughness:1});
 for(let i=0;i<8;i++){const saco=new Mesh(new CylinderGeometry(.42,.5,.8,8),m);saco.position.set((i%2-.5)*1.2,1.85,-4.5+Math.floor(i/2)*1.2);c.g.add(saco);}
 const antigo=c.tick;c.tick=(dt,v)=>{antigo(dt,v);animais.forEach(a=>a.anima(dt,v*U));};return c;
}
