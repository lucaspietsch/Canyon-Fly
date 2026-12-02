/** Trabalho cooperativo: cada next() precisa representar um lote pequeno real. */
export function criarFilaTemporal({orcamentoMS=3,agora=()=>performance.now(),agenda,limpa}={}){
 const padrao=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:150}):setTimeout(()=>fn({timeRemaining:()=>orcamentoMS}),0);
 const marca=agenda||padrao,cancela=limpa||(id=>{if(typeof cancelIdleCallback==='function')cancelIdleCallback(id);clearTimeout(id);});
 const fila=[],metricas={lotes:0,cpuMS:0,maxLoteMS:0,concluidos:0};let pendente=null,desligada=false;
 function programa(){if(pendente===null&&fila.length&&!desligada)pendente=marca(executa);}
 function executa(deadline){pendente=null;if(desligada)return;const inicio=agora();let n=0;
  while(fila.length&&(n===0||agora()-inicio<orcamentoMS&&(deadline?.timeRemaining?.()??1)>.2)){
   const j=fila[0],t=agora();try{const q=j.iter.next();const ms=agora()-t;metricas.lotes++;metricas.cpuMS+=ms;metricas.maxLoteMS=Math.max(metricas.maxLoteMS,ms);n++;if(q.done){fila.shift();metricas.concluidos++;j.resolve(q.value);}else j.progresso?.(q.value);}catch(e){fila.shift();j.reject(e);}
  }programa();
 }
 function adiciona(iter,{id,prioridade=false,progresso}={}){if(desligada)return Promise.reject(Error('Preparação encerrada'));const atual=id&&fila.find(j=>j.id===id);if(atual){if(prioridade){fila.splice(fila.indexOf(atual),1);fila.unshift(atual);}return atual.promise;}
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const j={iter,id,progresso,promise,resolve,reject};if(prioridade)fila.unshift(j);else fila.push(j);programa();return promise;
 }
 function cancelaId(id){const i=fila.findIndex(j=>j.id===id);if(i<0)return;const j=fila.splice(i,1)[0];try{j.iter.return?.();}finally{j.reject(Error('Preparação cancelada'));}}
 function dispose(){desligada=true;if(pendente!==null)cancela(pendente);pendente=null;for(const j of fila.splice(0)){try{j.iter.return?.();}catch{}j.reject(Error('Preparação cancelada'));}}
 function prioriza(id){const i=fila.findIndex(j=>j.id===id);if(i>0)fila.unshift(fila.splice(i,1)[0]);}
 return{adiciona,prioriza,cancelaId,dispose,metricas,get pendentes(){return fila.length;},get encerrada(){return desligada;},passo:executa};
}
export function consome(iter){for(;;){const q=iter.next();if(q.done)return q.value;}}
