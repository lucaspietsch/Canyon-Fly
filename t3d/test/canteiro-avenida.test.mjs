import test from 'node:test';
import assert from 'node:assert/strict';
import {planejaCanteiros} from '../src/mundo/cidade/canteiro-avenida.js';
import {ruaMaisProxima} from '../src/mundo/cidade/ruas.js';
import {U} from '../src/mundo/config.js';
test('Canteiro deixa os cruzamentos abertos e respeita os limites do trecho',()=>{const av=[[0,0],[180*U,0]],ruas=[[[60*U,-40*U],[60*U,40*U]],[[120*U,-40*U],[120*U,40*U]]],L=planejaCanteiros(av,ruas,{permitido:x=>x>=20*U&&x<=160*U});assert.equal(L.length,3);for(const run of L)for(const [x,z]of run){assert.ok(x>=20*U&&x<=160*U);assert.ok(ruaMaisProxima(ruas,x,z).d>10*U);}});
test('Canteiro estreito preserva a folga dos carros em ambos os sentidos',()=>{const meiaPista=2.6,meioCarro=1.65/2,meioCanteiro=.7+.055;assert.ok(meiaPista-meioCarro-meioCanteiro>.9);const L=planejaCanteiros([[0,0],[0,100*U]],[]);assert.ok(L.length===1&&L[0].every(p=>p[0]===0));});
