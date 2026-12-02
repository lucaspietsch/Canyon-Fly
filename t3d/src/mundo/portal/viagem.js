import {Vector3} from 'three';
import {U} from '../config.js';
import {aplicaSepia} from '../sepia.js';
import {criarTelaTemporal} from './tela-temporal.js';
import {preparaMateriais,criaMedicaoTemporal} from './preparacao.js';

/** Uma transação: prepara → muda época sob a tela → aquece → renderiza → entrega controle.
 * A tela nunca é liberada por timer. Cancelamento/erro restaura a origem. */
export function criarViagemTemporal(M,{S,constroi,remove,destinoPassado,msg,abreNaCoberta}){
 const tela=M.opts?.telaTemporal||criarTelaTemporal(M),raf=M.opts?.quadroTemporal||(()=>new Promise(requestAnimationFrame));
 let pre=null,desligado=false,geracao=0,medicao=null,esperas=[],aborta=null,apos=null;const recentes=[];
 function valida(token){if(desligado||token!==geracao)throw Error('Viagem temporal cancelada');}
 async function precarrega(prioridade=false){
  if(desligado)return null;tela.preparaImagem?.();
  if(!M.lugares?.item('vila-santana')||!M.vegetacao)return null;
  const audio=M.audioPit?.engine;if(audio&&!S.audioPrePromise)S.audioPrePromise=Promise.all([9,10].map(id=>audio.carrega(id).then(()=>true,()=>false)));
  if(pre&&S.preRaia&&M.lugares.cacheRaia?.pronto!==S.preRaia)pre=null;
  if(pre){if(prioridade)M.filaTemporal.prioriza('raia');return pre;}
  const token=geracao;
  pre=(async()=>{const o=await M.lugares.preparaRaia({prioridade});valida(token);S.preRaia=o;await preparaMateriais(M,o.g,{quadro:raf,valida:()=>valida(token)});return o;})().catch(e=>{pre=null;S.erroPreparo=String(e.message||e);throw e;});
  return pre;
 }
 function quadroRenderizado(){for(const e of [...esperas])if(--e.n<=0){esperas.splice(esperas.indexOf(e),1);e.resolve();}}
 function quadros(n=2){return new Promise((resolve,reject)=>esperas.push({n,resolve,reject}));}
 function aoQuadro(dt){
  if(dt>0){recentes.push(dt*1000);if(recentes.length>120)recentes.shift();}medicao?.quadro(dt);
  if(apos){apos.med.quadro(dt);apos.seg+=dt;if(apos.seg>=3){S.metricasAposChegada=apos.med.fim(M.renderer,M.filaTemporal);apos=null;}}
 }
 function captura(){
  const a=M.H.andarMod,t=M.transformacao?.S,m=M.poderes?.pit?.mobilidade?.S;
  return {mov:a.capturaTemporal?.()||{...M.jogador()},antigo:M.lugares.S.antigo,transformacao:t?{ativa:t.ativa,id:t.id,manualPit:t.manualPit,alt:t.alt,alvoAlt:t.alvoAlt}:null,mobilidade:m?{...m,teclas:new Set(m.teclas)}:null};
 }
 async function restaura(orig){
  const a=M.H.andarMod,L=M.lugares;
  if(orig.antigo){L.entraAntigo(orig.mov.x,orig.mov.z);L.ativaRaia();}else{L.suspendeRaia?.();L.saiAntigo();}
  const t=orig.transformacao;
  if(t){if(!t.ativa&&M.transformacao.S.ativa)M.transformacao.desliga();else if(t.ativa&&!M.transformacao.S.ativa)M.transformacao.liga(t.id,t.manualPit);M.transformacao.S.alt=t.alt;M.transformacao.S.alvoAlt=t.alvoAlt;}
  if(orig.mobilidade){Object.assign(M.poderes.pit.mobilidade.S,orig.mobilidade);M.poderes.pit.mobilidade.S.teclas=new Set();}
  if(a.aplicaTemporal)a.aplicaTemporal(orig.mov);else a.colocar(orig.mov.x,orig.mov.z,orig.mov.yaw+Math.PI);
  if(S.p)S.p.g.visible=!orig.antigo;if(S.volta)S.volta.g.visible=orig.antigo;
  aplicaSepia(orig.antigo);M.zonas?.tick(1,M.jogador());await M.vegetacao.preparaEpoca().catch(()=>{});a.preparaQuadroTemporal?.();
 }
 function destino(o,passado,orig){
  if(!passado){const p=S.origemPresente?.mov||M.lugares.item('praca')?.chegada||orig.mov;return {x:p.x-Math.sin(p.yaw||0)*14*U,z:p.z-Math.cos(p.yaw||0)*14*U,yaw:p.yaw||0};}
  const h=o?.hipica?.();if(!h)return destinoPassado();
  const a=h.chegada,b=h.largada,dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
  return {x:a[0]+dx/l*45*U-dz/l*18*U,z:a[1]+dz/l*45*U+dx/l*18*U,yaw:Math.atan2(dx,dz)};
 }
 function chega(dst,passado,orig){
  const a=M.H.andarMod,pit=M.personagens?.ativo==='pit',piso=M.cen.chao(dst.x,dst.z,1e9);
  if(!Number.isFinite(piso))throw Error('Superfície de chegada indisponível');
  a.colocar(dst.x,dst.z,dst.yaw+Math.PI);
  if(pit){
   if(!M.transformacao.ativa()&&!M.transformacao.liga('pit',true))throw Error('Modelo robótico indisponível');
   const y=piso+(passado?55:30)*U;
   if(!M.poderes.pit.mobilidade.chegadaTemporal({y,piso}))throw Error('Voo indisponível');
   a.aplicaTemporal?.({y:piso,yaw:dst.yaw,camYaw:dst.yaw+Math.PI,vel:90*U,vy:0,noChao:true,camOff:0,pitchVoo:0,rollVoo:0});
  }else a.aplicaTemporal?.({fp:orig.mov.fp,vel:0});
  a.preparaQuadroTemporal?.();
  const j=M.jogador();
  if(pit)M.poderes.pit.vooPoderes.preparaChegadaTemporal?.();
  if(passado){if(!S.volta){const x=j.x-Math.sin(dst.yaw)*12*U,z=j.z-Math.cos(dst.yaw)*12*U;S.volta=constroi(x,z,dst.yaw,'volta',{elevacao:pit?55*U:0});}S.volta.g.visible=true;}
  else abreNaCoberta();
  return {j,piso,pit};
 }
 async function executa(passado){
  if(S.viajando||desligado||!M.jogador())return false;
  const orig=captura(),token=geracao,med=criaMedicaoTemporal();medicao=med;
  S.metricasAntes={fps:recentes.length?1000/(recentes.reduce((a,b)=>a+b,0)/recentes.length):null,maxQuadroMS:recentes.length?Math.max(...recentes):null,heapBytes:globalThis.performance?.memory?.usedJSHeapSize??null};
  S.viajando=true;M.transicaoTemporal=true;S.pronta=false;
  M.H.andarMod.parar?.();tela.abre(passado);S.artePendente=!tela.temArte;
  let rejeita;const cancelamento=new Promise((_,reject)=>rejeita=reject);aborta=rejeita;
  const tarefa=async()=>{
   await raf();await raf();valida(token);med.etapa('tela-apresentada');
   const total=8;let feitos=0;const etapa=(nome)=>{valida(token);med.etapa(nome);tela.progresso(++feitos/total,nome);};
   const o=passado?await precarrega(true):null;etapa('Cenário e personagens preparados');
   const dst=destino(o,passado,orig);if(!dst)throw Error('Destino não encontrado');
   if(S.p)S.p.g.visible=false;if(S.volta)S.volta.g.visible=false;
   if(passado){M.lugares.entraAntigo(dst.x,dst.z);M.lugares.ativaRaia();}else{M.lugares.suspendeRaia?.();M.lugares.saiAntigo();}
   aplicaSepia(passado);M.ctx.teleporta(dst.x,dst.z);
   M.zonas?.tick(1,M.jogador());
   if(M.cidade?.preparaTemporal)await M.filaTemporal.adiciona(M.cidade.preparaTemporal(M.jogador()),{id:'cidade-chegada',prioridade:true});else M.cidade?.tick(1,M.jogador());
   if(M.lugares.preparaTemporal)await M.filaTemporal.adiciona(M.lugares.preparaTemporal(M.jogador()),{id:'lugares-chegada',prioridade:true});
   etapa('Terreno e época preparados');
   await M.vegetacao.preparaEpoca();valida(token);
   etapa('Vegetação preparada');
   M.apoio?.atualiza();const chegada=chega(dst,passado,orig);
   M.cen.tick?.(0,dst.x,dst.z);M.entornoRaia?.tick(.001,M.jogador());
   M.apoio?.atualiza();for(const [dx,dz]of[[0,0],[-U,0],[U,0],[0,-U],[0,U]])M.cen.chao(dst.x+dx,dst.z+dz,1e9);
   o?.mudaEpoca?.('1950',{silencioso:true});o?.tick(.001,M.jogador());
   M.ciclo?.modoVila?.(passado);M.ciclo?.tick?.(0,M.cam.position);M.preparaLuzTemporal?.();
   etapa('Colisões, voo e câmera preparados');
   function* perto(){if(M.vegetacao.capim.preparaPerto)yield* M.vegetacao.capim.preparaPerto(M.jogador());if(M.vegetacao.samambaias.preparaPerto)yield* M.vegetacao.samambaias.preparaPerto(M.jogador());}
   await M.filaTemporal.adiciona(perto(),{id:'vegetacao-chegada',prioridade:true});M.vegetacao.arvores.tick(1,M.jogador());
   M.mapa?.tick(1,M.jogador());M.H.andarMod.preparaQuadroTemporal?.();if(chegada.pit)M.poderes.pit.vooPoderes.preparaChegadaTemporal?.();
   etapa('HUD, mapa e animações preparados');
   const audio=M.audioPit?.engine;
   S.audioChegada=S.audioPrePromise?await S.audioPrePromise:audio?await Promise.all([9,10].map(id=>audio.carrega(id).then(()=>true,()=>false))):[];
   etapa('Áudio preparado');
   const raizes=[o?.g,M.ctx?.avatar?.()?.av,S.volta?.g,S.p?.g,M.cen.grupo];
   await preparaMateriais(M,{updateWorldMatrix(){M.cena.updateMatrixWorld(true);},traverse(fn){const vistos=new Set();for(const r of raizes)r?.traverse(n=>{if(!vistos.has(n)){vistos.add(n);fn(n);}});}},{quadro:raf,valida:()=>valida(token)});
   etapa('Materiais preparados');
   // Confirma quadros renderizados pelo loop real, já com câmera, colisões e HUD finais.
   await quadros(3);valida(token);etapa('Primeiros quadros apresentados');
   if(passado){S.origemPresente=orig;remove('p');M.missoes?.emite('epoca',{epoca:'1950'});M.missoes?.emite('portal:passado',{});}else remove('volta');
   S.pronta=true;S.chegouEm=performance.now();
   M.H.andarMod.parar?.(); // descarta dedos/teclas que ficaram pressionados sob a transição
   // parar limpa os comandos, não a fase de voo nem a pose já preparada.
   if(chegada.pit){M.H.andarMod.aplicaTemporal?.({vel:90*U});const j=M.jogador(),p=new Vector3(j.x,j.y+(M.transformacao.S.alt||0)+2.4,j.z);M.poderes.pit.vooPoderes.impacto(p);M.poderes.pit.vooPoderes.preparaChegadaTemporal?.();audio?.toca(9,{chave:'temporal:chegada',prioridade:85,intervalo:1});audio?.toca(10,{chave:'temporal:estrondo',prioridade:85,intervalo:1});}
   M.audioPit?.tick(0,M.jogador());
   msg('sobrenatural',passado?'Raia, 1950 — dia de carreira. O portal verde e dourado brilha atrás de você.':'Você voltou ao presente.');
   M.ctx.mostraAviso(passado?'1950 — Raia':'De volta ao presente');
   return true;
  };
  try{return await Promise.race([tarefa(),cancelamento]);}
  catch(e){S.erro=String(e.message||e);if(!desligado){await restaura(orig);M.ctx?.mostraAviso('A viagem foi interrompida. Você voltou ao ponto de origem.');}return false;}
  finally{for(const e of esperas.splice(0))e.reject(Error('Viagem encerrada'));M.transicaoTemporal=false;S.viajando=false;tela.fecha();S.metricas=med.fim(M.renderer,M.filaTemporal);S.historicoMetricas=(S.historicoMetricas||[]).concat([{passado,...S.metricas}]).slice(-10);medicao=null;aborta=null;if(S.pronta&&!desligado)apos={med:criaMedicaoTemporal(),seg:0};}
 }
 function cancela(){geracao++;pre=null;aborta?.(Error('Viagem cancelada'));for(const e of esperas.splice(0))e.reject(Error('Viagem cancelada'));}
 function desliga(){apos?.med.fim(M.renderer,M.filaTemporal);apos=null;desligado=true;cancela();tela.dispose();M.transicaoTemporal=false;}
 return {liga(){desligado=false;pre=null;},precarrega,executa,quadros,quadroRenderizado,aoQuadro,cancela,desliga};
}
