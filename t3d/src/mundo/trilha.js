// Prioridades musicais: ação roteirizada > aparição > seleção > ambiente.
export function escolheTrilha(c){if(c.descida)return 'tirolesa';if(c.tupaEvento)return 'tupa';if(c.sepeEvento)return 'sepe';if(c.escolha||c.transformando)return 'personagens';if(c.anhanga)return 'anhanga';if(c.boitata)return 'boitata';if(c.terror)return 'terror';if(c.personagem==='tupa')return 'tupa';if(c.personagem==='sepe')return 'sepe';if(c.personagem==='atiara')return 'atiara';return 'ambiente';}
/* RODÍZIO (pedido do Lucas): fora das cenas especiais as músicas trocam mais vezes, começando por Canyon Drift */
export const RODIZIO={faixas:['ambiente','tirolesa','personagens','atiara','ambiente','sepe','tupa'],seg:150};
export function criarTrilha(M){let cena=null,ate=0,transAte=0,rod=0,rodT0=0;
 function rodizio(id){if(id!=='ambiente')return id;const agora=performance.now(),a=window.CanyonMusic?.estado?.();if(!rodT0)rodT0=agora;const acabou=a&&a.faixa===RODIZIO.faixas[rod]&&a.src&&a.paused&&a.currentTime>1&&a.liberado&&!a.mudo;if(agora-rodT0>RODIZIO.seg*1000||acabou){rod=(rod+1)%RODIZIO.faixas.length;rodT0=agora;}return RODIZIO.faixas[rod];}
 function evento(id,seg=12){cena=id;ate=performance.now()+seg*1000;}
 function tick(){const audio=window.CanyonMusic;if(!audio)return;const J=M.jogador(),hora=M.ciclo.hora(),mata=J&&M.vegetacao?.fatorMata(J.x,J.z)>0,gritador=M.poderes?.alvos?.some(a=>a.id==='gritador'&&!a.morto&&a.g?.visible),boitata=M.poderes?.alvos?.some(a=>a.id==='boitata'&&a.g?.visible),cinema=M.H.andarMod?.emCinema?.(),descida=M.H.jogo?.musicaCena==='tirolesa'&&(cinema||M.opts?.jogo3d),tupaEvento=cena==='tupa'&&performance.now()<ate,sepeEvento=cena==='sepe'&&performance.now()<ate;
 if(M.lendas?.chefes.atual){audio.troca(M.lendas.chefes.atual.dados.musica);return;}
 audio.troca(rodizio(escolheTrilha({descida,tupaEvento,sepeEvento,escolha:!!M.personagens?.S.tela,transformando:performance.now()<transAte,anhanga:!!M.anhanga?.S.vivo,boitata:!!boitata,terror:gritador||mata&&(hora<6||hora>=18),personagem:M.personagens?.ativo})));}
 return {tick,evento,transformou(){transAte=performance.now()+9000;},desliga(){window.CanyonMusic?.troca('ambiente');}};
}
