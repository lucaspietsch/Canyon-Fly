// Menu e carregamento leves: nenhuma cena 3D é montada antes de Jogar.
(function(g){
 const $=id=>document.getElementById(id),inicio=$('inicio');
 const fecha=d=>{if(d.close)d.close();else d.removeAttribute('open');};
 const abre=d=>{if(d.showModal)d.showModal();else d.setAttribute('open','');};
 for(const b of document.querySelectorAll('[data-fechar-dialog]'))b.onclick=()=>fecha(b.closest('dialog'));
 $('abrir-configuracoes').onclick=()=>abre($('configuracoes-inicio'));
 $('abrir-creditos').onclick=()=>abre($('creditos-inicio'));
 $('musica-config').onclick=()=>{fecha($('configuracoes-inicio'));g.CanyonMusic?.abre();};
 let temSave=false,retomarSessao=false;try{const s=JSON.parse(localStorage.getItem('canyonfly:missoes:v1')||'null');temSave=!!(s&&s.v===1&&s.concl);const p=JSON.parse(localStorage.getItem('canyonfly:posicao:v1')||'null');temSave=temSave||!!(p&&p.v===1);retomarSessao=sessionStorage.getItem('canyonfly:retomar')==='1';}catch(_){}
 $('continuar').disabled=!temSave;$('continuar').title=temSave?'Retomar o progresso salvo neste aparelho':'Suas missões aparecerão aqui depois de jogar';
 $('save-local').textContent=temSave?'Progresso salvo no aparelho':'Salvamento no aparelho';
 $('continuar').onclick=()=>{g.CANYONFLY_RETOMAR=true;$('escolher-personagem').click();};
 /* Etapa 1: depois de o WebGL cair e a página recarregar sozinha, o menu avisa e Continuar volta ao lugar salvo */
 if(retomarSessao&&temSave){$('save-local').textContent='O cenário foi recarregado · toque em Continuar';$('continuar').classList.add('destaque');}
 $('sair-inicio').onclick=()=>{g.CanyonMusic?.dispose();abre($('saida-inicio'));const sair=document.exitFullscreen||document.webkitExitFullscreen;if(document.fullscreenElement||document.webkitFullscreenElement)try{sair?.call(document)?.catch?.(()=>{});}catch(_){};};
 $('retornar-inicio').onclick=()=>{fecha($('saida-inicio'));g.CanyonMusic?.desbloqueia();};
 $('tentar-novamente').onclick=()=>location.reload();
 let ultimo=0;
 function progresso(valor,detalhe){const n=Math.max(ultimo,Math.min(100,Math.round(valor)));ultimo=n;$('barra').firstElementChild.style.width=n+'%';$('barra').setAttribute('aria-valuenow',n);$('progresso-num').textContent=n+'%';if(detalhe)$('status').textContent=detalhe;}
 g.CanyonAbertura={carregando(){inicio.dataset.estado='carregando';inicio.setAttribute('aria-busy','true');g.CanyonMusic?.desbloqueia();progresso(0,'Preparando a aventura…');},progresso,erro(m){inicio.dataset.estado='erro';inicio.removeAttribute('aria-busy');$('status').textContent=m;$('tentar-novamente').focus();}};
})(window);
