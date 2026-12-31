const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{const out=process.env.CAPTURE_OUT||'/workspace/artifacts/lendas';fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.resolve();localStorage.setItem('canyonfly:perfil',JSON.stringify({nome:'Teste',fim:true,pulou:true,dia:1}));localStorage.setItem('canyonfly:santana:aberta','1');const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>raf(t=>{if(!window.pauseTest)fn(t)});});
 await p.goto((process.env.GAME_URL||'http://127.0.0.1:8065/')+'?modo=teclado&q=baixa');await p.click('#escolher-personagem',{timeout:180000,noWaitAfter:true});await p.waitForFunction(()=>window.ctl?.mundo?.lendas&&ctl.mundo.kml.S.carregado&&(ctl.mundo.dem.pronto||ctl.mundo.dem.S.erro),null,{timeout:180000});console.log('Mundo pronto');
 const data=await p.evaluate(()=>{const M=ctl.mundo,L=M.lendas;ctl.andar(true);window.pauseTest=true;M.missoes.abandona();M.congelado=true;const p=M.lugares.item('vila-santana').centro;M.ctx.teleporta(...p);M.zonas.tick(1,M.jogador());M.cidade.tick(1,M.jogador());M.lugares.tick(1,M.jogador());M.ciclo.ligar(true);M.ciclo.ajustaHora(21);L.tick(.1,M.jogador());return {epoca:M.lugares.epoca(),roda:L.local('roda'),capela:L.local('capela'),olaria:L.local('olaria'),cruzamentos:L.encruzilhadas().length,causos:L.causos.length,missoes:M.missoes.lista().filter(q=>q.serie==='lendas').length};});console.log(JSON.stringify(data));assert.equal(data.epoca,'1950');assert.ok(data.roda&&Number.isFinite(data.roda.x));assert.ok(data.capela&&Number.isFinite(data.capela.x));assert.equal(data.causos,19);assert.ok(data.missoes>=6);assert.equal(data.cruzamentos,7);
 for(const id of ['lobisomem','gritador','boitata','anhanga']){const result=await p.evaluate(id=>{const M=ctl.mundo,L=M.lendas,P=L.local('olaria');M.ctx.teleporta(P.x,P.z+10*2.94);M.zonas.tick(0,M.jogador());M.lugares.tick(1,M.jogador());M.ciclo.ajustaHora(0);M.ciclo.luaCheia();if(!L.chefes.inicia(id,P,{forca:true}))throw Error('Inicio '+id);L.tick(.1,M.jogador());const a=L.chefes.atual,hp=a.hp;L.chefes.acerta(25,'prata');const prata=hp-a.hp;for(const percent of [.69,.34,.14]){a.hp=a.vidaMax*percent;L.tick(.25,M.jogador());}const fase=a.fase;a.hp=a.vidaMax;L.tick(.3,M.jogador());M.status.tick(.2);const P1=a.pos();M.renderer.setPixelRatio(1);M.renderer.setSize(1280,720,false);M.cam.aspect=1280/720;M.cam.fov=48;M.cam.updateProjectionMatrix();M.cam.position.set(P1.x+18,P1.y+9,P1.z+22);M.cam.lookAt(P1.x,P1.y+4,P1.z);M.renderer.render(M.cena,M.cam);return {hp,prata,fase,img:M.renderer.domElement.toDataURL()};},id);fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(result.img.split(',')[1],'base64'));delete result.img;console.log(id,result);assert.equal(result.prata,id==='boitata'?0:id==='lobisomem'?50:25);await p.evaluate(()=>ctl.mundo.lendas.chefes.termina('libertado'));}
 // Exercita os seis fluxos no diretor real; movimentos e golpes são determinísticos.
 await p.evaluate(()=>{const M=ctl.mundo,L=M.lendas;for(const g of ['lobisomem','gritador','boitata','anhanga'])M.missoes.flag('lendas:'+g,true);L.save.itens.prata=true;L.save.itens.tocha=true;});
 for(const rodada of ['lobo','gritador','boitata','anhanga','tupa','gauderio','gritador-alt','tupa-alt','gauderio-alt']){const alt=rodada.endsWith('-alt'),id=rodada.replace('-alt','');if(alt&&id==='gritador')await p.evaluate(()=>{delete ctl.mundo.lendas.save.escolhas.gritador;});
  await p.evaluate(id=>{const M=ctl.mundo,L=M.lendas;if(id==='tupa'||id==='gauderio'){M.personagens.desbloqueia(id,'Teste');M.personagens.escolhe(id);}else{M.personagens.escolhe('pit');}M.status.cura(1000);const c=L.local('roda');M.ctx.teleporta(c.x,c.z);M.ciclo.ajustaHora(21);if(!M.missoes.inicia('lenda-'+id,{forca:true}))throw Error('Missão bloqueada '+id);},id);
  let acabou=false;
  for(let frame=0;frame<240;frame++){
   
   const state=await p.evaluate(({id,alt})=>{
    const M=ctl.mundo,L=M.lendas,P=M.missoes.S.painel;
    if(P){P.dataset.testLendasPanel='';const botoes=[...P.querySelectorAll('button')];let b=botoes[0];const txt=P.textContent;if(id==='gritador'&&txt.includes('Ficar quieto até'))b=botoes[1];if(id==='gritador'&&txt.includes('Pedir o tesouro'))b=botoes[alt?0:1];if(id==='tupa'&&txt.includes('Selar um pacto'))b=botoes[alt?0:1];if(id==='gauderio'&&txt.includes('Terminar sozinho'))b=botoes[alt?0:1];b?.click();return 'dialogo';}
    if(!M.missoes.ativa)return !M.missoes.prog.falhas['lenda-'+id]&&M.missoes.prog.concl['lenda-'+id]?'concluida':'parou';
    if(L.grito.ate>L.tempo&&!L.chefes.atual){L.gritar();L.gritar();L.gritar();}
    const a=L.chefes.atual;
    if(a){if(a.dados.id==='boitata'){const f=L.fogos.find(f=>f.aceso&&(!f.final||a.hp<=30));if(f){M.ctx.teleporta(f.p.x,f.p.z);L.usar();}}else L.chefes.acerta(a.vidaMax*2,'luz');}
    else{const alvo=M.missoes.alvoPos();if(alvo)M.ctx.teleporta(alvo.x,alvo.z);for(const g of L.temporarios)if(g.name==='lenda-npc-Tropeiro perdido'){g.position.set(M.jogador().x, L.chao(M.jogador().x,M.jogador().z),M.jogador().z);}for(const a of M.poderes.alvos)if(a.id.startsWith('visagem-'))a.aoRaio();M.missoes.tecla({code:'KeyE',preventDefault(){}});}
    L.tick(.25,M.jogador());M.missoes.tick(.25);return M.missoes.S.dica||'andando';
   },{id,alt});
   if(state==='concluida'){acabou=true;break;}if(state==='parou')throw Error('Missão interrompida '+id);
   if(frame%30===0)console.log('fluxo',id,frame,state);
   await p.waitForTimeout(120);
  }
  assert.ok(acabou,'Missão não concluiu: '+id);console.log('Missão concluída',id);
 }
 const rewards=await p.evaluate(()=>{const L=ctl.mundo.lendas;return {itens:L.save.itens,escolhas:L.save.escolhas};});console.log('Recompensas antes da validação',JSON.stringify(rewards));assert.deepEqual(rewards.escolhas,{gritador:'tesouro',tupa:'expulsar',gauderio:'sozinho'});assert.ok(rewards.itens.crucifixo);assert.ok(rewards.itens.luaCheia&&rewards.itens.galho&&rewards.itens.chuva&&rewards.itens.muda&&rewards.itens.malacara);console.log('Recompensas',JSON.stringify(rewards));


 await p.evaluate(()=>{const M=ctl.mundo,L=M.lendas;M.missoes.flag('lendas:lobisomem',false);M.ciclo.ajustaHora(21);const c=L.local('roda');M.ctx.teleporta(c.x,c.z);});
 for(const npc of ['anselmo','honorio','lenhador','anselmo','vigia','joaquim']){
  await p.evaluate(n=>{void ctl.mundo.lendas.causo(n);},npc);
  for(let i=0;i<30;i++){const ativo=await p.evaluate(()=>{const M=ctl.mundo;if(M.missoes.S.painel)M.missoes.S.painel.querySelector('button').click();return M.lendas.dialogando;});if(!ativo)break;await p.waitForTimeout(30);}
 }
 assert.ok(await p.evaluate(()=>ctl.mundo.missoes.flag('lendas:lobisomem')));
 await p.evaluate(()=>{const M=ctl.mundo;M.personagens.escolhe('pit');M.missoes.inicia('lenda-lobo',{forca:true});});
 await p.waitForTimeout(250);await p.evaluate(()=>ctl.mundo.missoes.abandona());await p.waitForTimeout(500);
 const cleanup=await p.evaluate(()=>{const L=ctl.mundo.lendas;return {objetos:L.temporarios.size,efeitos:L.efeitos.length,chefe:!!L.chefes.atual};});assert.deepEqual(cleanup,{objetos:0,efeitos:0,chefe:false});
 await p.evaluate(()=>ctl.mundo.lendas.caderno());await p.locator('input[type=checkbox]').last().check();assert.equal(await p.evaluate(()=>localStorage.getItem('canyonfly:lendas:brilho-reduzido')),'1');
 await p.setViewportSize({width:390,height:844});await p.screenshot({path:path.join(out,'caderno-celular.png')});
 await p.evaluate(()=>ctl.mundo.lendas.caderno());
 const keys=await p.evaluate(()=>{const M=ctl.mundo,L=M.lendas;return {pit:L.tecla({code:'KeyG',preventDefault(){}}),save:JSON.parse(localStorage.getItem('canyonfly:lendas:v1')).escolhas,brilho:L.reduzido};});assert.equal(keys.pit,false);assert.equal(keys.brilho,true);
 console.log('Causos, cancelamento, brilho e teclado',JSON.stringify({cleanup,keys}));
 const clean=await p.evaluate(()=>{const M=ctl.mundo,L=M.lendas;return {alvos:M.poderes.alvos.filter(a=>a.id.startsWith('lenda-')).length,suspensa:L.suspensa,lua:M.ciclo.estado.moonFrac};});assert.equal(clean.alvos,0);assert.equal(clean.suspensa,false);assert.ok(clean.lua>.99);assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'verificacao.json'),JSON.stringify({data,rewards,cleanup,keys,clean,errors},null,2));console.log('OK',out);
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
