import test from 'node:test';import assert from 'node:assert/strict';import {Vector3,Group} from 'three';import {criarRastrosPit} from '../src/mundo/poderes/pit-rastros.js';
test('Pit: explosões crescem com velocidade sem aumentar o pool, inclusive com FPS baixo',()=>{const g=new Group(),fx=criarRastrosPit(g),A={av:new Group()},p=Array.from({length:4},()=>({g:new Group()}));const count=g.children.length;fx.tick(.1,A,p,1300,true,true,0);const inicial=fx.explosoes.find(e=>e.g.visible).forca;for(let i=0;i<20;i++){A.av.position.z+=330;p.forEach(o=>o.g.position.z+=330);fx.tick(.1,A,p,4000,true,true,0);}assert.ok(fx.explosoes.some(e=>e.g.visible&&e.forca>inicial));assert.ok(fx.linhas.geometry.drawRange.count>0);assert.equal(g.children.length,count);assert.equal(fx.explosoes.length,4);assert.equal(fx.ondas.length,12);fx.tick(2,A,p,0,false,false);assert.ok(fx.explosoes.every(e=>!e.g.visible));assert.equal(fx.linhas.geometry.drawRange.count,0);fx.dispose();assert.equal(g.children.length,0);});

test('A barreira dispara ondas escalonadas e condensação; desacelerar oculta o cone',()=>{const g=new Group(),fx=criarRastrosPit(g),A={av:new Group()},p=Array.from({length:4},()=>({g:new Group()}));fx.tick(.016,A,p,1199,false,true,0);assert.equal(fx.capa.visible,false);fx.tick(.016,A,p,1201,false,true,0);assert.ok(fx.capa.visible&&fx.vapor.material.opacity>.5);assert.equal(fx.ondas.filter(o=>o.t<1.3).length,2);assert.ok(fx.ondas.some(o=>o.t<0));fx.tick(.12,A,p,1250,false,true,0);assert.equal(fx.ondas.filter(o=>o.g.visible).length,2);fx.tick(.1,A,p,1000,false,true,0);assert.equal(fx.capa.visible,false);fx.dispose();assert.equal(g.children.length,0);});

test('Ondas e cone Mach acompanham a subida vertical',()=>{
 const g=new Group(),fx=criarRastrosPit(g),A={av:new Group()},p=Array.from({length:4},()=>({g:new Group()}));
 const direcao=new Vector3(0,1,0),eixo=new Vector3(0,0,1);
 fx.tick(.016,A,p,3800,true,true,0,direcao);
 assert.ok(eixo.clone().applyQuaternion(fx.capa.quaternion).dot(direcao)>.999);
 for(const onda of fx.ondas.filter(o=>o.t<1.3))assert.ok(eixo.clone().applyQuaternion(onda.g.quaternion).dot(direcao)>.999);
 fx.dispose();
});
