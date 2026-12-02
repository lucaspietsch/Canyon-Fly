// A barra do navegador só pode ser removida pela API nativa ou pelo modo de app instalado.
export function criarTelaCheia({botao,pai=document.body,antes=()=>{}}={}){
 let ajuda=null,ocupado=false;
 const nativa=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const instalada=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
 function atualiza(){if(!botao)return;const on=!!nativa()||instalada();if(!botao.querySelector('.cf-icone'))botao.textContent='⛶';botao.setAttribute('aria-label',nativa()?'Sair da tela cheia':on?'Tela cheia ativa':'Entrar em tela cheia');botao.setAttribute('aria-pressed',String(on));botao.title=on?'Sair da tela cheia':'Tela cheia para jogar e gravar';}
 function fecha(){ajuda?.remove();ajuda=null;botao?.focus();}
 function orienta(){fecha();ajuda=document.createElement('dialog');ajuda.dataset.telaCheiaAjuda='';ajuda.style.cssText='width:min(380px,82vw);max-height:75dvh;overflow:auto;box-sizing:border-box;border:1px solid #8a9a3b;border-radius:16px;padding:22px;background:#172a22;color:#f2edd9;font:15px/1.5 system-ui;';
  const titulo=document.createElement('h2');titulo.textContent='Jogar sem a barra do navegador';titulo.style.cssText='font-size:19px;margin:0 0 12px';ajuda.append(titulo);
  const texto=document.createElement('p');const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
  texto.textContent=ios?'Neste navegador, use Compartilhar → Adicionar à Tela de Início. Depois abra o Canyon Fly pelo novo ícone para jogar e gravar sem a barra do navegador.':'Este navegador não permitiu a tela cheia. Abra o link no Chrome ou Firefox e toque em ⛶. Outra opção é usar Instalar aplicativo ou Adicionar à Tela de Início no menu do navegador e abrir pelo ícone.';ajuda.append(texto);
  const fechar=document.createElement('button');fechar.type='button';fechar.textContent='Entendi';fechar.style.cssText='min-height:44px;padding:10px 20px;border:0;border-radius:10px;background:#e2bc7b;color:#17241f;font:600 15px system-ui;cursor:pointer';fechar.onclick=fecha;ajuda.append(fechar);ajuda.addEventListener('cancel',e=>{e.preventDefault();fecha();});pai.append(ajuda);if(ajuda.showModal)ajuda.showModal();else{ajuda.setAttribute('open','');ajuda.style.cssText+='position:fixed;top:50%;left:50%;margin:0;transform:translate(-50%,-50%);z-index:2147483600;pointer-events:auto;';}fechar.focus();}
 async function alterna(){if(ocupado)return;antes();ocupado=true;try{if(nativa()){const f=document.exitFullscreen||document.webkitExitFullscreen;if(f)await f.call(document);return;}if(instalada())return;
   const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!f){orienta();return;}try{await f.call(d,{navigationUI:'hide'});}catch(_){orienta();}
  }finally{ocupado=false;atualiza();}}
 function teclaAjuda(e){if(!ajuda)return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();fecha();}}
 window.addEventListener('keydown',teclaAjuda,true);for(const e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,atualiza);atualiza();
 return{alterna,atualiza,dispose(){fecha();window.removeEventListener('keydown',teclaAjuda,true);for(const e of ['fullscreenchange','webkitfullscreenchange'])document.removeEventListener(e,atualiza);}};
}
