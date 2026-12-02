import {ARTE_VIAGEM_TEMPORAL} from './arte.js';
/** A arte original é opcional até seu arquivo estar disponível no projeto.
 * Sem URL não se requisita uma imagem inexistente nem se troca por outra ilustração. */
export function criarTelaTemporal(M){
 let raiz=null,barra=null,etapa=null,titulo=null,imagem=null,url=null,versao=0;
 function preparaImagem(){
  const src=M.opts?.imagemViagemTemporal||globalThis.CANYONFLY_IMAGEM_TEMPORAL||ARTE_VIAGEM_TEMPORAL;
  if(!src||src===url)return;url=src;
  imagem=new Image();imagem.decoding='async';imagem.alt='CanyonFly — Raia 1950';try{imagem.src=globalThis.CANYONFLY_ASSET_URL?.(src)||src;}catch{imagem.src=src;}
  imagem.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;pointer-events:none';
  imagem.decode?.().catch(()=>{});if(raiz)raiz.prepend(imagem);
 }
 function abre(passado){
  versao++;
  if(!raiz){raiz=document.createElement('section');raiz.dataset.cfViagemTemporal='';raiz.setAttribute('role','status');raiz.setAttribute('aria-live','polite');raiz.style.cssText='position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#163c2a,#040b08 78%);color:#f4e8bc;font-family:system-ui,sans-serif;pointer-events:auto;touch-action:none;isolation:isolate;';
   titulo=document.createElement('h1');titulo.style.cssText='position:absolute;top:max(16px,env(safe-area-inset-top));left:max(22px,env(safe-area-inset-left));margin:0;font-size:clamp(20px,4vw,46px);letter-spacing:.1em;text-shadow:0 2px 8px #000';
   const rodape=document.createElement('div');rodape.style.cssText='position:absolute;bottom:max(12px,env(safe-area-inset-bottom));left:max(8%,env(safe-area-inset-left));right:max(8%,env(safe-area-inset-right));padding:8px 14px;background:#04100de8;border:1px solid #68e6b176;border-radius:8px;text-align:center';
   const nome=document.createElement('div');nome.textContent='VIAJANDO NO TEMPO...';nome.style.cssText='font-weight:750;font-size:clamp(13px,2.5vw,23px);letter-spacing:.09em';
   const trilho=document.createElement('div');trilho.setAttribute('role','progressbar');trilho.setAttribute('aria-valuemin','0');trilho.setAttribute('aria-valuemax','100');trilho.style.cssText='height:4px;background:#213a2e;margin:7px 0 4px;border-radius:4px;overflow:hidden';
   barra=document.createElement('div');barra.style.cssText='height:100%;width:0;background:linear-gradient(90deg,#20d484,#d9f663,#ffca43);box-shadow:0 0 7px #7cff91;';trilho.append(barra);
   etapa=document.createElement('small');etapa.style.cssText='font-size:10px;color:#c4d8bc';rodape.append(nome,trilho,etapa);raiz.append(titulo,rodape);
  }
  preparaImagem();titulo.textContent=passado?'RAIA 1950':'CAMBARÁ DO SUL — PRESENTE';
  if(imagem&&!imagem.parentNode)raiz.prepend(imagem);
  raiz.getAnimations?.().forEach(a=>a.cancel());raiz.style.opacity='1';raiz.style.pointerEvents='auto';document.body.append(raiz);progresso(0,'Atravessando o portal');
 }
 function progresso(fracao,nome){if(!barra)return;barra.style.width=Math.max(0,Math.min(100,fracao*100))+'%';barra.parentNode.setAttribute('aria-valuenow',String(Math.round(fracao*100)));etapa.textContent=nome;}
 function fecha(){if(!raiz)return;const n=++versao;raiz.style.pointerEvents='none';if(raiz.animate&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){raiz.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'}).finished.then(()=>{if(n===versao)raiz.remove();}).catch(()=>{});}else raiz.remove();}
 return {abre,progresso,fecha,preparaImagem,dispose(){versao++;raiz?.remove();},get temArte(){return !!url;}};
}
