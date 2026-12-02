import {pulsaBotao} from './mobile-visual.js';
// Cada dedo tem sua captura. Cancelamento e perda de captura sempre soltam a ação.
export function ligaBotaoToque(b,{pressiona,solta,segurar=false}){
 let pid=null,ativo=false;
 const libera=()=>{if(pid===null&&!ativo)return;pid=null;b.classList.remove('on');delete b.dataset.pid;if(ativo){ativo=false;solta?.();}};
 function aperta(){pulsaBotao(b);b.classList.add('on');if(segurar){ativo=true;pressiona();}else{pressiona();solta?.();}}
 b.addEventListener('pointerdown',e=>{if(pid!==null||b.disabled||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.stopPropagation();pid=e.pointerId;if(segurar)b.dataset.pid=String(pid);try{b.setPointerCapture(pid);}catch(_){}aperta();});
 const fim=e=>{if(e.pointerId!==pid)return;e.preventDefault();e.stopPropagation();libera();};
 for(const evento of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evento,fim);
 b.addEventListener('keydown',e=>{if(!['Enter','Space'].includes(e.code)||e.repeat)return;e.preventDefault();if(pid!==null)return;pid=-1;aperta();});
 b.addEventListener('keyup',e=>{if(['Enter','Space'].includes(e.code)){e.preventDefault();libera();}});
 b.addEventListener('click',e=>{if(e.detail===0&&pid===null){pulsaBotao(b);pressiona();solta?.();}});
 return{solta:libera};
}
