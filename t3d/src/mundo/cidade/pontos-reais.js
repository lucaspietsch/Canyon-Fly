import {Group} from 'three';
import {U} from '../config.js';
import {criarPessoas} from '../gente/pessoas.js';
import {areasUrbanasReais,noPoligono,pontoReal} from './areas-reais.js';
import {loteNaRua} from './ruas.js';
import {construirPontoReal} from './pontos-reais-cenario.js';
export function criarPontosReais(M){
 const g=new Group();g.name='locais-reais-de-cambara';M.cen.grupo.add(g);const S={zona:null,vivos:new Map(),t:0,verifica:0,pessoas:[]};let render=null,excluir=null,base=null;
 function limpa(){for(const a of S.vivos.values())some(a);S.vivos.clear();S.pessoas=[];if(render){render.dispose();render=null;}if(base&&excluir){const i=base.excluir.indexOf(excluir);if(i>=0)base.excluir.splice(i,1);}base=excluir=null;S.zona=null;}
 function some(a){for(const k of a.userData.colisores){const i=M.cen.colisores.indexOf(k);if(i>=0)M.cen.colisores.splice(i,1);}for(const h of a.userData.hotspots||[]){const i=M.cen.hotspots.indexOf(h);if(i>=0)M.cen.hotspots.splice(i,1);}const F=M.cen.extraChao?.superficies,i=F?.indexOf(a.userData.piso);if(i>=0)F.splice(i,1);a.userData.dispose();}
 function monta(id,u,areas){const a=construirPontoReal(M,u,id,areas);g.add(a);S.vivos.set(id,a);M.cen.colisores.push(...a.userData.colisores);const piso=(x,z)=>a.userData.pisos.some(p=>noPoligono(p.pts,x,z))?M.cen.relevo(x,z)+.16*U:null;piso.pisoFixo=true;a.userData.piso=piso;M.cen.extraChao?.superficies.push(piso);a.userData.hotspots=[];
  for(const [i,p]of a.userData.pessoas.entries()){p.id=id+'-'+i;p.pose={legL:0,legR:0,armL:0,armR:0,armLz:.08,armRz:.08,lean:0,sit:0,lie:0,bob:0,headYaw:0,headPitch:0};p.cor={camisa:p.camisa,manga:p.camisa,calca:0x50575d,bota:0x181d21,pele:[0xc6946c,0x925d3e,0xd5a780][i%3],cabelo:0x30251e};p.acess={cabelo:true,rabo:p.rabo,radio:/Bombeir/.test(p.papel),tag:/Bombeir/.test(p.papel)?'bomb':undefined};p.conversa=0;
   if(p.papel!=='Criança'){const h={id:'local-real-'+p.id,x:p.x,z:p.z,r:3*U,rotulo:()=>p.nome+' · '+p.papel,acao:()=>{p.conversa=S.t+7;const fala=p.fala||'Cambará do Sul tem muitos caminhos. Cuide deste espaço e aproveite o passeio.';M.ctx?.mostraAviso(p.nome+': '+fala);M.terminal?.msg('info',p.nome+': '+fala);}};a.userData.hotspots.push(h);M.cen.hotspots.push(h);p.hotspot=h;}
  }
 }
 function tick(dt,J){S.t+=dt;if(!J)return;const u=M.zonas.urbano.find(u=>u.tipo==='cidade'&&!u.item?.regiao);if(!u||M.lugares?.epoca?.()!=='2026'){if(S.zona)limpa();return;}if(S.zona!==u){limpa();S.zona=u;const areas=areasUrbanasReais(u);base=M.vegetacao?.base;if(base?.excluir){excluir=(x,z)=>areas.some(a=>noPoligono(a.pts,x,z));base.excluir.push(excluir);}}
  const areas=areasUrbanasReais(u);S.verifica-=dt;if(S.verifica<=0){S.verifica=.6;for(const id of ['rotula','campo','cemiterio','campus']){const a=areas.find(a=>a.id===id),d=Math.min(...a.pts.map(p=>Math.hypot(p[0]-J.x,p[1]-J.z))),v=S.vivos.get(id);if(!v&&d<(M.H.desempenho?.leve?450:600)*U)monta(id,u,areas);else if(v&&d>800*U){some(v);S.vivos.delete(id);}}}
  S.pessoas=[];for(const a of S.vivos.values()){for(const m of a.userData.movimentos)m.g.rotation.x=Math.sin(S.t*1.7)*.15;for(const p of a.userData.pessoas){const perto=Math.hypot(p.x-J.x,p.z-J.z)<3*U||S.t<p.conversa,f=S.t*.45+p.fase;const pos=p.rota&&!perto; p.x=p.x0+(pos?Math.sin(f)*p.rota*U:0);p.z=p.z0+(pos?Math.cos(f)*p.rota*U:0);p.y=M.cen.chao(p.x,p.z,M.cen.relevo(p.x,p.z)+2*U)+.03;p.yaw=perto?Math.atan2(J.x-p.x,J.z-p.z):f+Math.PI/2;p.pose.legL=pos?Math.sin(S.t*5)*.32:0;p.pose.legR=-p.pose.legL;p.pose.armL=-p.pose.legL*.7;p.pose.armR=perto?-.35:-p.pose.legR*.7;if(p.hotspot){p.hotspot.x=p.x;p.hotspot.z=p.z;}if(Math.hypot(p.x-J.x,p.z-J.z)<180*U)S.pessoas.push(p);}}
  if(S.pessoas.length&&!render){render=criarPessoas(g,20);render.setSombras(false);}if(render){render.inicia();for(const p of S.pessoas)render.escreve(p,true);render.fim();}
 }
 return{S,g,tick,desliga:limpa,loteNaRua:l=>loteNaRua(S.zona?.ruas||[],l,8.2*U),rotula:()=>S.zona?pontoReal('rotula',S.zona):null};
}
