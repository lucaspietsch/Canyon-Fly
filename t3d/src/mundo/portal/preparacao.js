import {Group} from 'three';
/** Compila pequenos lotes usando as luzes reais; não transfere meshes da cena ativa. */
export async function preparaMateriais(M,raiz,{quadro=()=>new Promise(requestAnimationFrame),valida=()=>{}}={}){
 if(!M.renderer?.compileAsync&&!M.renderer?.compile)return 0;
 raiz.updateWorldMatrix?.(true,true);const objetos=[];raiz.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine)objetos.push(o);});let n=0;
 // Não usar só o ID do material: skinning/instancing/fog produzem variantes distintas.
 const vistos=new Set(),texturas=new Set(),limite=M.H?.desempenho?.leve||M.ctx?.toque?1:4;
 for(let i=0;i<objetos.length;){
  valida();const lote=new Group();
  while(i<objetos.length&&lote.children.length<limite){const o=objetos[i++];for(const m of [].concat(o.material||[]))for(const t of Object.values(m))if(t?.isTexture&&!texturas.has(t)){texturas.add(t);M.renderer.initTexture?.(t);await quadro();valida();}const ch=[].concat(o.material||[]).map(m=>m.uuid).join(':')+':'+[o.isInstancedMesh,o.isSkinnedMesh,o.isPoints,o.isLine,!!o.geometry?.attributes.color,!!o.geometry?.attributes.uv,!!o.geometry?.morphAttributes?.position?.length].join(':');if(vistos.has(ch))continue;vistos.add(ch);const c=o.clone(false);c.matrixAutoUpdate=false;c.matrix.copy(o.matrixWorld);c.matrixWorld.copy(o.matrixWorld);c.visible=true;lote.add(c);}
  if(!lote.children.length)continue;
  if(M.renderer.compileAsync)await M.renderer.compileAsync(lote,M.cam,M.cena);else M.renderer.compile(lote,M.cam,M.cena);
  // clone de InstancedMesh aloca buffers próprios; liberar só esse wrapper, nunca geometria/material.
  for(const o of lote.children)if(o.isInstancedMesh)o.dispose();
  n+=lote.children.length;await quadro();
 }
 return n;
}
/** Diagnóstico do fluxo real; ausência de API de memória/longtask é registrada como null. */
export function criaMedicaoTemporal(agora=()=>performance.now()){
 const t=agora(),etapas=[],quadros=[],bloqueios=[];let marca=t,obs=null;
 if(typeof PerformanceObserver!=='undefined')try{obs=new PerformanceObserver(l=>{for(const e of l.getEntries())bloqueios.push({inicio:e.startTime,ms:e.duration});});obs.observe({type:'longtask',buffered:false});}catch{obs=null;}
 return {etapa(nome){const a=agora();etapas.push({nome,ms:a-marca});marca=a;},quadro(dt){if(dt>0)quadros.push(dt*1000);},fim(renderer,fila){for(const e of obs?.takeRecords?.()||[])bloqueios.push({inicio:e.startTime,ms:e.duration});obs?.disconnect();return {observacaoLongTasks:!!obs,tempoMS:agora()-t,etapas,quadros:quadros.length,fps:quadros.length?1000/(quadros.reduce((a,b)=>a+b,0)/quadros.length):null,maxQuadroMS:quadros.length?Math.max(...quadros):null,bloqueios,heapBytes:globalThis.performance?.memory?.usedJSHeapSize??null,gpu:renderer?.info?{geometrias:renderer.info.memory.geometries,texturas:renderer.info.memory.textures,programas:renderer.info.programs?.length??null}:null,fila:fila?{...fila.metricas}:null};}};
}
