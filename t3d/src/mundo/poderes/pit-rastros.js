import {Group,Mesh,TorusGeometry,ConeGeometry,MeshBasicMaterial,AdditiveBlending,DoubleSide,BufferGeometry,BufferAttribute,LineSegments,LineBasicMaterial,Vector3} from 'three';
import {U} from '../config.js';
// Pools fixos: rastro e ondas não alocam malhas a cada quadro.
export function criarRastrosPit(G){
 const N=32,historico=Array.from({length:4},()=>[]),p=new Vector3(),pos=new Float32Array(4*(N-1)*6),cores=new Float32Array(pos.length),geo=new BufferGeometry();geo.setAttribute('position',new BufferAttribute(pos,3));geo.setAttribute('color',new BufferAttribute(cores,3));geo.setDrawRange(0,0);
 const material=new LineBasicMaterial({vertexColors:true,transparent:true,opacity:.7,blending:AdditiveBlending,depthWrite:false}),linhas=new LineSegments(geo,material);linhas.frustumCulled=false;G.add(linhas);
 const cone=new Mesh(new ConeGeometry(1,1,32,1,true),new MeshBasicMaterial({color:0xc4eeff,transparent:true,opacity:.10,blending:AdditiveBlending,depthWrite:false,side:DoubleSide}));cone.rotation.x=Math.PI/2;const capa=new Group();capa.add(cone);capa.visible=false;G.add(capa);
 const ondas=Array.from({length:6},()=>{const m=new Mesh(new TorusGeometry(1,.022,6,48),new MeshBasicMaterial({color:0xc3eaff,transparent:true,opacity:0,blending:AdditiveBlending,depthWrite:false}));m.visible=false;G.add(m);return{g:m,t:99};});let sonic=false,tempo=0,ultimaOnda=0;
 function onda(origem,yaw){const a=ondas.find(o=>o.t>1.3)||ondas[0];a.t=0;a.g.position.copy(origem);a.g.rotation.set(0,yaw,0);a.g.visible=true;}
 function tick(dt,A,pecas,kmh,espaco,on,rumo=A.av.rotation.y){tempo+=dt;const forca=Math.min(1.7,kmh/1200),frente=kmh>=1200;
  if(on&&frente&&!sonic){onda(A.av.position,rumo);sonic=true;}if(!on||kmh<1100)sonic=false;
  if(on&&frente&&tempo-ultimaOnda>.32){ultimaOnda=tempo;onda(A.av.position,rumo);}
  capa.visible=on&&frente;if(capa.visible){capa.position.copy(A.av.position);capa.rotation.y=rumo;cone.scale.set((2+forca*2)*U,(5+forca*14)*U,(2+forca*2)*U);cone.position.z=-(5+forca*14)*U/2+2*U;cone.material.opacity=.05+forca*.04;}
  for(const o of ondas){o.t+=dt;if(o.t>1.3){o.g.visible=false;continue;}o.g.scale.setScalar((1+o.t*(10+forca*12))*U);o.g.material.opacity=(1-o.t/1.3)*.26;}
  let n=0;for(let j=0;j<4;j++){const h=historico[j];if(on&&(kmh>50||espaco)){pecas[j].g.getWorldPosition(p);if(h.length&&p.distanceTo(h[0])>200*U)h.length=0;h.unshift(p.clone());h.length=Math.min(h.length,N);}else h.length=0;
   for(let i=1;i<h.length;i++){for(const q of [h[i-1],h[i]]){pos.set([q.x,q.y,q.z],n*3);const c=(1-i/N)*(.35+forca*.5);cores.set([c*.48,c*.65,c],n*3);n++;}}}
  geo.setDrawRange(0,n);geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;material.opacity=.3+Math.min(1,forca)*.55;
 }
 function impacto(p){onda(p,0);sonic=false;historico.forEach(h=>h.length=0);}
 function dispose(){[linhas,capa,...ondas.map(o=>o.g)].forEach(o=>{o.removeFromParent();o.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});});}
 return{tick,impacto,dispose,linhas,ondas,capa};
}
