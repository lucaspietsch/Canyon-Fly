import {Group,Mesh,TorusGeometry,ConeGeometry,SphereGeometry,MeshBasicMaterial,AdditiveBlending,DoubleSide,BufferGeometry,BufferAttribute,LineSegments,LineBasicMaterial,Vector3} from 'three';
import {U} from '../config.js';
// Ondas e explosões visuais em pools fixos: nenhum dano ou malha nova por quadro.
export function criarRastrosPit(G){
 const eixoFrente=new Vector3(0,0,1);
 const N=48,historico=Array.from({length:4},()=>[]),p=new Vector3(),origemChoque=new Vector3(),pos=new Float32Array(4*(N-1)*6),cores=new Float32Array(pos.length),geo=new BufferGeometry();geo.setAttribute('position',new BufferAttribute(pos,3));geo.setAttribute('color',new BufferAttribute(cores,3));geo.setDrawRange(0,0);
 const material=new LineBasicMaterial({vertexColors:true,transparent:true,opacity:.7,blending:AdditiveBlending,depthWrite:false}),linhas=new LineSegments(geo,material);linhas.frustumCulled=false;G.add(linhas);
 const cone=new Mesh(new ConeGeometry(1,1,32,1,true),new MeshBasicMaterial({color:0xc4eeff,transparent:true,opacity:.10,blending:AdditiveBlending,depthWrite:false,side:DoubleSide}));cone.rotation.x=Math.PI/2;const capa=new Group();capa.add(cone);
 const vapor=new Mesh(new TorusGeometry(1,.12,6,48),new MeshBasicMaterial({color:0xe4f6ff,transparent:true,opacity:0,blending:AdditiveBlending,depthWrite:false}));vapor.name='pit-anel-condensacao';capa.add(vapor);capa.visible=false;G.add(capa);
 const ondas=Array.from({length:12},()=>{const m=new Mesh(new TorusGeometry(1,.06,6,48),new MeshBasicMaterial({color:0xc3eaff,transparent:true,opacity:0,blending:AdditiveBlending,depthWrite:false}));m.visible=false;G.add(m);return{g:m,t:99,forca:0};});
 const explosoes=Array.from({length:4},()=>{const m=new Mesh(new SphereGeometry(1,16,10),new MeshBasicMaterial({color:0xffcf80,transparent:true,opacity:0,blending:AdditiveBlending,depthWrite:false}));m.visible=false;G.add(m);return{g:m,t:99,forca:0};});
 let sonic=false,tempo=0,ultimaOnda=-99,ultimaExplosao=-99,nivel=0,ultimaQuebra=-99;
 function onda(origem,yaw,forca=1,atraso=0,direcao=null){const a=ondas.find(o=>o.t>1.3)||ondas[0];a.t=-atraso;a.forca=forca;a.g.position.copy(origem);if(direcao)a.g.quaternion.setFromUnitVectors(eixoFrente,direcao);else a.g.rotation.set(0,yaw,0);a.g.material.color.setHex(0xdaf3ff);a.g.visible=true;}
 function explosao(origem,forca){const a=explosoes.find(o=>o.t>.65)||explosoes[0];a.t=0;a.forca=forca;a.g.position.copy(origem);a.g.visible=true;ultimaExplosao=tempo;}
 function tick(dt,A,pecas,kmh,espaco,on,rumo=A.av.rotation.y,direcao=null){tempo+=dt;const forca=Math.min(3.34,Math.max(0,kmh)/1200),frente=kmh>=1200,patamar=on?Math.floor(Math.min(4000,kmh+.1)/800):0;
  origemChoque.copy(A.av.position);origemChoque.y+=2.4;const rompeu=on&&frente&&!sonic;
  if(rompeu){onda(origemChoque,rumo,forca*1.25,0,direcao);onda(origemChoque,rumo,forca,.10,direcao);explosao(origemChoque,forca);sonic=true;ultimaQuebra=ultimaOnda=tempo;}if(!on||kmh<1100)sonic=false;
  if(on&&espaco&&frente&&!rompeu&&patamar>nivel){explosao(origemChoque,forca);onda(origemChoque,rumo,forca,0,direcao);}
  nivel=patamar;
  if(on&&frente&&tempo-ultimaOnda>(espaco?.22:.32)){ultimaOnda=tempo;onda(origemChoque,rumo,forca,0,direcao);}
  if(on&&espaco&&frente&&tempo-ultimaExplosao>.65-.35*Math.min(1,kmh/4000))explosao(origemChoque,forca);
  capa.visible=on&&frente;if(capa.visible){capa.position.copy(origemChoque);if(direcao)capa.quaternion.setFromUnitVectors(eixoFrente,direcao);else capa.rotation.set(0,rumo,0);cone.scale.set((2+forca*2)*U,(5+forca*14)*U,(2+forca*2)*U);cone.position.z=-(5+forca*14)*U/2+2*U;const pulso=Math.max(0,1-(tempo-ultimaQuebra)/.45);cone.material.opacity=.035+forca*.025+pulso*.09;
   vapor.position.z=1.5*U;vapor.scale.setScalar((.85+forca*.22+Math.sin(tempo*18)*.035)*U);vapor.material.opacity=.22+pulso*.48;}
  for(const o of ondas){o.t+=dt;if(o.t<0){o.g.visible=false;continue;}if(o.t>1.3){o.g.visible=false;continue;}o.g.visible=true;o.g.scale.setScalar((1+o.t*(10+o.forca*15))*U);o.g.material.opacity=(1-o.t/1.3)**2*(.48+o.forca*.035);}
  for(const o of explosoes){o.t+=dt;if(o.t>.65){o.g.visible=false;continue;}const k=o.t/.65,r=(.25+Math.sin(k*Math.PI/2)*(2+o.forca*2.2))*U;o.g.scale.set(r,r*.55,r);o.g.material.opacity=(1-k)*(.28+o.forca*.025);}
  let n=0;for(let j=0;j<4;j++){const h=historico[j];if(on&&(kmh>50||espaco)){pecas[j].g.getWorldPosition(p);const salto=Math.max(200*U,Math.abs(kmh)/3.6*U*dt*2+10*U);if(h.length&&p.distanceTo(h[0])>salto)h.length=0;h.unshift(p.clone());h.length=Math.min(h.length,N);}else h.length=0;
   for(let i=1;i<h.length;i++){for(const q of [h[i-1],h[i]]){pos.set([q.x,q.y,q.z],n*3);const c=Math.min(1,(1-i/N)*(.35+forca*.5));cores.set([c*.48,c*.65,c],n*3);n++;}}}
  geo.setDrawRange(0,n);geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;material.opacity=.3+Math.min(1,forca)*.55;
 }
 function semeia(A,pecas,yaw,dist){for(let j=0;j<4;j++){const h=historico[j];h.length=0;pecas[j].g.getWorldPosition(p);for(let i=0;i<12;i++)h.push(new Vector3(p.x-Math.sin(yaw)*dist*i/12,p.y,p.z-Math.cos(yaw)*dist*i/12));}tick(0,A,pecas,320,false,true,yaw);}
 function impacto(p){onda(p,0,2);explosao(p,2);sonic=false;historico.forEach(h=>h.length=0);}
 function dispose(){[linhas,capa,...ondas.map(o=>o.g),...explosoes.map(o=>o.g)].forEach(o=>{o.removeFromParent();o.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});});}
 return{tick,impacto,semeia,dispose,linhas,ondas,explosoes,capa,vapor};
}
