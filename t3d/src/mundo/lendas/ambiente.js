import { Group, Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, Fog, Mesh, CircleGeometry, SphereGeometry, TorusGeometry, MeshBasicMaterial } from 'three';
import { U } from '../config.js';
import { descarta } from '../poderes/combate.js';
import { criaBoitata, gritoSom } from '../lenda/criaturas.js';
import { criaAnhanga } from '../lenda/anhanga.js';
import { quadrupede } from '../lugares/hipica.js';

// Um buffer reaproveitado. Nenhuma alocação de partículas/luzes por quadro.
export function criarAmbienteLendas(M,L){
 const g=new Group();g.name='efeitos-limitados-lendas';L.g.add(g);
 const n=96,coords=new Float32Array(n*3),geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(coords,3));
 const mat=new PointsMaterial({color:0x85d9d2,size:.18*U,transparent:true,opacity:.55,depthWrite:false});
 const pontos=new Points(geo,mat);pontos.frustumCulled=false;g.add(pontos);g.visible=false;
 let fogAntes=null,fogLenda=null,cervo=null,serpente=null,cavalo=null,marca=null,chuvaSomAte=0;
 let ultimoModo='',ultimaAparicao=-180,montado=false,fantasma=null;
 let ajuda=null,ninho=null,hotAjuda=null;
 const faros=Array.from({length:8},()=>{const m=L.esfera({x:0,z:0},0xc3e9a7,.4);m.material.depthTest=false;m.material.transparent=true;m.material.opacity=.65;m.renderOrder=950;m.visible=false;return m;});
 function cavaloRaro(){
   if(!L.save.itens.malacara||L.ambiente!=='serracao'||M.ciclo.hora()>=6&&M.ciclo.hora()<19)return false;
   if(!cavalo){cavalo=quadrupede({pelo:0xdce2de,crina:0xdce2de});cavalo.g.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.45;}});L.g.add(cavalo.g);}
   montado=!montado;L.velMontaria=montado?2.8:1;L.alturaMontaria=montado?1.2*U:0;
   M.ctx.mostraAviso(montado?'Montado no Malacara fantasma. Use o caderno para apear.':'Você apeou do Malacara.');return true;
 }
 L.cavaloRaro=cavaloRaro;
 function tick(dt,J){
   window.CanyonMusic?.atenua?.(L.silencioAte>L.tempo?0:L.olhar.cegueira>0||L.audioAbafado>0?.35:L.grito.respostas>=2?.55:1);
   const a=L.chefes.atual,noite=M.ciclo.hora()>=19||M.ciclo.hora()<6,antigo=M.lugares.epoca()==='1950';
   const vistos=L.faroAte>L.tempo?L.npcsVisiveis().filter(n=>L.distancia(n.g.position,J)<70).slice(0,8):[];
   faros.forEach((m,i)=>{m.visible=!!vistos[i];if(vistos[i])m.position.set(vistos[i].g.position.x,vistos[i].g.position.y+2.3*U,vistos[i].g.position.z);});
   if(a?.dados.id==='gritador'&&a.fase===1){
     if(!fantasma){fantasma=quadrupede({pelo:0xdde4e4,crina:0xdde4e4});fantasma.g.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.35;}});L.g.add(fantasma.g);}
     fantasma.g.visible=true;const x=a.centro.x+Math.sin(L.tempo)*22*U,z=a.centro.z+Math.cos(L.tempo*.3)*4*U;fantasma.g.position.set(x,L.chao(x,z),z);fantasma.g.rotation.y=Math.PI/2;fantasma.anima(dt,12*U);
   }else if(fantasma)fantasma.g.visible=false;
   const local=L.local('olaria'),perto=local&&L.distancia(J,local)<170;
   if(L.save.itens.olhosMata&&local&&perto&&!ninho){
     const p={x:local.x+27*U,z:local.z+8*U};ninho=new Group();ninho.position.set(p.x,L.chao(p.x,p.z),p.z);L.g.add(ninho);
     const aro=new Mesh(new TorusGeometry(.4*U,.1*U,5,12),new MeshBasicMaterial({color:0x796044}));aro.rotation.x=-Math.PI/2;aro.position.y=.15*U;ninho.add(aro);
     for(let i=0;i<3;i++){const ovo=new Mesh(new SphereGeometry(.1*U,6,4),new MeshBasicMaterial({color:0xd6dfc6}));ovo.scale.y=1.4;ovo.position.set((i-1)*.15*U,.16*U,0);ninho.add(ovo);}
     if(!L.save.itens.animalSocorrido&&L.criarAnimal){ajuda=L.criarAnimal({x:local.x+20*U,z:local.z-12*U});ajuda.rotation.z=.17;ajuda.userData.ferido=true;
       hotAjuda={id:'lendas-animal-ferido',x:ajuda.position.x,z:ajuda.position.z,r:3*U,rotulo:()=> 'Socorrer o veado ferido',acao(){if(L.save.itens.animalSocorrido)return;L.save.itens.animalSocorrido=true;ajuda.rotation.z=0;ajuda.userData.ferido=false;L.natureza('solta');L.registrar('boitata','Olhos da Mata','Fogo-fátuo','As luzes me guiaram até um veado ferido. Ajudei-o a voltar ao capão.');}};
     }
   }
   if(ninho)ninho.visible=antigo&&noite&&perto;
   if(ajuda)ajuda.visible=antigo&&noite&&perto&&!L.save.itens.animalSocorrido;
   if(hotAjuda){const i=M.cen.hotspots.indexOf(hotAjuda),on=ajuda?.visible;if(on&&i<0)M.cen.hotspots.push(hotAjuda);if(!on&&i>=0)M.cen.hotspots.splice(i,1);}
   if(ninho?.visible&&L.distancia(J,ninho.position)<2&&!L.save.itens.ninhoEncontrado){L.save.itens.ninhoEncontrado=true;L.registrar('boitata','O ninho escondido','Fogo-fátuo','Segui uma luz do banhado e encontrei um ninho. Deixei os ovos em paz.');}
   const modo=!antigo?'normal':L.tempestade>0?'chuva':a?.dados.id==='boitata'?'brasas':a?.dados.id==='lobisomem'?'poeira':L.ambiente==='serracao'?'nevoa':L.ambiente==='visagem'?'sombra':noite&&(L.save.respeito<30||L.save.itens.olhosMata)&&perto?'luzes':'normal';
   g.visible=modo!=='normal';
   if(modo!=='normal'){
     const cor=modo==='brasas'?0xffb43b:modo==='chuva'?0x92b5c8:0x85d9d2;mat.color.setHex(cor);mat.size=(modo==='nevoa'?1.7:modo==='chuva'?.1:.17)*U;mat.opacity=modo==='nevoa'?.08:.55;
     for(let i=0;i<n;i++){
       const ang=i*2.39996,r=(5+(i%16)*1.5)*U,t=L.tempo;
       coords[i*3]=J.x+Math.sin(ang+t*.07)*r;coords[i*3+2]=J.z+Math.cos(ang+t*.07)*r;
       coords[i*3+1]=J.y+(modo==='chuva'?((i*.71-t*14)%18+18)%18:modo==='nevoa'?.6+(i%4)*.25:1+Math.sin(t+i)*.5+(i%4)*.5)*U;
     }
     const guia=ajuda?.visible?ajuda.position:ninho?.visible?ninho.position:null;
     if(guia){const t=(L.tempo%6)/6;coords[0]=J.x+(guia.x-J.x)*t;coords[1]=L.chao(coords[0],J.z+(guia.z-J.z)*t)+U;coords[2]=J.z+(guia.z-J.z)*t;}
     geo.attributes.position.needsUpdate=true;
   }
   if(modo==='nevoa'||modo==='sombra'||modo==='brasas'){
     if(!fogAntes){fogAntes=M.cena.fog;fogLenda=new Fog(modo==='brasas'?0x332b24:0x566568,8*U,55*U);}
     fogLenda.near=(L.save.itens.lampiao||L.save.itens.tocha?12:7)*U;
     fogLenda.far=(L.revelando>0?110:modo==='nevoa'?45:65)*U;M.cena.fog=fogLenda;
   }else if(fogAntes){if(M.cena.fog===fogLenda)M.cena.fog=fogAntes;fogAntes=fogLenda=null;}
   if(modo==='chuva'&&L.tempo>chuvaSomAte){chuvaSomAte=L.tempo+8;gritoSom(.7,.08);L.clareia=Math.max(L.clareia,.6);}
   // Aparições breves usam os modelos existentes e não iniciam outro combate.
   if(antigo&&noite&&perto&&!a&&!M.missoes.ativa&&L.tempo-ultimaAparicao>100&&(L.save.respeito<30||L.save.marcaAte>=M.ciclo.diaJogo())){
     ultimaAparicao=L.tempo;L.aparicaoFim=L.tempo+8;
     if(L.save.marcaAte>=M.ciclo.diaJogo()){
       cervo=criaAnhanga(M.H);cervo.coloca(J.x+25*U,L.chao(J.x+25*U,J.z),J.z,0);L.g.add(cervo.g);
       marca=new Group();L.g.add(marca);
       for(let i=0;i<10;i++){const ang=i*Math.PI/5,x=J.x+Math.sin(ang)*5*U,z=J.z+Math.cos(ang)*5*U,m=new Mesh(new CircleGeometry(.18*U,5),new MeshBasicMaterial({color:0xe4e9e0,side:2}));m.rotation.x=-Math.PI/2;m.position.set(x,L.chao(x,z)+.03*U,z);marca.add(m);}
     }else{serpente=criaBoitata(M,{id:'lenda-aparicao-boitata'});M.poderes.remove(serpente);serpente.coloca(J.x+22*U,J.z);serpente.vaiPara(J.x,J.z);}
   }
   if(L.aparicaoFim&&L.tempo>L.aparicaoFim){if(cervo)descarta(cervo.g);if(marca)descarta(marca);serpente?.some();cervo=serpente=marca=null;L.aparicaoFim=0;}
   cervo?.tick(dt);serpente?.tick(dt,J);
   if(cavalo){cavalo.g.visible=montado||antigo&&noite&&L.ambiente==='serracao';if(montado){cavalo.g.position.set(J.x,L.chao(J.x,J.z),J.z);cavalo.g.rotation.y=J.yaw;cavalo.anima(dt,Math.abs(J.vel||0));}}
   if(!antigo&&montado){montado=false;L.velMontaria=1;L.alturaMontaria=0;}
   ultimoModo=modo;
 }
 function dispose(){window.CanyonMusic?.atenua?.(1);if(fogAntes&&M.cena.fog===fogLenda)M.cena.fog=fogAntes;fogAntes=fogLenda=null;if(cervo)descarta(cervo.g);serpente?.some();if(cavalo)descarta(cavalo.g);if(fantasma)descarta(fantasma.g);faros.forEach(descarta);if(ajuda)descarta(ajuda);if(ninho)descarta(ninho);if(hotAjuda){const i=M.cen.hotspots.indexOf(hotAjuda);if(i>=0)M.cen.hotspots.splice(i,1);}if(marca)descarta(marca);descarta(g);}
 return {tick,dispose};
}
