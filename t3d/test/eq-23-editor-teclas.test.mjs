import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
/* O teclado do editor de verdade, recortado da fonte (criarEditor precisa de WebGL e do cenário inteiro), com as escutas que o próprio editor liga e desliga. */
const fonte=await readFile(new URL('../src/editor.js',import.meta.url),'utf8');
const teclado=fonte.slice(fonte.indexOf('  function aoTecla(e){'),fonte.indexOf('  const salvoCtl = {};')),abre=fonte.match(/window\.addEventListener\("keydown", aoTecla, true\);/)?.[0]||'',fecha=fonte.match(/window\.removeEventListener\("keydown", aoTecla, true\);/)?.[0]||'';
function jogo(){
 const ouve=[],log=[],window={addEventListener:(t,f)=>{if(!ouve.some(o=>o.t===t&&o.f===f))ouve.push({t,f});},removeEventListener:(t,f)=>{const i=ouve.findIndex(o=>o.t===t&&o.f===f);if(i>=0)ouve.splice(i,1);}};
 const E=new Function('window','log',`let ativo=false,modal=null;const ui={contains:n=>!!n.doEditor};const faz=n=>(...a)=>log.push(n+a.join());const mover=faz('mover '),girar=faz('girar '),tamanho=faz('tamanho '),apaga=faz('apaga'),desfaz=faz('desfaz');
  const API={editar(on){ativo=on;if(on){${abre}}else{${fecha}}log.push(on?'abre':'fecha');}};${teclado}return{editar:API.editar,modal:v=>{modal=v;}};`)(window,log);
 return{E,log,window,tecla(type,key,tagName='BODY',doEditor=false){const e={type,key,code:key,target:{tagName,doEditor},parou:false,evitou:false,preventDefault(){e.evitou=true;},stopImmediatePropagation(){e.parou=true;}};for(const o of[...ouve]){if(o.t===type)o.f(e);if(e.parou)break;}return e;}};
}
// a fala de missão nasce depois do editor e antes de ele ser aberto: é a ordem da pausa
const comFala=()=>{const X=jogo();X.window.addEventListener('keydown',e=>X.log.push('fala '+e.key));X.window.addEventListener('keyup',e=>X.log.push('soltou '+e.key));return X;};
test('Com o editor aberto, a tecla não chega à fala escondida; ao fechar, volta a chegar',()=>{
 const X=comFala();X.E.editar(true);X.log.length=0;
 for(const k of['e','Enter',' ','ArrowLeft'])X.tecla('keydown',k);assert.deepEqual(X.log,['girar -15','mover -1,0']);
 X.log.length=0;X.tecla('keydown','Escape');assert.deepEqual(X.log,['fecha'],'Esc só fecha o editor');
 X.log.length=0;X.tecla('keydown','Enter');assert.deepEqual(X.log,['fala Enter']);
});
test('Editor fechado não interfere no teclado',()=>{const X=comFala(),e=X.tecla('keydown','e');assert.deepEqual(X.log,['fala e']);assert.equal(e.evitou,false);});
test('Digitar no texto do editor não anda peças nem chega ao jogo; a soltura da tecla passa',()=>{
 const X=comFala();X.E.editar(true);X.log.length=0;X.E.modal({});const e=X.tecla('keydown','e','TEXTAREA');assert.equal(e.evitou,false,'o texto recebe a letra');assert.deepEqual(X.log,[]);
 X.tecla('keyup','e');assert.deepEqual(X.log,['soltou e']);
});
test('Enter e Espaço não clicam no botão que ficou focado atrás do editor (o Voltar ao jogo da pausa); os do editor seguem',()=>{
 const X=comFala();X.E.editar(true);for(const k of['Enter',' ']){assert.equal(X.tecla('keydown',k,'BUTTON').evitou,true);assert.equal(X.tecla('keydown',k,'BUTTON',true).evitou,false);}
 X.E.editar(false);assert.equal(X.tecla('keydown','Enter','BUTTON').evitou,false);
});
