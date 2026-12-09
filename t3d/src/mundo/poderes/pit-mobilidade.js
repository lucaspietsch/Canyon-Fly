import {criarColisaoVoo} from './pit-colisao.js';
import {criarEventosPit} from './pit-eventos.js';
import {U} from '../config.js';
export const PIT_MOBILIDADE = {
 terra: 1.7, vooMS: 90, turboMS: 150, alturaM: 2, minAlturaM: .6,
 maxAlturaM: 720, verticalMS: 22, maxKMH: 4000,
 maxVerticalMS: 4000 / 3.6, maxVerticalAvancoMS: 464 / 3.6, decolagemM: 30,
};
export function criarVooPit(M,ativo){
 const colisao=criarColisaoVoo(M),eventos=criarEventosPit(M);
 const S={fase:'solo',faseT:0,potencia:0,verticalMS:0,turboPreparado:false,decolando:false,alvoY:0,voando:false,alturaM:2,origem:null,absolutaY:null,automatico:false,ultimoW:-Infinity,mortes:0,imuneAte:0,t:0,teclas:new Set()};
 const limpa=()=>{S.teclas.clear();S.automatico=false;S.verticalMS=0;};
 const cima=e=>{const tinha=S.teclas.delete(e.code);if(['KeyE','Digit2','Numpad2'].includes(e.code)&&tinha)eventos.emite('turbo3x',{ativo:turbo()});},oculta=()=>{if(typeof document!=='undefined'&&document.hidden)limpa();};
 if(typeof window!=='undefined'){window.addEventListener('keyup',cima,true);window.addEventListener('blur',limpa);document.addEventListener('visibilitychange',oculta);}
 function pousa(forca=false){const J=M.jogador();if(!J)return false;let q=M.cen.extraChao?.limite?.(J.x,J.z)||[J.x,J.z];const apoio=M.cen.chao;const alturas=apoio?[[0,0],[-.55*U,0],[.55*U,0],[0,-.55*U],[0,.55*U]].map(([dx,dz])=>apoio(q[0]+dx,q[1]+dz,1e9)):[];const ingreme=alturas.length&&Math.max(...alturas)-Math.min(...alturas)>1.2*U;if(ingreme&&!forca){M.ctx?.mostraAviso('Procure uma superfície mais plana para pousar');return false;}if(ingreme&&forca)q=S.origem||q;if(M.cen.extraChao?.bloqueado?.(...q)){if(!forca){M.ctx?.mostraAviso('Procure terra firme para pousar');return false;}q=S.origem||q;}if(Math.hypot(q[0]-J.x,q[1]-J.z)>.1)M.ctx.teleporta(...q);S.voando=false;S.fase="solo";S.decolando=false;S.potencia=0;eventos.atualiza({velocidadeMS:0,potencia:0,voando:false});eventos.estado("voo","pouso");limpa();M.H?.andarMod?.parar?.();if(M.transformacao){M.transformacao.S.alvoAlt=0;if(forca)M.transformacao.S.alt=0;}M.ctx?.mostraAviso('Pit pousando');return true;}
 function voo(on=!S.voando){if(!ativo()||M.H?.andarMod?.emCinema?.()||M.ctx?.construindo?.())return false;if(!on)return pousa();if(S.voando)return true;const J=M.jogador();if(!J)return false;limpa();S.origem=[J.x,J.z];S.voando=true;S.alturaM=0;S.absolutaY=J.y;S.alvoY=J.y+PIT_MOBILIDADE.decolagemM*U;S.fase='preparacao';S.faseT=0;S.decolando=true;S.potencia=0;S.turboPreparado=false;eventos.estado('voo','propulsores:inicializacao');M.transformacao.S.alvoAlt=M.transformacao.S.alt=0;if(M.poderes?.pit)M.poderes.pit.S.tipo='enxame';M.ctx?.mostraAviso(M.ctx?.toque?'Decolagem até 30 m · puxe o manche para subir · Acelerar impulsiona · Turbo prepara Mach 3':'Decolagem até 30 m · W/S altura · setas direcionam · 2 ativa Mach 3 · Espaço acelera · L pousa');return true;}
 function tecla(e) {
  if(!S.voando||!ativo()||e.ctrlKey||e.metaKey||e.altKey)return false;
  const preparaMach = M.ctx?.toque ? e.code==='KeyE' : e.code==='Digit2'||e.code==='Numpad2';
  if(!preparaMach&&!['KeyW','KeyS','KeyA','KeyD'].includes(e.code))return false;
  e.preventDefault?.();
  if(e.code==='KeyA'||e.code==='KeyD'){S.teclas.add(e.code);return true;}   // A/D no ar: giram o CORPO do Pit (horário/anti-horário), sem mudar a direção do voo
  if(preparaMach&&!S.teclas.has(e.code))eventos.emite('turbo3x',{ativo:true});
  S.teclas.add(e.code);
  if(e.code==='KeyW'&&!e.repeat){const t=performance.now();S.automatico=t-S.ultimoW<300;S.ultimoW=t;}
  if(e.code==='KeyS')S.automatico=false;
  return true;
 }
 const subindo=()=>!S.teclas.has('KeyS')&&(S.teclas.has('KeyW')||S.automatico);
 function altura(dt,subir=0,{horizontal=false,hipersonico=false,pilotagem=false,verticalMS=null,intervencao=false,corre=false}={}){
  if(!S.voando||!ativo())return;S.t+=dt;const J=M.jogador();if(!J)return;const piso=M.cen.chao(J.x,J.z,1e9);if(S.absolutaY===null)S.absolutaY=piso+S.alturaM*U;
  if(dt>0){
   S.faseT+=dt;
   if(S.fase==='preparacao'&&S.faseT>=.35){S.fase='ignicao';S.faseT=0;eventos.estado('voo','jatos:ignicao');}
   if(S.fase==='ignicao'&&S.faseT>=.45){S.fase='elevacao';S.faseT=0;eventos.estado('voo','decolagem');}
   if(S.fase==='preparacao'||S.fase==='ignicao'){S.potencia=S.fase==='preparacao'?S.faseT/.35*.2:.2+Math.min(1,S.faseT/.45)*.8;return;}
   S.potencia=1;
   const v=S.teclas.has('KeyS')?-1:S.teclas.has('KeyW')||S.automatico?1:subir;
   if(intervencao||v){S.decolando=false;S.fase='voo';}
   const mach=turbo()&&hipersonico;let alvo;
   if(S.decolando){const falta=Math.max(0,(S.alvoY-S.absolutaY)/U);alvo=Math.min(mach?400/3.6:hipersonico?44:14,Math.sqrt(2*(mach?200:25)*falta),falta*(mach?8:3));}
   else if(pilotagem&&verticalMS!==null&&!v)alvo=verticalMS;
   else {
    const empuxoAcelerado = hipersonico && (!horizontal || v < 0);
    const velocidadeVertical = empuxoAcelerado ? velocidade(corre,true)/U :
      PIT_MOBILIDADE.verticalMS * (!horizontal && turbo() ? 3 : 1);
    alvo = v * velocidadeVertical;
   }
   const respostaVertical = horizontal ? 1 + .16 * Math.min(1, Math.abs(J.vel || 0) / U / (300 / 3.6)) : 1;
   if (horizontal && v) alvo *= respostaVertical;
   const limiteVertical = horizontal ? PIT_MOBILIDADE.maxVerticalAvancoMS : PIT_MOBILIDADE.maxVerticalMS;
   alvo = Math.max(-limiteVertical, Math.min(limiteVertical, alvo));
   S.verticalMS += (alvo - S.verticalMS) * (1 - Math.exp(-dt * (S.decolando ? 7 : 5) * respostaVertical));
   S.verticalMS = Math.max(-PIT_MOBILIDADE.maxVerticalMS, Math.min(PIT_MOBILIDADE.maxVerticalMS, S.verticalMS));
   let dy=S.verticalMS*U*dt;if(S.decolando){const falta=S.alvoY-S.absolutaY;dy=Math.max(0,Math.min(dy,falta));if(falta<.08*U){S.absolutaY=S.alvoY;dy=0;S.verticalMS=0;S.decolando=false;S.fase='voo';eventos.estado('voo','voo:estacionario');}}S.absolutaY+=dy;
   const estado=mach?'mach3':hipersonico?'aceleracao':Math.abs(S.verticalMS)>.2||horizontal?'voo:normal':Math.abs(J.vel||0)/U>1?'desaceleracao':'voo:estacionario';if(!S.decolando)eventos.estado('voo',estado);
   eventos.atualiza({velocidadeMS:Math.hypot((J.vel||0)/U,S.verticalMS),potencia:S.potencia,estagio:mach?'mach3':'normal',voando:true});
  }
  const min=piso+(S.decolando?0:PIT_MOBILIDADE.minAlturaM)*U,max=Math.max(piso,M.cen.chaoNivel??piso)+PIT_MOBILIDADE.maxAlturaM*U;
  S.absolutaY=Math.max(min,Math.min(max,S.absolutaY));S.alturaM=(S.absolutaY-piso)/U;if(S.absolutaY>=max-.01){S.automatico=false;S.verticalMS=0;}
  M.transformacao.S.alvoAlt=M.transformacao.S.alt=S.alturaM*U;
 }
 const machTecla=()=>!M.ctx?.toque&&(S.teclas.has('Digit2')||S.teclas.has('Numpad2'));
 const turbo=()=>S.turboPreparado||(M.ctx?.toque?S.teclas.has('KeyE'):machTecla());
 const acelerando=()=>!!M.H?.andarMod?.teclas?.has('Space')||machTecla();
 const velocidade=(corre,espaco=false,turboLigado=turbo())=>(espaco&&turboLigado?PIT_MOBILIDADE.maxKMH/3.6:corre?PIT_MOBILIDADE.turboMS:PIT_MOBILIDADE.vooMS)*U;
 function preparaTurbo(){S.turboPreparado=!S.turboPreparado;eventos.emite('turbo3x',{ativo:S.turboPreparado});return S.turboPreparado;}
 function deslocamento(de,ate,vel){
  const hit=colisao.testa(de,ate,S.t);if(!hit)return null;
  const protegido=M.poderes?.pit.escudo?.absorve(Math.abs(vel)/U,{ponto:hit.ponto,tipo:'impacto-fisico'});
  if(!protegido&&Math.abs(vel)/U*3.6>=120&&S.t>S.imuneAte){S.mortes++;S.imuneAte=S.t+2;M.status?.dano(M.status.vidaMax());M.status?.cura(M.status.vidaMax());M.missoes?.emite?.('pit:colisao',{x:hit.ponto.x,y:hit.ponto.y,z:hit.ponto.z,mortes:S.mortes});M.ctx?.mostraAviso('Colisão em alta velocidade · Pit renasceu em voo no local');M.poderes?.pit.vooPoderes.impacto?.(hit.ponto);}
  S.absolutaY=hit.y;S.automatico=false;S.decolando=false;S.fase="voo";S.verticalMS=0;S.teclas.clear();return hit;
 }
 function chegadaTemporal({y,piso}){
  if(!ativo())return false;limpa();S.voando=true;S.fase='voo';S.faseT=0;S.decolando=false;S.potencia=1;S.absolutaY=y;S.alvoY=y;S.alturaM=Math.max(PIT_MOBILIDADE.minAlturaM,(y-piso)/U);S.origem=[M.jogador().x,M.jogador().z];
  M.transformacao.S.alt=M.transformacao.S.alvoAlt=S.alturaM*U;return true;
 }
 function desliga(){if(S.voando)pousa(true);S.voando=false;limpa();}
 function dispose(){desliga();eventos.dispose();if(typeof window!=='undefined'){window.removeEventListener('keyup',cima,true);window.removeEventListener('blur',limpa);document.removeEventListener('visibilitychange',oculta);}}
 const giro=()=>(S.teclas.has('KeyD')?1:0)-(S.teclas.has('KeyA')?1:0);
 return{giro,S,eventos,voo,altura,chegadaTemporal,subindo,deslocamento,tecla,limpa,desliga,dispose,preparaTurbo,voando:()=>S.voando&&ativo(),turbo,acelerando,velocidade};
}
