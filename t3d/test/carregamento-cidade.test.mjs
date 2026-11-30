import test from 'node:test';
import assert from 'node:assert/strict';
import {indicePoligono,indicePontos} from '../src/indices-espaciais.js';
import {perfilDesempenho} from '../src/desempenho.js';
import {encaixaLote,loteNaRua,amostraRuas} from '../src/mundo/cidade/ruas.js';
import {criarPercurso,rotinaIdaVolta} from '../src/mundo/historico/percursos.js';
import {criarCaminhaoMadeira} from '../src/mundo/historico/caminhao-madeira.js';
import {criarCarroca} from '../src/mundo/historico/carrocas.js';
import {apoiaVeiculo} from '../src/mundo/cidade/veiculos.js';
import {Group} from 'three';
import {noCorredorHistorico} from '../src/mundo/historico/corredor.js';
const bruto=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c;};
test('Índices preservam contorno, bordas e distância exata sem alterar os dados',()=>{
 const P=Array.from({length:700},(_,i)=>{const a=i/700*Math.PI*2,r=500+Math.sin(a*7)*100;return[Math.cos(a)*r,Math.sin(a)*r];}),copia=JSON.stringify(P),I=indicePoligono(P),K=indicePontos(P);
 for(let n=0;n<2000;n++){const x=((n*199)%1800)-900,z=((n*271)%1800)-900;assert.equal(I.contem(x,z),bruto(P,x,z));assert.ok(Math.abs(K.distancia(x,z)-Math.min(...P.map(p=>Math.hypot(x-p[0],z-p[1]))))<1e-9);}
 for(const p of P)assert.equal(I.contem(...p),bruto(P,...p));assert.equal(JSON.stringify(P),copia);assert.equal(indicePontos([]).distancia(0,0),Infinity);assert.equal(indicePoligono([]).contem(0,0),false);
});
test('Baixa resolução reduz custo de cena; escolha explícita e máquinas fortes são respeitadas',()=>{
 assert.equal(perfilDesempenho({resolucao:'minima',memoria:16,nucleos:16}).qualidade,'baixa');assert.equal(perfilDesempenho({memoria:2,nucleos:4}).sombras,false);assert.equal(perfilDesempenho({memoria:16,nucleos:12}).qualidade,'alta');assert.equal(perfilDesempenho({memoria:2,nucleos:2,qualidade:'alta'}).qualidade,'alta');assert.equal(perfilDesempenho().qualidade,'media');
});
test('Casas deixam ruas e esquinas livres, alinhadas ao lote sem cair na outra travessa',()=>{
 const ruas=[[[0,-200],[0,200]],[[-200,0],[200,0]]],lote={x:1,z:25,w:12,d:10,yaw:.2},r=encaixaLote(ruas,lote,8,{max:90,passo:1});assert.ok(r);assert.equal(loteNaRua(ruas,r,8),false);assert.equal(loteNaRua(ruas,lote,8),true);assert.ok(Math.abs(Math.sin(r.yaw*2))<1e-9);const d=amostraRuas(ruas,3);assert.deepEqual(d[0][0],ruas[0][0]);assert.deepEqual(d[0].at(-1),ruas[0].at(-1));
});
test('Rotina chega ao comércio, espera e volta sem saltos nem caminhada durante a conversa',()=>{
 const r=rotinaIdaVolta(criarPercurso([[0,0],[0,9]],false),{vel:3,espera:2}),ant=[];let anterior=r.tick(0),voltou=false;
 for(let i=0;i<200;i++){const q=r.tick(.1);assert.ok(Math.hypot(q.x-anterior.x,q.z-anterior.z)<=.301);anterior=q;if(r.S.visitas>=2){voltou=true;break;}}
 assert.ok(voltou);const s=r.S.s;r.tick(.2,true);assert.equal(r.S.s,s);
});
test('Caminhões de motor e carroças de tração animal são modelos distintos e mantêm as cargas centenárias',()=>{
 const truck=criarCaminhaoMadeira('gigante',0x455545,{motor:true}),car=criarCarroca('mulas');assert.equal(truck.g.userData.tracao,'motor');assert.equal(truck.g.userData.medidas.diametrosM[0],2.5);assert.equal(truck.rodas.length,6);assert.equal(car.g.userData.tracao,'mulas');assert.equal(car.g.userData.bois.length,0);assert.equal(car.carga.visible,false);truck.dispose();car.dispose();
});
test('Quatro rodas apoiam o carro no piso inclinado sem usar altura de telhados',()=>{
 const g=new Group();g.position.set(10,99,20);const cen={relevo:(x,z)=>x*.1+z*.05,chao:(x,z,y)=>{assert.ok(y<20);return x*.1+z*.05;}};assert.ok(apoiaVeiculo(g,cen,{entreEixos:4,bitola:2}));assert.ok(Math.abs(g.position.y-2.035)<1e-9);assert.ok(g.rotation.x<0&&g.rotation.z>0);
});

test('1950 permanece nas estradas das três vilas, sem alcançar a cidade atual ou campos distantes',()=>{const pts=[[0,0],[10000,0]],M={estrada:{pts,BED:10,proximo:(x,z)=>({s:x,d:Math.abs(z)})},zonas:{urbano:['oswaldo kroeff','santana','ouro verde'].map((nome,i)=>({tipo:'vila',nome,centro:[2000+i*2000,0]}))}};assert.equal(noCorredorHistorico(M,3000,4),true);assert.equal(noCorredorHistorico(M,800,0),false);assert.equal(noCorredorHistorico(M,3000,200),false);});
