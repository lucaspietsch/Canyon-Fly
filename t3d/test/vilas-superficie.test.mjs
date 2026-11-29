import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,BoxGeometry,PlaneGeometry,Group,BufferGeometry,Float32BufferAttribute} from 'three';
import {indicePiso,criarApoio} from '../src/mundo/superficie.js';
import {criarPareo} from '../src/mundo/historico/pareo.js';
import {idaEVolta,giraPara} from '../src/mundo/historico/percursos.js';

test('Apoio usa triângulos visíveis, rejeita fundo de sólidos e respeita teto',()=>{
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute([0,0,0,0,2,10,10,0,0],3));const m=new Mesh(g);m.position.y=4;
 const piso=indicePiso(m);assert.ok(Math.abs(piso.altura(2,4)-4.8)<1e-6);assert.equal(piso.altura(2,4,4),null);assert.equal(piso.altura(20,0),null);
 const bloco=new Mesh(new BoxGeometry(10,4,10));bloco.position.y=5;const b=indicePiso(bloco);assert.equal(b.altura(0,0),7);assert.equal(b.altura(0,0,4),null);
});
test('Apoio acompanha pisos carregados, visibilidade e descarte',()=>{
 const grupo=new Group(),g=new PlaneGeometry(20,20);g.rotateX(-Math.PI/2);const m=new Mesh(g);m.position.set(200,8,200);m.userData.pisoCaminhavel=true;grupo.add(m);
 const M={cen:{grupo,chao:()=>0,extraChao:{superficies:[]}}},a=criarApoio(M);assert.equal(a.chao(200,200),8.015);m.visible=false;assert.equal(a.chao(200,200),0);m.visible=true;grupo.remove(m);assert.equal(a.chao(200,200),0);
});
test('Percurso de tropa é contínuo nas duas cabeceiras e na volta completa',()=>{
 const p=idaEVolta([[0,0],[0,120],[20,240]],6);let ant=p.ponto(0);
 for(let s=.2;s<p.comprimento+20;s+=.2){const q=p.ponto(s);assert.ok(Math.hypot(q.x-ant.x,q.z-ant.z)<.205);ant=q;}
 assert.deepEqual(p.ponto(0),p.ponto(p.comprimento));assert.ok(Math.abs(giraPara(Math.PI-.01,-Math.PI+.01,.1)-Math.PI)<.02);
});
test('Páreo calcula vencedor pelo tempo e completa retorno sem teletransporte',()=>{
 let k=0;const p=criarPareo(476,{sorteio:()=>k++%2}),S=p.S;let anterior=S.cavalos.map(c=>({...c})),ganhou=false,retornou=false;
 for(let n=0;n<24000;n++){p.tick(1/60);S.cavalos.forEach((c,i)=>{assert.ok(Math.hypot(c.s-anterior[i].s,c.o-anterior[i].o)<.4,`${c.trecho} salto`);});anterior=S.cavalos.map(c=>({...c}));for(const e of p.eventos.splice(0)){if(e.tipo==='chegada'){ganhou=true;assert.equal(e.vencedor,1);}}
 if(S.pareo>=2){retornou=true;break;}}
 assert.ok(ganhou&&retornou);assert.equal(S.fase,'largada');assert.ok(S.cavalos.every(c=>c.s===476&&c.v===0));
});
test('Apoio recalcula índice após ajuste de altura da malha',()=>{const grupo=new Group(),g=new PlaneGeometry(20,20);g.rotateX(-Math.PI/2);const m=new Mesh(g);m.position.set(300,0,300);m.userData.pisoCaminhavel=true;grupo.add(m);const M={cen:{grupo,chao:()=>0,extraChao:{superficies:[]}}},a=criarApoio(M);assert.equal(a.chao(300,300),.015);m.position.y=8;a.tick(.6);assert.equal(a.chao(300,300),8.015);});
