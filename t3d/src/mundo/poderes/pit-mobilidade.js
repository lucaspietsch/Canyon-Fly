import {criarColisaoVoo} from './pit-colisao.js';
import {U} from '../config.js';
export const PIT_MOBILIDADE={terra:1.7,vooMS:90,turboMS:150,alturaM:2,minAlturaM:.6,maxAlturaM:180,verticalMS:22,maxKMH:4000};
export function criarVooPit(M,ativo){
 const colisao=criarColisaoVoo(M);
 const S={voando:false,alturaM:2,origem:null,absolutaY:null,automatico:false,ultimoW:-Infinity,mortes:0,imuneAte:0,t:0,teclas:new Set()};
 const limpa=()=>{S.teclas.clear();S.automatico=false;};
 const cima=e=>S.teclas.delete(e.code),oculta=()=>{if(typeof document!=='undefined'&&document.hidden)limpa();};
 if(typeof window!=='undefined'){window.addEventListener('keyup',cima,true);window.addEventListener('blur',limpa);document.addEventListener('visibilitychange',oculta);}
 function pousa(forca=false){const J=M.jogador();if(!J)return false;let q=M.cen.extraChao?.limite?.(J.x,J.z)||[J.x,J.z];const apoio=M.cen.chao;const alturas=apoio?[[0,0],[-.55*U,0],[.55*U,0],[0,-.55*U],[0,.55*U]].map(([dx,dz])=>apoio(q[0]+dx,q[1]+dz,1e9)):[];const ingreme=alturas.length&&Math.max(...alturas)-Math.min(...alturas)>1.2*U;if(ingreme&&!forca){M.ctx?.mostraAviso('Procure uma superfície mais plana para pousar');return false;}if(ingreme&&forca)q=S.origem||q;if(M.cen.extraChao?.bloqueado?.(...q)){if(!forca){M.ctx?.mostraAviso('Procure terra firme para pousar');return false;}q=S.origem||q;}if(Math.hypot(q[0]-J.x,q[1]-J.z)>.1)M.ctx.teleporta(...q);S.voando=false;limpa();M.H?.andarMod?.parar?.();if(M.transformacao){M.transformacao.S.alvoAlt=0;if(forca)M.transformacao.S.alt=0;}M.ctx?.mostraAviso('Pit pousando');return true;}
 function voo(on=!S.voando){if(!ativo()||M.H?.andarMod?.emCinema?.()||M.ctx?.construindo?.())return false;if(!on)return pousa();const J=M.jogador();if(!J)return false;limpa();S.origem=[J.x,J.z];S.voando=true;S.alturaM=2;S.absolutaY=J.y+2*U;M.transformacao.S.alvoAlt=M.transformacao.S.alt=2*U;if(M.poderes?.pit)M.poderes.pit.S.tipo='enxame';M.ctx?.mostraAviso(M.ctx?.toque?'Segure Subir/Descer para ajustar a altura · Hipersônico acelera · Pairar para parar · Pousar para voltar ao chão':'Voo: W sobe · S desce · setas direcionam · E turbo 3× · Espaço até 4.000 km/h · W W subida automática · Q poder · 1 tipo · L pousa');return true;}
 function tecla(e){if(!S.voando||!ativo()||e.ctrlKey||e.metaKey||e.altKey||!['KeyW','KeyS','KeyA','KeyD','KeyE'].includes(e.code))return false;e.preventDefault?.();if(e.code==='KeyA'||e.code==='KeyD')return true;S.teclas.add(e.code);if(e.code==='KeyW'&&!e.repeat){const t=performance.now();S.automatico=t-S.ultimoW<300?true:false;S.ultimoW=t;}if(e.code==='KeyS')S.automatico=false;return true;}
 const subindo=()=>!S.teclas.has('KeyS')&&(S.teclas.has('KeyW')||S.automatico);
 function altura(dt,subir=0,{horizontal=false,hipersonico=false}={}){if(!S.voando||!ativo())return;S.t+=dt;const J=M.jogador();if(!J)return;const piso=M.cen.chao(J.x,J.z,1e9),v=S.teclas.has('KeyS')?-1:S.teclas.has('KeyW')||S.automatico?1:subir;
  if(S.absolutaY===null)S.absolutaY=piso+S.alturaM*U;const velocidade=v>0&&!horizontal?(hipersonico?PIT_MOBILIDADE.maxKMH/3.6:PIT_MOBILIDADE.verticalMS*(S.teclas.has('KeyE')?3:1)):PIT_MOBILIDADE.verticalMS;S.absolutaY+=v*velocidade*U*dt;
  S.absolutaY=Math.max(piso+PIT_MOBILIDADE.minAlturaM*U,Math.min(Math.max(piso,M.cen.chaoNivel??piso)+PIT_MOBILIDADE.maxAlturaM*U,S.absolutaY));S.alturaM=(S.absolutaY-piso)/U;
  if(S.alturaM>=PIT_MOBILIDADE.maxAlturaM-.01)S.automatico=false;
  M.transformacao.S.alvoAlt=M.transformacao.S.alt=S.alturaM*U;
 }
 function deslocamento(de,ate,vel){
  const hit=colisao.testa(de,ate,S.t);if(!hit)return null;
  if(Math.abs(vel)/U*3.6>=120&&S.t>S.imuneAte){S.mortes++;S.imuneAte=S.t+2;M.status?.dano(M.status.vidaMax());M.status?.cura(M.status.vidaMax());M.missoes?.emite?.('pit:colisao',{x:hit.ponto.x,y:hit.ponto.y,z:hit.ponto.z,mortes:S.mortes});M.ctx?.mostraAviso('Colisão em alta velocidade · Pit renasceu em voo no local');M.poderes?.pit.vooPoderes.impacto?.(hit.ponto);}
  S.absolutaY=hit.y;S.automatico=false;S.teclas.clear();return hit;
 }
 function desliga(){if(S.voando)pousa(true);S.voando=false;limpa();}
 function dispose(){desliga();if(typeof window!=='undefined'){window.removeEventListener('keyup',cima,true);window.removeEventListener('blur',limpa);document.removeEventListener('visibilitychange',oculta);}}
 return{S,voo,altura,subindo,deslocamento,tecla,limpa,desliga,dispose,voando:()=>S.voando&&ativo(),turbo:()=>S.teclas.has('KeyE'),velocidade:(corre,espaco=false,turbo=false)=>(espaco?PIT_MOBILIDADE.maxKMH/3.6:(corre?PIT_MOBILIDADE.turboMS:PIT_MOBILIDADE.vooMS)*(turbo?3:1))*U};
}
