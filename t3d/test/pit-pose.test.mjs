import test from 'node:test';
import assert from 'node:assert/strict';
import {inclinacaoVooPit} from '../src/mundo/poderes/pit-pose.js';
test('Pit paira vertical até 40 km/h, inclusive com turbo preparado',()=>{for(const v of [0,1,30,39.99,40])for(const turbo of [false,true])assert.equal(inclinacaoVooPit(v,{turbo}),0);});
test('Transição após 40 km/h é contínua, sem salto para a pose horizontal',()=>{const perto=inclinacaoVooPit(40.001);assert.ok(perto>0&&perto<.001);assert.ok(inclinacaoVooPit(50)<inclinacaoVooPit(60));assert.equal(inclinacaoVooPit(80),inclinacaoVooPit(4000));});
test('Voo acelerado normal e Mach usam base horizontal; mergulho não força rotação exagerada',()=>{assert.equal(inclinacaoVooPit(300),Math.PI/2);assert.equal(inclinacaoVooPit(300,{turbo:true}),Math.PI/2);assert.equal(inclinacaoVooPit(300,{descendo:true}),Math.PI/2);});

test('Subida, descida e embalo sem comando para frente mantêm Pit em pé',()=>{for(const kmh of [0,80,300,4000])for(const descendo of [false,true])assert.equal(inclinacaoVooPit(kmh,{avancando:false,descendo,turbo:true}),0);});
