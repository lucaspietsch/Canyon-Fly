import { Group, Mesh, BoxGeometry, SphereGeometry, CircleGeometry, CylinderGeometry, ConeGeometry, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { criarQuadrupede, SPEC } from '../fauna/modelos.js';
import { U } from '../config.js';
import { descarta } from '../poderes/combate.js';
import { linhaLivre } from './regras.js';

// Cenas registradas no diretor existente: mesmos cancelamento, marcador, UI e save.
export function registrarCenasLendas(M,L){
 const {local,livre,distancia,chao}=L;
 const J=()=>M.jogador();
 const offset=(p,x,z)=>livre({x:p.x+x*U,z:p.z+z*U});
 function recursos(X){
   const objs=[],efeitos=[],hots=[],limpezas=[];
   const add=o=>{objs.push(o);L.temporarios.add(o);return o;};
   const efeito=f=>{L.efeitos.push(f);efeitos.push(f);return f;};
   const hot=async(id,p,t)=>{hots.push(id);let pronto=false;M.missoes.hotspot(id,p,t).then(()=>{pronto=true;});await X.esperaCond(()=>pronto);X.guarda();return true;};
   const ir=async(p,t,r=4)=>{X.guarda();X.alvo({...p,rotulo:t});X.dica(t);await X.esperaCond(()=>X.pertoDe(p,r));X.guarda();};
   const falar=async(nome,texto)=>{X.guarda();for(const frase of texto.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[texto])await X.confirma(nome,'Continuar [E]',{corpo:frase,fundo:false});};
   const visita=async(p,t)=>{await ir(p,t);await hot('lendas-visita',p,t);X.guarda();};
   const cinema=async(seg,quadro)=>{
     const am=M.H.andarMod,antes=am.emCinema();am.cinema(true);let t=0;
     const fn=efeito(dt=>{t+=dt;quadro(t/seg);});
     try{await X.espera(seg);}finally{const i=L.efeitos.indexOf(fn);if(i>=0)L.efeitos.splice(i,1);am.cinema(antes);}
   };
   function limpa(){
     limpezas.forEach(fn=>fn());
     efeitos.forEach(f=>{const i=L.efeitos.indexOf(f);if(i>=0)L.efeitos.splice(i,1);});
     hots.forEach(id=>M.missoes.removeHotspot(id));objs.forEach(o=>{L.temporarios.delete(o);descarta(o);});
     if(L.chefes.atual)L.chefes.termina('fugiu');
     L.usar=null;L.usarPerto=null;L.banhado=null;L.fogos=[];L.apaga=null;L.agarrado=0;L.ambiente='normal';if(X.vivo())X.alvo(null);
   }
   return {add,efeito,hot,ir,falar,visita,cinema,limpa,aoLimpar:fn=>limpezas.push(fn)};
 }
 function animal(p,pequeno=false){const r=criarQuadrupede(SPEC.veado);r.root.position.set(p.x,chao(p.x,p.z),p.z);if(pequeno)r.root.scale.multiplyScalar(.5);L.g.add(r.root);return r.root;}
 function araucaria(p,marcada=false){
   const g=new Group(),casca=new MeshStandardMaterial({color:0x695a45}),verde=new MeshStandardMaterial({color:0x354e3c});g.position.set(p.x,chao(p.x,p.z),p.z);L.g.add(g);
   const tr=new Mesh(new CylinderGeometry(.8*U,1.3*U,18*U,9),casca);tr.position.y=9*U;g.add(tr);
   for(let i=0;i<8;i++){const a=i*Math.PI/4,c=new Mesh(new ConeGeometry(4*U,1.7*U,7),verde);c.position.set(Math.sin(a)*4*U,17*U,Math.cos(a)*4*U);g.add(c);}
   if(marcada)for(let i=0;i<3;i++){const m=new Mesh(new CylinderGeometry(1.15*U,1.15*U,.13*U,9,1,true),new MeshBasicMaterial({color:0xe6e3d2}));m.position.y=(1.5+i*.6)*U;g.add(m);}
   return g;
 }
 L.criarAnimal=animal;
 // O centro da capela fica dentro da parede: o objetivo é o ponto livre mais próximo, do lado de fora.
 const bases=()=>{const roda=local('roda'),capela=local('capela'),olaria=local('olaria');return roda&&capela&&olaria?{roda,capela:livre(capela),olaria}:null;};
 function registra(id,fn){M.missoes.registraCena('lendas.'+id,async X=>{
   const R=recursos(X);L.historia=id;
   try{
     if(M.lugares.epoca()!=='1950'){await X.confirma('Lendas da serra','Entendi',{corpo:'Entre na Vila Santana de 1950 antes de começar esta missão.'});M.missoes.abandona();X.guarda();}
     await X.esperaCond(()=>!!bases(),20);const B=bases();
     if(!B){M.ctx?.mostraAviso('Aguarde o carregamento da Vila Santana e da Olaria.');M.missoes.abandona();X.guarda();}
     await fn(X,R,B);
   }finally{R.limpa();L.historia=null;}
 });}
 async function noite(X,R){
   if(M.ciclo.diaSemana()!==5||M.ciclo.estado.moonFrac<.95||M.ciclo.hora()>=1){
     const p=local('roda');await R.visita(p,'Esperar a lua cheia junto ao fogo');
     await X.confirma('Noite de lua cheia','Esperar até a meia-noite');L.esperaNoite();
   }
 }
 const noiteCheia=()=>M.ciclo.diaSemana()===5&&M.ciclo.estado.moonFrac>=.95&&M.ciclo.hora()<1;
 // A meia-noite dura 30 s reais e o caminho a pé, cerca de dois minutos: a noite espera o jogador até a luta começar.
 // Se ele mexer no relógio no trajeto, volta a esperar a meia-noite de lua cheia. Só em 1950: fora dele o relógio
 // corre normalmente e a espera recomeça na volta.
 const em1950=()=>M.lugares.epoca()==='1950';
 function seguraNoite(X,R){
   const fn=R.efeito(()=>{
     if(!X.vivo())return; // a missão acabou e a limpeza vem em até 100 ms
     if(!em1950()){X.seguraHora(false);return;}
     if(M.ciclo.emSalto())return;
     X.seguraHora(true);if(!noiteCheia())L.esperaNoite();
   });
   return ()=>{const i=L.efeitos.indexOf(fn);if(i>=0)L.efeitos.splice(i,1);X.seguraHora(false);};
 }
 async function batalha(X,id,p,op={}){
   X.guarda();if(!L.chefes.inicia(id,p,{...op,forca:op.forca??true}))throw Error('Não foi possível iniciar o encontro: '+id);
   X.dica(id==='boitata'?'Apague os focos com '+(M.ctx?.toque?'[E]':'[E ou Enter]')+'. O banhado é seguro.':'Desvie dos ataques anunciados e use seus poderes. Tocha: E de perto.');
   await X.esperaCond(()=>!L.chefes.atual);X.guarda();const fim=L.chefes.S.ultimo;
   if(fim?.resultado==='derrota'||fim?.resultado==='fugiu'){
     if(fim.resultado==='derrota'){
       const p=local('roda');M.ciclo.ajustaHora(6);M.status?.cura(500);if(p)M.ctx.teleporta(p.x,p.z);
       if(id==='gritador'){L.save.moeda=Math.floor(L.save.moeda*.8);L.salva();}
       await X.confirma('O dia clareou','Continuar',{corpo:id==='boitata'?'Os tropeiros te encontraram na fumaça e trouxeram até o fogo.':'Você acorda ao amanhecer. Um vulto ainda ronda os campos.'});
     }
     M.missoes.falha(fim.resultado==='fugiu'?'A criatura escapou. Tente na próxima noite.':'Socorrido ao amanhecer. Tente novamente.');X.guarda();
   }
 }
 registra('lobo',async(X,R,B)=>{
   await R.visita(B.roda,'Falar com Seu Honório');
   await R.falar('Seu Honório','O freguês das sextas mora perto da Olaria. Leve uma tocha da Capela Santa Ana. Eu te empresto esta medalha de prata.');
   L.save.itens.prata=true;L.salva();await R.visita(B.capela,'Receber a tocha da capela');L.save.itens.tocha=true;L.salva();
   const rastros=R.add(L.trilha(B.capela,B.olaria));R.efeito(()=>{rastros.visible=M.ciclo.hora()<6||M.ciclo.hora()>=18;});
   await noite(X,R);const soltaNoite=seguraNoite(X,R);
   await R.ir(B.olaria,'Seguir as pegadas até a Floresta Sombria',16);
   await X.esperaCond(()=>em1950()&&!M.ciclo.emSalto()&&noiteCheia(),10);soltaNoite();
   await batalha(X,'lobisomem',B.olaria,{forca:false});
   const velho=L.pessoa('Tio Bento Ramires',offset(B.olaria,3,2));R.add(velho.g);
   await R.falar('Tio Bento Ramires','Há anos não escutava uma voz de gente. Obrigado, vivente. A maldição me largou.');
   L.registrar('lobisomem','O lobo voltou','Seu Anselmo','O selvagem era Tio Bento Ramires, um tropeiro perdido há anos. A medalha de prata fica com você.');
 });

 registra('gauderio',async(X,R,B)=>{
   if(M.personagens.ativo!=='gauderio'){M.missoes.abandona();X.guarda();}
   const pontos=L.encruzilhadas();
   if(pontos.length<7){await X.confirma('Encruzilhadas','Voltar',{corpo:'O mapa carregado ainda não oferece sete cruzamentos de ruas. A missão aguarda esses pontos reais.'});M.missoes.abandona();X.guarda();}
   await noite(X,R);await R.visita(B.roda,'Ficar sozinho junto ao galpão');
   await R.falar('Gaudério','A lua chama. Preciso vencer sete encruzilhadas antes do sol.');
   await R.cinema(2,k=>{const ator=M.personagens.rig('gauderio')?.p;if(ator?.tronco)ator.tronco.rotation.x=Math.min(1,k)*.55;const j=J(),lua=M.ciclo.estado.moonDir;M.cam.position.set(j.x+3*U,j.y+2*U,j.z+4*U);M.cam.lookAt(j.x+lua.x*1000,j.y+lua.y*1000,j.z+lua.z*1000);});
   const ator=M.personagens.rig('gauderio')?.p;if(ator?.tronco)ator.tronco.rotation.x=0;
   M.poderes.gauderio.vira(true);
   const antes=M.ciclo.relogio.mult;M.ciclo.relogio.mult=6*30/480;
   const fim=L.tempo+480;let susto=0,alarde=0;
   const bloqueios=Array.from({length:6},()=>{
     const m=R.add(new Mesh(new ConeGeometry(.5*U,2*U,6),new MeshBasicMaterial({color:0xffb85c})));L.g.add(m);m.visible=false;
     const c={x0:0,x1:0,z0:0,z1:0,ativo:()=>L.tempo<alarde};M.cen.colisores.push(c);
     R.aoLimpar(()=>{const i=M.cen.colisores.indexOf(c);if(i>=0)M.cen.colisores.splice(i,1);});return {m,c};
   });
   const marcas=pontos.map(p=>R.add(L.marcador(p)));
   const e=R.efeito((dt,j)=>{
     const visto=L.npcsVisiveis().some(n=>{const p=n.g.position,d=distancia(p,j),rumo=Math.atan2(j.x-p.x,j.z-p.z);return d<16&&Math.cos(rumo-n.g.rotation.y)>.45&&linhaLivre(p,j,M.cen.colisores);});
     susto=Math.max(0,Math.min(1,susto+dt*(visto?.18:-.15)));
     X.dica('Antes do sol: '+Math.ceil(Math.max(0,fim-L.tempo))+' s · Susto '+Math.round(susto*100)+'%');
     if(susto>=1&&L.tempo>alarde){alarde=L.tempo+12;M.ctx.mostraAviso('Os moradores acenderam tochas! Contorne a rua.');
       const perto=pontos.slice().sort((a,b)=>distancia(a,j)-distancia(b,j)).slice(0,2);
       bloqueios.forEach(({m,c},i)=>{const p=perto[Math.floor(i/3)],x=p.x+(i%3-1)*3*U,z=p.z+4*U;m.position.set(x,chao(x,z)+U,z);Object.assign(c,{x0:x-1.4*U,x1:x+1.4*U,z0:z-1.4*U,z1:z+1.4*U});});
     }
     bloqueios.forEach(b=>b.m.visible=L.tempo<alarde);
   });
   let escolheu=false;
   try{
     for(let i=0;i<7;i++){
       X.alvo({...pontos[i],rotulo:'Encruzilhada '+(i+1)+' / 7'});
       await X.esperaCond(()=>X.pertoDe(pontos[i],5)||L.tempo>=fim||M.personagens.ativo!=='gauderio');
       if(M.personagens.ativo!=='gauderio'||L.tempo>=fim){M.missoes.falha('O sol nasceu antes da sétima passagem.');X.guarda();}
       marcas[i].visible=false;
       if(i===4){
         await R.falar('Gaudério','Este cheiro... outro lobo. Ele já não lembra quem foi.');
         await batalha(X,'lobisomem',pontos[i],{vidaMult:1.5});
         escolheu=(await X.escolhe('O tempo da noite está acabando',['Terminar sozinho','Levar o selvagem comigo']))===1;
         if(escolheu){const b=L.pessoa('Bento Ramires',pontos[i]);R.add(b.g);R.efeito(dt=>{const j=J(),p=b.g.position,d=distancia(p,j);if(d>3&&d<65){p.x+=(j.x-p.x)/d*3*dt;p.z+=(j.z-p.z)/d*3*dt;p.y=chao(p.x,p.z);b.tick(L.tempo,true);}});}
       }
     }
     M.poderes.gauderio.vira(false);M.ciclo.ajustaHora(6);L.save.escolhas.gauderio=escolheu?'salvou':'sozinho';L.save.itens.luaCheia=true;L.salva();
     await R.falar(escolheu?'Tio Bento Ramires':'Gaudério',escolheu?'Meu sobrinho... tu não me deixaste para trás.':'Venci a noite. Ainda há outro lobo no campo.');
     L.registrar('lobisomem','Sete encruzilhadas','Gaudério','Lua Cheia aprendida. '+(escolheu?'Gaudério salvou seu tio Bento.':'Gaudério retomou sua forma humana.'));
   }finally{M.ciclo.relogio.mult=antes;}
 });

 registra('gritador',async(X,R,B)=>{
   await R.visita(B.roda,'Receber o lampião de Seu Anselmo');
   await R.falar('Seu Anselmo','O piá da comitiva respondeu ao grito e sumiu. Leve meu lampião, siga os cascos e as esporas. Na volta, não responde.');
   L.save.itens.lampiao=true;L.salva();M.ciclo.ajustaHora(22);L.ambiente='serracao';
   const perdido=offset(B.olaria,-12,8),rastro=R.add(L.trilha(B.roda,perdido));R.efeito(()=>{rastro.visible=!!L.save.itens.lampiao;});
   const npc=L.pessoa('Tropeiro perdido',perdido);R.add(npc.g);
   await R.visita(perdido,'Ajudar o tropeiro debaixo da araucária');await R.falar('Tropeiro perdido','Não responde, não responde...');
   R.efeito(dt=>{const j=J(),p=npc.g.position,d=distancia(p,j);if(d>3&&d<40){p.x+=(j.x-p.x)/d*3*dt;p.z+=(j.z-p.z)/d*3*dt;p.y=chao(p.x,p.z);npc.tick(L.tempo,true);}});
   await R.ir(B.roda,'Escoltar o tropeiro até a Roda de Causos',8);await X.esperaCond(()=>distancia(npc.g.position,B.roda)<12);
   const responde=await X.escolhe('Um grito ecoa na serração...',['Ficar quieto até o amanhecer','Responder e enfrentar o Gritador']);
   if(!responde){await X.confirma('Silêncio na serra','Esperar o dia clarear');M.ciclo.ajustaHora(6);L.save.escolhas.gritador='silencio';L.salva();return;}
   L.eco();X.dica('Responda três vezes: G (Shift+G com Pit e Gaudério) ou botão Gritar.');
   await X.esperaCond(()=>L.grito.encontro||L.grito.ate===0,12);
   if(!L.grito.encontro){await R.falar('Seu Anselmo','Tu fez bem de ficar quieto.');M.ciclo.ajustaHora(6);return;}
   await X.esperaCond(()=>!L.chefes.atual);X.guarda();
   if(L.chefes.S.ultimo?.resultado!=='libertado'){M.ciclo.ajustaHora(6);M.status?.cura(500);M.ctx.teleporta(B.roda.x,B.roda.z);L.save.moeda=Math.floor(L.save.moeda*.8);L.salva();M.missoes.falha('Você acordou ao amanhecer; o Gritador ainda ronda.');X.guarda();}
   const escolha=await X.escolhe('O duelo terminou. O que pedir?',['Pedir o tesouro','Levar à cruz da mãe']);
   if(escolha===0){const pedra=offset(B.olaria,8,-7);R.add(L.marcador(pedra,0xd5bf63));const bau=new Group();bau.position.set(pedra.x,chao(pedra.x,pedra.z),pedra.z);L.g.add(bau);R.add(bau);const madeira=new MeshBasicMaterial({color:0x775437});const caixa=new Mesh(new BoxGeometry(1.3*U,.7*U,.8*U),madeira);caixa.position.y=.35*U;bau.add(caixa);for(const dx of [-.45,.45]){const f=new Mesh(new BoxGeometry(.08*U,.74*U,.85*U),new MeshBasicMaterial({color:0xc3a75a}));f.position.set(dx*U,.37*U,0);bau.add(f);}const rocha=R.add(L.esfera(offset(pedra,2,0),0x81817a,.7));for(const [w,h]of [[.55,.08],[.08,.7]]){const cruz=new Mesh(new BoxGeometry(w*U,h*U,.05*U),new MeshBasicMaterial({color:0xe3ded2}));cruz.position.set(rocha.position.x,rocha.position.y+.25*U,rocha.position.z+.7*U);L.g.add(cruz);R.add(cruz);}await R.visita(pedra,'Abrir o baú sob a pedra marcada');L.save.moeda+=300;L.save.itens.crucifixo=true;L.save.escolhas.gritador='tesouro';}
   else{await R.visita(B.capela,'Levar a alma até a cruz da mãe');M.ciclo.ajustaHora(6);await R.falar('O Gritador','Mãe... me perdoa.');L.save.escolhas.gritador='mae';L.save.itens.malacara=true;}
   L.salva();L.registrar('gritador','A viração','Seu Anselmo',escolha?'A alma encontrou perdão na cruz da mãe. O Malacara poderá voltar nas noites de névoa.':'O tesouro foi encontrado. O Gritador ainda guarda os campos em outras noites.');
 });

 registra('boitata',async(X,R,B)=>{
   const antes=L.save.respeito;M.ciclo.ajustaHora(22);L.ambiente='queimada';
   await R.falar('Seu Anselmo','Tem gente de fora botando fogo no campo para abrir pasto. Siga as luzes do banhado.');
   const campo=offset(B.olaria,14,12),camp=offset(B.olaria,-18,-8),luzes=[];
   for(let i=1;i<=8;i++){const p={x:B.roda.x+(camp.x-B.roda.x)*i/8,z:B.roda.z+(camp.z-B.roda.z)*i/8},l=R.add(L.esfera(p,0x7cded0,.16));luzes.push(l);}
   R.efeito((dt,j)=>luzes.forEach(o=>{o.visible=distancia(o.position,j)>2;o.position.y=chao(o.position.x,o.position.z)+(1+Math.sin(L.tempo))*.5*U;}));
   const incendiarios=[];
   for(let i=0;i<3;i++){const p=offset(camp,(i-1)*4,0),n=L.pessoa('Incendiário '+(i+1),p);R.add(n.g);incendiarios.push(n);const lata=new Mesh(new CylinderGeometry(.4*U,.4*U,1*U,8),new MeshStandardMaterial({color:0x676f65}));lata.position.set(p.x,chao(p.x,p.z)+.5*U,p.z+U);L.g.add(lata);R.add(lata);}
   await R.ir(camp,'Resolver o acampamento dos incendiários',12);
   const escolha=await X.escolhe('Três homens, tochas e querosene',['Assustar e expulsar','Esvaziar os latões sem ser visto']);
   if(escolha===0){if(M.personagens.ativo==='gauderio'&&M.poderes.gauderio.forma()==='lobo')M.poderes.gauderio.uivo(J());await R.falar('Incendiários','Larga tudo, vamos embora!');incendiarios.forEach(n=>n.g.visible=false);}
   else{
     let esvaziados=0;
     const patrulha=R.efeito(dt=>{incendiarios.forEach((n,i)=>{n.g.rotation.y=L.tempo*.35+i*2.1;n.tick(L.tempo);});});
     while(esvaziados<3){
       const n=incendiarios[esvaziados],p={x:n.g.position.x,z:n.g.position.z+U};await R.visita(p,'Esvaziar latão '+(esvaziados+1)+' sem ser visto');
       const visto=incendiarios.some(n=>{const p=n.g.position,j=J(),d=distancia(p,j);return d<12&&Math.cos(Math.atan2(j.x-p.x,j.z-p.z)-n.g.rotation.y)>.5&&linhaLivre(p,j,M.cen.colisores);});
       if(visto){M.ctx.teleporta(camp.x,camp.z-15*U);await R.falar('Incendiário','Quem anda aí? Vá pela sombra e tente de novo.');}
       else esvaziados++;
     }
     await R.falar('Incendiário','Cadê o querosene? Não dá mais. Vamos embora.');incendiarios.forEach(n=>n.g.visible=false);L.respeito(10);
   }
   L.save.itens.abafador=true;L.salva();L.banhado=campo;
   const agua=new Mesh(new CircleGeometry(7*U,24),new MeshBasicMaterial({color:0x567e86,transparent:true,opacity:.7,side:2}));agua.rotation.x=-Math.PI/2;agua.position.set(campo.x,chao(campo.x,campo.z)+.06*U,campo.z);L.g.add(agua);R.add(agua);
   // Reflexo simplificado: desenho emissivo no plano, sem câmera extra.
   const reflexo=R.add(L.trilha(offset(campo,-4,-2),offset(campo,4,2),0xe5a355));reflexo.name='reflexo-seguro-boitata';
   const arvore=offset(campo,0,10);R.add(araucaria(arvore));
   const fogos=[];
   for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=i<7?15:3,p=offset(i<7?campo:arvore,Math.sin(a)*r,Math.cos(a)*r);const fogo=new Mesh(new ConeGeometry(1.3*U,3*U,7),new MeshBasicMaterial({color:i<7?0xff8d32:0xffbd55,transparent:true,opacity:.65}));fogo.position.set(p.x,chao(p.x,p.z)+1.5*U,p.z);L.g.add(fogo);R.add(fogo);fogos.push({p,g:fogo,aceso:true,final:i>=7});}
   L.fogos=fogos;L.apaga=f=>{if(!f.aceso||L.chefes.atual?.dados.id!=='boitata')return;if(f.final&&L.chefes.atual?.hp>30)return;f.aceso=false;f.g.visible=false;L.natureza('apaga');L.chefes.acalma(10);};
   L.usarPerto=()=>fogos.some(f=>f.aceso&&distancia(J(),f.p)<4);
   L.usar=()=>{const f=fogos.find(f=>f.aceso&&distancia(J(),f.p)<4);if(f)L.apaga(f);};
   R.efeito((dt,j)=>{fogos.forEach((f,i)=>{if(f.aceso)f.g.scale.y=1+Math.sin(L.tempo*2+i)*.1;});if(!L.seguro(j,'boitata')&&fogos.some(f=>f.aceso&&distancia(j,f.p)<2))M.status?.dano(35*dt);});
   await R.ir(campo,'Apagar os focos de incêndio',22);await batalha(X,'boitata',campo);
   L.save.itens.muda=true;L.save.itens.olhosMata=true;L.save.respeito=100;L.salva();
   for(let i=0;i<30;i++){const a=i*2.4,p=offset(campo,Math.sin(a)*(3+i*.4),Math.cos(a)*(3+i*.4));R.add(L.esfera(p,0x90eee1,.1));}
   await R.falar('Seu Anselmo','Os tropeiros chegaram para abafar o resto. Leve esta muda e cuide do pinheiral.');
   if(antes<30)await R.falar('Seu Anselmo','Ele te poupou desta vez. Cuida do mato, que ele está de olho.');
   L.registrar('boitata','Fogo na serra','Seu Anselmo','O guardião se acalmou. Plante sua muda pelo Caderno de Lendas. Olhos da Mata revela sinais à noite.');
 });

 async function visagens(X,R,inicio,fim){
   for(let i=1;i<=3;i++){
     const p={x:inicio.x+(fim.x-inicio.x)*i/4,z:inicio.z+(fim.z-inicio.z)*i/4};
     const correto=R.add(L.trilha(offset(p,-6,0),offset(p,6,1))),falso=R.add(L.trilha(offset(p,-6,0),offset(p,0,6),0xa5cbb6));
     R.efeito(()=>{falso.visible=L.revelando<=0;correto.visible=true;});
     await R.ir(p,'Pegadas reais afundam na terra. As falsas brilham.',7);
     const q=await X.escolhe('A trilha se divide',['Seguir pegadas fundas e escuras','Seguir marcas brilhantes']);
     if(q===1){M.ctx.teleporta(inicio.x,inicio.z);await R.falar('A mata','A mesma araucária torta... você voltou ao início.');i--;}
   }
 }
 registra('anhanga',async(X,R,B)=>{
   await R.falar('Seu Anselmo','Uma criança seguiu o cervo branco para o capão. Os pequenos não conhecem o medo dos grandes.');
   M.ciclo.ajustaHora(22);L.ambiente='visagem';
   await visagens(X,R,B.roda,B.olaria);let libertos=0;
   for(let i=0;i<3;i++){
     const p=offset(B.olaria,(i-1)*8,9),b=R.add(animal(p));R.add(L.marcador(p));
     await R.ir(p,'Animal preso numa armadilha',8);
     if((await X.escolhe('Armadilha de caçador',['Soltar o animal','Seguir adiante']))===0){libertos++;b.visible=false;L.natureza('solta');}
   }
   R.add(araucaria(B.olaria,true));for(let i=0;i<3;i++)R.add(animal(offset(B.olaria,-3+i*3,4),true));
   const p=offset(B.olaria,0,5),crianca=L.pessoa('Criança da vila',p,{crianca:true});R.add(crianca.g);
   await R.ir(p,'Encontrar a criança sob a araucária marcada');await R.falar('Criança','O veado branco me trouxe. Aqui os filhotes não têm medo.');
   await batalha(X,'anhanga',B.olaria,{vidaInicial:1-libertos*.05});
   await R.falar('Anhangá','Eu não levei a criança. Ela me seguiu porque não tinha medo. São os grandes que eu quero longe: os que queimam, os que prendem meus filhotes.');
   await R.visita(B.roda,'Devolver a criança à vila');L.save.itens.galho=true;L.salva();
   L.registrar('anhanga','A sombra branca','Criança da vila','Anhangá foi vencido e voltou ao capão. O galho branco revela visagens por 10 segundos.');
 });
 registra('tupa',async(X,R,B)=>{
   if(M.personagens.ativo!=='tupa'){M.missoes.abandona();X.guarda();}
   M.ciclo.ajustaHora(22);L.tempestade=30;L.ambiente='visagem';
   await R.falar('Tupã',M.missoes.prog.concl['lenda-anhanga']?'A criança voltou. Agora a sombra prende a vila.':'A névoa desce do capão. Os moradores andam em círculo.');
   const nomes=['Seu Honório','Seu Anselmo','Dona Lurdes','Lauro, o ferreiro','Seu Teodoro'];
   for(let i=0;i<5;i++){
     const p=offset(B.roda,Math.sin(i*1.3)*18,Math.cos(i*1.3)*18),n=L.pessoa(nomes[i],p);R.add(n.g);const sinal=R.add(L.marcador(p,0xc5e6e9));
     const alvo={id:'visagem-'+i,tipo:'guardiao',nome:'Visagem de '+nomes[i],g:sinal,raioM:2,alturaM:1,pos:()=>sinal.position,aoRaio(){alvo.livre=true;sinal.visible=false;L.revela(2);},aoFlecha(){},aoLabia(){return false;}};
     M.poderes.registra(alvo);
     try{await R.ir(p,'Libertar '+nomes[i]+' com um raio',12);await X.esperaCond(()=>alvo.livre);await R.falar(nomes[i],'A trilha não acabava nunca. Agora consigo ver o caminho.');}finally{M.poderes.remove(alvo);}
   }
   await R.ir(B.olaria,'Encontrar Anhangá no capão',15);
   await R.falar('Anhangá','Tu deixaste eles crescerem demais, Tupã. Agora queimam o campo e prendem meus filhotes. Se tu não cuidas da terra, eu cuido do meu jeito.');
   await R.falar('Tupã','Castigar quem não tem culpa não é cuidar. A chuva cai pra todos, Anhangá.');
   await batalha(X,'anhanga',B.olaria,{vidaMult:1.5});
   const pacto=(await X.escolhe('A sombra se ajoelha',['Expulsar Anhangá','Selar um pacto']))===1;
   L.save.escolhas.tupa=pacto?'pacto':'expulsar';
   if(pacto){L.save.itens.chuva=true;L.save.respeito=100;await R.falar('Anhangá','Guardo os filhotes. Os inocentes terão passagem.');}
   else{L.save.respeito=50;await R.falar('Anhangá','Volto quando a mata chamar.');}
   L.salva();L.registrar('anhanga','Trovão sobre o capão','Tupã',pacto?'Céu e mata selaram um pacto. Chuva de Tupã liberada no caderno.':'Anhangá foi banido para o cânion e jurou voltar. Os animais ficaram ariscos.');
 });
}
