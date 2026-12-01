import test from 'node:test';
import assert from 'node:assert/strict';
import {lotesParoquia,lotesSobrepostos,protegeEntornoParoquia} from '../src/mundo/cidade/paroquia.js';
import {loteNaRua} from '../src/mundo/cidade/ruas.js';
import {U} from '../src/mundo/config.js';
test('Paróquia preserva as três referências e acompanha apenas a translação da cidade',()=>{const a=lotesParoquia({}),b=lotesParoquia({T:[100,-200]});assert.equal(a.length,3);assert.ok(a.every(p=>p.fixo==='paroquia'));a.forEach((p,i)=>{assert.equal(b[i].yaw,p.yaw);assert.ok(Math.abs(b[i].x-p.x-100)<1e-8&&Math.abs(b[i].z-p.z+200)<1e-8);});});
test('Reserva da nave detecta ocupação nas extremidades compridas, inclusive girada',()=>{const a={x:0,z:0,w:10,d:40,yaw:.4},p={x:Math.sin(.4)*18,z:Math.cos(.4)*18,w:4,d:4,yaw:0};assert.ok(lotesSobrepostos(a,p));assert.equal(lotesSobrepostos(a,{...p,x:100}),false);});
test('Ajuste local deixa o pavimento fora da paróquia e mantém as vias distantes intactas',()=>{const f=lotesParoquia({})[1],c=Math.cos(f.yaw),s=Math.sin(f.yaw),p=(x,z)=>[f.x+x*c+z*s,f.z-x*s+z*c],L=[p(f.w/2+2*U,-50*U),p(f.w/2+2*U,50*U)],longe=[[1e6,1e6],[1e6+100,1e6]],ruas=[L,longe],copy=JSON.stringify(ruas),out=protegeEntornoParoquia(ruas,{});assert.equal(loteNaRua(out,f,9.2*U),false);assert.deepEqual(out[1],longe);assert.equal(JSON.stringify(ruas),copy);});
