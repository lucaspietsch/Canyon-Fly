import { Vector3, Mesh, TorusGeometry, MeshBasicMaterial } from 'three';
import { U } from '../config.js';
import { criarVisualLobisomem } from '../lenda/lobisomem-visual.js';
import { criarVisualGritador } from '../lenda/gritador-visual.js';
import { criaBoitata, gritoSom } from '../lenda/criaturas.js';
import { criaAnhanga } from '../lenda/anhanga.js';
import { descarta } from '../poderes/combate.js';
import { faseAtual, danoEfetivo, limita, podeAparecer } from './regras.js';

// Modelos já existentes; os comportamentos/vida/arena vêm dos JSONs.
function modelo(M, id){
  if(id === 'lobisomem'){
    const v = criarVisualLobisomem(); v.g.scale.setScalar(U);
    return { g:v.g, pos:()=>v.g.position, tick:(t, ataque, movendo)=>v.tick(t, ataque === 'dupla' ? (t % .6 < .3 ? 0 : 1) : -1, (t % .3) / .3, movendo), dispose:()=>v.dispose() };
  }
  if(id === 'gritador'){
    const v = criarVisualGritador(); v.g.scale.setScalar(U);
    const espora = new Mesh(new TorusGeometry(.1,.018,4,8),new MeshBasicMaterial({color:0x665544}));
    espora.position.set(.22,.12,-.2); v.g.add(espora);
    return { g:v.g, pos:()=>v.g.position, tick:(t,ataque)=>{v.tick(t);v.boca.scale.y=ataque==='berro'?2:.8;}, dispose:()=>v.dispose() };
  }
  if(id === 'boitata'){
    const v = criaBoitata(M,{id:'lenda-modelo-boitata'}); M.poderes.remove(v);
    return { g:v.g, pos:v.pos, coloca:v.coloca, tick:(t,ataque,movendo,dt,destino)=>{v.vaiPara(destino.x,destino.z);v.tick(dt);}, dispose:v.some };
  }
  const v = criaAnhanga(M.H,{incluiTatu:true});
  // Só a forma ativa precisa de uma luz; olhos continuam emissivos.
  let luz = false; v.g.traverse(o=>{if(o.isPointLight){o.visible=!luz;luz=true;}});
  const copias=Array.from({length:3},(_,i)=>{const c=v.formas.cervo.clone(true);c.visible=false;c.position.set(Math.sin(i*2.1)*8,0,Math.cos(i*2.1)*8);c.traverse(o=>{if(o.isLight)o.visible=false;});v.g.add(c);return c;});
  return {g:v.g,pos:()=>v.g.position,tick:(t,a,m,dt)=>v.tick(dt),forma:v.forma,
    ilusoes(on,revela,t){copias.forEach((c,i)=>{c.visible=on&&!revela;c.rotation.y=t*.4+i*2;});},
    get atual(){return v.atual;},dispose:()=>descarta(v.g)};
}

export function criarChefoes(M, dados, L){
  const S = { atual:null, ultimo:null, tempo:0 };
  const msg = t => M.ctx?.mostraAviso(t);
  const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)/U;
  function inicia(id, centro, op={}){
    if(S.atual || !dados[id] || !centro) return false;
    const fonte=dados[id], d={...fonte,vida:fonte.vida*(op.vidaMult||1)};
    if(!op.forca && !podeAparecer(d,{hora:M.ciclo.hora(),lua:M.ciclo.estado.moonFrac,semana:M.ciclo.diaSemana(),epoca:M.lugares.epoca(),missao:M.missoes.ativa?.id,local:op.local||'olaria'}))return false;
    const v=modelo(M,d.modelo||id), p={x:centro.x+10*U,z:centro.z};
    M.cen.grupo.add(v.g); v.g.visible=true;
    if(v.coloca)v.coloca(p.x,p.z);else v.g.position.set(p.x,M.cen.chao(p.x,p.z,1e9),p.z);
    const a={id:'lenda-'+id,chefe:true,_padrao:true,tipo:'guardiao',nome:d.nome,g:v.g,pos:v.pos,
      hp:d.vida*(op.vidaInicial??1),vidaMax:d.vida,mana:0,manaMax:1,raioM:2,alturaM:id==='anhanga'?2.5:1.8,
      dados:d,barra:d.barra, fase:-1,ataque:null,recarga:1.5,t:0,stun:0,ultAcerto:-1,curou:new Set(),eventos:new Set(),rota:0,
      centro:{...centro}, raioMundo:d.arena.raioM*U,v,op,
      dano(n,elemento){return acerta(n,elemento);},
      aoRaio(dano){L.revela(2);return acerta(dano?.danoInimigo||25,'luz');},
      aoFlecha(dano){return acerta(dano?.danoInimigo||25,'normal');},
      aoOlhos(){a.stun=2;}, aoLabia(){return false;}
    };
    a.ajudantes=[];a.vultos=[];a.desvio=0; a.vidaOriginal=a.hp; M.poderes.registra(a); S.atual=a; S.ultimo=null;
    L.suspendeOlaria(true); msg(d.nome); return true;
  }
  function acerta(n,elemento='normal'){
    const a=S.atual;if(!a||a.morto||a.desistiu||!Number.isFinite(Number(n)))return false;
    if(S.tempo-a.ultAcerto<.2)return false;
    if(elemento==='normal' && L.save.itens.prata)elemento='prata';
    a.ultAcerto=S.tempo;const f=a.dados.fraquezas?.[elemento];
    if(f?.atordoaS){a.stun=f.atordoaS;a.ataque=null;a.curaPendente=0;}
    if(a.dados.barra==='furia'){msg('Apague os focos para acalmar o guardião.');return false;}
    const forte=(a.desvio>0?1.5:1)*(a.dados.id==='anhanga'&&a.fase===3&&L.tempestade>0&&M.personagens.ativo==='tupa'?1.5:1), mult=M.poderes.S.multDano||1;
    a.hp=Math.max(0,a.hp-danoEfetivo(a.dados,n<=5?25:n,elemento)*forte*mult);
    if(a.hp<=0)termina(a.dados.final);return true;
  }
  function acalma(n){const a=S.atual;if(a?.dados.barra!=='furia')return false;a.hp=Math.max(0,a.hp-n);if(!a.hp)termina('acalmado');return true;}
  function termina(resultado){
    const a=S.atual;if(!a)return;
    S.ultimo={id:a.dados.id,resultado};S.atual=null;
    M.poderes.remove(a);a.morto=resultado==='morto';a.desistiu=true; a.v.dispose();a.ajudantes.forEach(descarta);a.vultos.forEach(descarta);
    L.suspendeOlaria(false); M.missoes.emite('lendas:chefe',S.ultimo); L.aoFinalChefe?.(S.ultimo);
    msg(resultado==='acalmado'?'As chamas se acalmam.':resultado==='libertado'?'A maldição perde a força.':resultado==='fugiu'?'O vulto escapou antes do sol.':'Os tropeiros vêm socorrer você.');
  }
  function move(a,dest,vel,dt){
    const p=a.pos(),dx=dest.x-p.x,dz=dest.z-p.z,r=Math.hypot(dx,dz),passo=Math.min(r,vel*U*dt);
    if(a.dados.id==='boitata')return;
    if(r>.01){p.x+=dx/r*passo;p.z+=dz/r*passo;a.g.rotation.y=Math.atan2(dx,dz);}
    p.y=M.cen.chao(p.x,p.z,1e9);
  }
  function impacto(a,k,J){
    if(!J||L.seguro(J,a.dados.id))return;
    const p=a.pos(),direcao=Math.atan2(J.x-p.x,J.z-p.z);
    const naLinha=Math.cos(direcao-(k.rumo??direcao))>.65;
    if(dist(p,J)<=(k.d.alcanceM||3)&&naLinha){
      const nano=M.personagens.ativo==='pit'&&M.poderes?.pit?.escudo?.protegido?.();M.status?.dano(k.d.dano*(k.d.elemento==='fogo'&&M.personagens.ativo==='gauderio'&&M.poderes.gauderio.forma()==='lobo'?2:1),{tipo:'oponente',origem:p,ponto:{x:J.x-Math.sin(direcao)*.6*U,y:J.y+(M.transformacao?.S.alt||0)+U,z:J.z-Math.cos(direcao)*.6*U}});if(k.id==='agarra'&&!nano)L.agarrado=5;
      if(k.id==='berro'){L.treme=2;L.audioAbafado=2;gritoSom(0,.65);}
      if(k.d.empurraM&&!nano){const r=dist(p,J)*U||1;M.ctx.teleporta(J.x+(J.x-p.x)/r*k.d.empurraM*U,J.z+(J.z-p.z)/r*k.d.empurraM*U);}
    }else{a.desvio=1.4;msg('Janela de contra-ataque!');}
  }
  function tick(dt,J){
    S.tempo+=dt;const a=S.atual;if(!a||!J)return;
    if(M.lugares.epoca()!=='1950'){termina('fugiu');return;}
    if(M.status&&M.status.S.vida<=0){termina('derrota');return;}
    if(dist(J,a.centro)>a.dados.arena.raioM+25){termina('fugiu');return;}
    a.t+=dt;a.stun=Math.max(0,a.stun-dt);a.desvio=Math.max(0,a.desvio-dt);
    const porEvento=a.dados.fases.findLastIndex(f=>f.evento&&a.eventos.has(f.evento));
    const i=porEvento>=0?porEvento:faseAtual(a.dados,a.hp),f=a.dados.fases[i];
    if(i!==a.fase){a.fase=i;a.ataque=null;a.recarga=2;msg(f.nome);if(a.dados.id==='anhanga')L.silencioAte=L.tempo+1;if(f.forma)a.v.forma?.(f.forma);L.clareia=.7;}
    if(f.formas && Math.floor(a.t/5)!==a.ultimaForma){a.ultimaForma=Math.floor(a.t/5);a.v.forma?.(f.formas[a.ultimaForma%f.formas.length]);L.clareia=.7;}
    a.v.ilusoes?.(i===0,L.revelando>0,a.t);
    if(a.dados.id==='anhanga'&&i===1&&!a.ajudantes.length&&L.criarAnimal)for(let k=0;k<2;k++)a.ajudantes.push(L.criarAnimal({x:a.centro.x+(k?8:-8)*U,z:a.centro.z}));
    for(const b of a.ajudantes){b.visible=i===1;if(b.visible){const d=Math.hypot(J.x-b.position.x,J.z-b.position.z)||1;b.position.x+=(J.x-b.position.x)/d*2*U*dt;b.position.z+=(J.z-b.position.z)/d*2*U*dt;b.position.y=M.cen.chao(b.position.x,b.position.z,1e9);if(d<2*U)M.ctx.teleporta(J.x+(J.x-b.position.x)*.25,J.z+(J.z-b.position.z)*.25);}}
    if(a.dados.id==='anhanga'&&i===2&&!a.vultos.length)for(let k=0;k<2;k++){const v=L.pessoa('Socorro!',{x:a.centro.x+(k?10:-10)*U,z:a.centro.z});v.g.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.38;}});a.vultos.push(v.g);}
    a.vultos.forEach(v=>v.visible=i===2&&L.revelando<=0);
    if(a.v.atual==='tatu'){a.g.position.y=M.cen.chao(a.pos().x,a.pos().z,1e9)-Math.max(0,Math.sin(a.t*Math.PI/2.5))*2*U;}
    if(a.dados.id==='anhanga'&&i===3&&M.personagens.ativo==='tupa')L.tempestade=Math.max(L.tempestade,8);
    const h=M.ciclo.hora();if(a.dados.id==='lobisomem'&&h>=6&&h<19){termina('fugiu');return;}
    const p=a.pos(),quieto=a.dados.id==='gritador'&&L.quieto>3&&L.quieto<7;
    if(a.dados.id==='gritador'&&i===0&&a.t>(a.proxGrito||0)){
      a.proxGrito=a.t+7;const pan=Math.sin(Math.atan2(p.x-J.x,p.z-J.z)-(J.camYaw||0));gritoSom(pan,.7);gritoSom(-pan,.2);
    }
    if(a.stun>0||quieto||L.agarrado>0){a.v.tick(a.t,null,false,dt,a.centro);return;}
    if(f.foge){
      const pontos=L.encruzilhadas();const dest=pontos[a.rota%pontos.length];
      if(dest){move(a,dest,f.velMS,dt);if(dist(p,dest)<3){a.rota++;msg('O lobo passou por '+a.rota+' de 7 encruzilhadas.');if(a.rota>=7){termina('fugiu');return;}}}
    }
    if(f.cura&&!a.curou.has(i)&&a.hp<a.vidaMax*.5&&!a.ataque){a.curou.add(i);a.curaPendente=3;a.curaValor=a.vidaMax*f.cura;msg('Ele se espoja na poeira. Use fogo para interromper!');}
    if(a.curaPendente>0){a.curaPendente-=dt;if(a.curaPendente<=0)a.hp=Math.min(a.vidaMax,a.hp+a.curaValor);return;}   // valor da fase em que a cura começou: a fase pode mudar durante a espera
    const seguro=L.seguro(J,a.dados.id),d=dist(p,J);
    if(a.ataque){
      const k=a.ataque;k.t+=dt;
      if(k.t>=k.d.preparo){
        if(k.d.velMS){const vel=k.d.velMS*(L.tempestade>0?.65:1);move(a,{x:p.x+Math.sin(k.rumo)*20*U,z:p.z+Math.cos(k.rumo)*20*U},vel,dt);}
        const impactos=k.d.impactos||[0];while(k.proximo<impactos.length&&k.t>=k.d.preparo+impactos[k.proximo]){impacto(a,k,J);k.proximo++;}
        if(k.t>=k.d.preparo+Math.max(k.d.duracao||.3,impactos.at(-1))){a.ataque=null;a.recarga=k.d.recarga;}
      }
    }else{
      a.recarga-=dt;
      if(a.recarga<=0&&!seguro){const ids=Object.keys(f.ataques),id=ids[(a.turno||0)%ids.length];a.turno=(a.turno||0)+1;
        a.ataque={id,d:f.ataques[id],t:0,proximo:0,rumo:Math.atan2(J.x-p.x,J.z-p.z)};msg(a.ataque.d.aviso);
        if(id==='uivo')L.assusta?.();
        if(id==='uivo'||id==='berro')gritoSom(Math.sin(a.t),.6);
      }else if(!f.foge&&!seguro&&d>3){
        const dest=a.dados.id==='boitata'?{x:a.centro.x+Math.sin(a.t*.45)*18*U,z:a.centro.z+Math.cos(a.t*.45)*18*U}:J;
        move(a,dest,f.velMS*(L.tempestade>0?.7:1),dt);
      }
    }
    const dest={x:a.centro.x+Math.sin(a.t*.45)*18*U,z:a.centro.z+Math.cos(a.t*.45)*18*U};
    a.v.tick(a.t,a.ataque?.id,d>3,dt,dest);
    // Um mesmo modelo some na neblina: sem novas cópias/partículas por quadro.
    if(f.visagem)a.g.visible=Math.sin(a.t*1.5)>.05||!!a.ataque||L.revelando>0;
  }
  return {S,inicia,tick,acerta,acalma,termina,evento(nome){S.atual?.eventos.add(nome);},get atual(){return S.atual;},desliga(){if(S.atual)termina('fugiu');}};
}
