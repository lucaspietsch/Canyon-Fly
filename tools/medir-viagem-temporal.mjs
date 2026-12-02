import {Group} from '../t3d/node_modules/three/build/three.module.js';
import {criarArvores} from '../t3d/src/mundo/veg/arvores.js';
import {prepararSantana} from '../t3d/src/mundo/lugares/santana.js';
import {preparaDOM,mundoRaia} from '../t3d/test/helpers/raia.mjs';
preparaDOM();
async function mede(iter){let cpuMS=0,maxLoteMS=0,lotes=0,valor,porFase={},fase='inicio';for(;;){const t=performance.now(),q=iter.next(),ms=performance.now()-t;cpuMS+=ms;maxLoteMS=Math.max(maxLoteMS,ms);porFase[fase]=Math.max(porFase[fase]||0,ms);lotes++;if(q.done){valor=q.value;break;}fase=(q.value?.fase||'outra')+(q.value?.peca?':'+q.value.peca:'');await new Promise(setImmediate);}return{cpuMS,maxLoteMS,lotes,porFase,valor};}
const {M,poli}=mundoRaia(),raia=await mede(prepararSantana(M,{poli}));
raia.valor.tick(.1,{x:raia.valor.hipica().chegada[0],z:raia.valor.hipica().chegada[1]});
const p=[[-700,-700],[700,-700],[700,700],[-700,700]],o={pts:p,bb:[-700,700,-700,700],denso:true},base={A:{mata:[o],mataBaixa:[],turfeira:[]},antigoCfg:{lista:[],foco:[0,0]},raioInterno:()=>300,tipoEm:()=> 'mata',distTrilha:()=>1e8,livreBase:()=>true,naAgua:()=>false,excluir:[],alturaNo:()=>0},vento={U:{uVento:{value:0},uVentoMata:{value:0}}};
const trees=criarArvores({cen:{grupo:new Group(),colisores:[]}},base,vento);base.antigoCfg.foco=[20,20];const mata=await mede(trees.preparar()),cache=await mede(trees.preparar());
const resumo=r=>{const {valor,...resto}=r;return resto;};
console.log(JSON.stringify({raia:resumo(raia),floresta:resumo(mata),florestaCache:resumo(cache),atores:{gauchos:raia.valor.vila().pessoas.length,publico:44,corredores:2},heapBytes:process.memoryUsage().heapUsed,nota:'CPU Node/Three, Canvas sem rasterização, rig de teste. Não mede GPU, FPS, iPhone/Android nem tempo real de rede.'},null,2));
raia.valor.dispose();
