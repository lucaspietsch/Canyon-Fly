import test from 'node:test';
import assert from 'node:assert/strict';
import {criarDEM} from '../src/mundo/terreno/dem.js';
test('Elevação regional atende Praia Grande sem alterar a grade de Cambará',()=>{const d=criarDEM({}),meta={lat0:1,lon0:0,dlat:1,dlon:1,nx:2,nz:2,escala:10};d.S.meta=meta;d.S.g=new Int16Array([10000,10000,10000,10000]);d.S.regioes=[{nome:'praia-grande',meta:{...meta,lat0:-29,lon0:-50},g:new Int16Array([300,400,500,600])}];assert.equal(d.alt(.5,.5),1000);assert.equal(d.alt(-29.5,-49.5),45);assert.equal(d.alt(-29,-50),30);assert.equal(d.alt(-30,-49),60);assert.equal(d.alt(-31,-49.5),1000);});
