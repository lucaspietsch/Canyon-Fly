// Ícones vetoriais locais: a interface não baixa imagens nem usa animação contínua.
const pessoa='<circle cx="24" cy="10" r="4"/><path d="M19 17h10l4 14-4 1-2-9v18h-5V29h-2v12h-4V23l-3 9-4-1 5-14z" fill="currentColor" fill-opacity=".25"/>';
const ICONES={
 escudo:'<path d="M24 4L41 12v14L24 44 7 26V12z"/><path d="M24 13l9 5v11l-9 5-9-5V18zM7 12l8 6M41 12l-8 6M24 34v10M15 29l-8-3M33 29l8-3"/><circle cx="24" cy="24" r="3"/>',

 ataques:'<path d="M8 5l29 29-6 6L4 9zM40 5L11 34l6 6L44 9zM28 31l14 12M20 31L6 43M24 35l-9 9M24 35l9 9"/>',
 mach:'<path d="M8 31L37 12l-9 26-5-12z" fill="currentColor" fill-opacity=".35"/><path d="M16 7c-8 12-8 21 0 34M24 4c-10 15-10 27 0 40M5 24h12M2 32h9"/>',

 humano:pessoa+'<ellipse cx="24" cy="36" rx="17" ry="4"/><path d="M9 23c-8 8 3 10 15 10s23-2 15-10"/>',
 clones:'<g opacity=".3" transform="translate(-9 3) scale(.9)">'+pessoa+'</g><g opacity=".3" transform="translate(14 3) scale(.9)">'+pessoa+'</g>'+pessoa+'<ellipse cx="24" cy="40" rx="16" ry="3"/>',
 voo:'<path d="M24 5l4 12-1 15h-6l-1-15z" fill="currentColor" fill-opacity=".4"/><path d="M20 20L5 10l4 12 10 5M28 20l15-10-4 12-10 5M18 29L9 25l4 8 6 1M30 29l9-4-4 8-6 1M21 35l3 8 3-8M15 37l-1 6M33 37l1 6"/>',
 pousar:'<path d="M24 6v25M14 22l10 10 10-10M8 36v6h32v-6M15 9l-5 8M33 9l5 8"/><ellipse cx="24" cy="39" rx="14" ry="3"/>',
 subir:'<path d="M24 39V12M13 23l11-12 11 12M12 13L24 3l12 10M10 39h28M18 32l-2 11M30 32l2 11"/>',
 descer:'<path d="M24 6v27M13 22l11 12 11-12M12 34l12 10 12-10M10 6h28"/>',
 hiper:'<path d="M7 39L39 7 28 40l-4-16z" fill="currentColor" fill-opacity=".35"/><path d="M5 26L28 8 16 27M19 43l21-24M4 37l11-11M10 44l9-10"/>',
 turbo:'<path d="M5 12l10 12L5 36M18 12l10 12-10 12M31 12l10 12-10 12" stroke-width="3"/><path d="M4 5h17M3 43h17" opacity=".5"/>',
 pairar:pessoa+'<path d="M8 20l-4 5M40 20l4 5M18 44l2-5M30 44l-2-5"/><ellipse cx="24" cy="36" rx="17" ry="5"/><path d="M19 9v20M29 9v20" stroke-width="4"/><path d="M9 26l-4 6M39 26l4 6M24 4v-2"/>',
 hack:'<rect x="12" y="12" width="24" height="25" rx="5"/><rect x="19" y="23" width="10" height="10" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M20 23v-4a4 4 0 018 0v4M24 27v3M17 12V5M25 12V3M33 12V6M12 18H5M12 27H3M12 35H6M36 18h7M36 27h9M36 34h7M19 37v6M29 37v7"/><circle cx="25" cy="3" r="2"/><circle cx="3" cy="27" r="2"/><circle cx="45" cy="27" r="2"/>',
 tempo:'<circle cx="24" cy="25" r="17"/><circle cx="24" cy="25" r="14" opacity=".4"/><path d="M24 13v12l9 5M24 8V5M7 25H4M41 25h3M24 42v3M17 3h14"/><circle cx="24" cy="25" r="2" fill="currentColor"/>',
 pular:'<circle cx="28" cy="7" r="4" fill="currentColor"/><path d="M23 15l8-2 6 5 6-5M23 15l-5 8-10 2M28 15l-5 13 9 5-5 10M23 28l-8 4-6 9M4 43h15M36 34l5 5" stroke-width="3"/>',
 garra:'<path d="M12 7C8 18 8 28 5 39M24 5c-7 15-4 23-10 37M36 8c-7 12-4 22-12 35" stroke-width="3"/><path d="M9 13l4-5M20 15l5-9M31 18l5-9"/>',
 arma:'<path d="M6 14h34v9H25l-1 5h-8l-2 13H6l2-18z" fill="currentColor" fill-opacity=".25"/><path d="M26 14v9M34 14v9M17 24l3 4M4 14h4M41 12l3-3M41 25l4 3"/>',
 lobo:'<path d="M10 29L8 7l12 12h9L41 7l-3 22-14 13z" fill="currentColor" fill-opacity=".18"/><path d="M12 24l8 4M36 24l-8 4M20 34h8l-4 5zM37 35l5 4M39 29h7"/>',
 granada:'<path d="M20 8h12l-1 9c13 16 6 25-6 25S7 32 17 19z" fill="currentColor" fill-opacity=".23"/><path d="M19 7l-2-4h13l9 13M14 23h22M12 32h26M23 18v23"/>',
 cavalo:'<path d="M12 42l4-13-7 1 4-14 12-9 9 2 7 17-6 5-8-2 2 13M25 7l-1-5 10 7M18 16l7 3M19 23l7 1"/>',
 poder:'<path d="M27 3L9 27h13l-3 18 21-27H26z" fill="currentColor" fill-opacity=".3"/><path d="M8 12L4 9M38 37l6 4M6 36l-4 3M39 7l5-4"/>',
 menu:'<path d="M10 13h28M10 24h28M10 35h28" stroke-width="3"/>',
 expandir:'<path d="M5 18V6h13M30 6h13v12M43 30v12H30M18 42H5V30M8 9l9 9M40 9l-9 9M40 39l-9-9M8 39l9-9"/>',
 mapa:'<path d="M5 12l12-5 14 5 12-5v30l-12 5-14-5-12 5zM17 7v30M31 12v30"/><circle cx="25" cy="23" r="5"/><path d="M25 28v7"/>',
 missoes:'<path d="M13 8h24v35H10V8h5M18 4h12v8H18zM16 21l3 3 6-6M27 22h5M16 32l3 3 6-6M27 33h5"/>',
 camera:'<path d="M7 13h9l3-6h11l3 6h9v27H7z"/><circle cx="25" cy="27" r="9"/><circle cx="25" cy="27" r="5" opacity=".5"/><path d="M35 18h3"/>',
 desempenho:'<path d="M10 6v36M24 6v36M38 6v36"/><path d="M5 16h10v6H5zM19 28h10v6H19zM33 11h10v6H33z" fill="currentColor"/>',
 musica:'<path d="M18 34V10l23-5v25M18 17l23-5"/><ellipse cx="11" cy="36" rx="7" ry="5"/><ellipse cx="34" cy="32" rx="7" ry="5"/>',
 clima:'<circle cx="24" cy="24" r="9"/><path d="M24 3v7M24 38v7M3 24h7M38 24h7M9 9l5 5M34 34l5 5M9 39l5-5M34 14l5-5"/>',
 ajuda:'<circle cx="24" cy="24" r="19"/><path d="M17 17a7 7 0 1110 7c-3 1-3 4-3 6M24 35h.1" stroke-width="3"/>',
 sair:'<path d="M20 7H7v35h13M16 24h27M34 15l9 9-9 9"/>',
 galeria:'<rect x="5" y="6" width="32" height="31" rx="2"/><path d="M12 42h31V14M7 31l10-12 8 9 5-5 7 10"/><circle cx="28" cy="15" r="3"/>'
};
export function iconeMobile(id){return '<svg class="cf-icone" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(ICONES[id]||ICONES.poder)+'</svg>';}
const drones=Array.from({length:3},(_,i)=>'<g transform="translate('+[[-7,0],[14,-3],[5,18]][i].join(' ')+') scale(.62)"><path d="M13 13l15 15M28 13L13 28"/><ellipse cx="20" cy="21" rx="6" ry="7" fill="currentColor" fill-opacity=".3"/>'+[[11,11],[30,11],[11,31],[30,31]].map(([x,y])=>'<ellipse cx="'+x+'" cy="'+y+'" rx="6" ry="3"/>').join('')+'</g>').join('');
ICONES.hack='<path d="M7 8h6M5 15h8M35 8h7M35 15h8M7 34h8M35 34h8"/>'+drones;
ICONES.enxame=drones+'<ellipse cx="25" cy="39" rx="18" ry="5" opacity=".6"/>';
function chave(a,personagem){if(a.id==='hiper'&&a.nome==='Mach 3')return 'mach';if(a.id==='poder')return personagem==='pit'?(/enxame/i.test(a.nome)?'enxame':'clones'):personagem==='gauderio'?(/Garras/.test(a.nome)?'garra':'arma'):'poder';if(a.id==='forma')return /Lobisomem/.test(a.nome)?'lobo':'humano';if(a.id==='voo')return a.code==='KeyL'?'pousar':'voo';return{tipo:'clones',esquerda:'garra',direita:'garra',uivo:'lobo',lobo:'lobo',prata:'arma'}[a.id]||a.id;}
export function decoraAcaoMobile(b,acao,personagem){const icone=document.createElement('span'),nome=document.createElement('span');icone.className='cf-icone-wrap';nome.className='cf-rotulo';const cd=document.createElement('span');cd.className='cf-cd-anel';cd.setAttribute('aria-hidden','true');b.append(icone,nome,cd);let atual='';return{atualiza(a){const c=chave(a,personagem);if(c!==atual){icone.innerHTML=iconeMobile(c);atual=c;}if(nome.textContent!==a.nome)nome.textContent=a.nome;const acento=a.id==='ataques'?'vermelho':a.nome==='Mach 3'?'roxo':['hack','tipo','pairar','descer','escudo'].includes(a.id)?'ciano':'ouro';if(b.dataset.acento!==acento)b.dataset.acento=acento;}};}
const ligados=new WeakSet();
export function pulsaBotao(b){if(!ligados.has(b)){b.addEventListener('animationend',()=>b.classList.remove('cf-pulso'));ligados.add(b);}if(b.classList.contains('cf-pulso')){b.classList.remove('cf-pulso');void b.offsetWidth;}b.classList.add('cf-pulso');}
export function decoraControleMobile(b,id){b.classList.add('cf-top-control');b.innerHTML=iconeMobile(id);b.addEventListener('pointerdown',()=>pulsaBotao(b),{passive:true});}
export const CSS_MOBILE_NEON=`
[data-cf-mobile]{--cf-touch-size:clamp(44px,min(14dvh,15vw),62px);--cf-touch-gap:7px;--cf-neon:255,176,40;--cf-luz:#ffe1a0}
[data-cf-mobile] [data-acento=ciano]{--cf-neon:64,230,209;--cf-luz:#9bfff0}
[data-cf-mobile] [data-cf-pad] .cf-b,[data-cf-mobile] .cf-top-control{border:2px solid transparent!important;color:var(--cf-luz)!important;background:radial-gradient(circle at 40% 24%,#35452dec,#0a1813f2 72%) padding-box,conic-gradient(from 25deg,#ffebaa,#84642e 19%,#ffdc78 32%,#ce9b3d 58%,#5fa298 62%,#293e36 72%,#ffe8a1 87%,#a57d35) border-box!important;box-shadow:inset 0 0 0 1px #a9914f77,inset 0 3px 7px #e9d89b15,0 3px 7px #0009;isolation:isolate;overflow:visible;transition:box-shadow .12s,border-color .12s,background .12s,transform .1s;outline-offset:5px}
[data-cf-mobile] [data-cf-pad] .cf-b{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:3px!important;border-radius:50%;-webkit-appearance:none;appearance:none}
[data-cf-mobile] [data-cf-pad] .cf-b:before,[data-cf-mobile] .cf-top-control:before{content:'';position:absolute;inset:3px;border:1px solid #e1c77a77;border-radius:inherit;pointer-events:none}
[data-cf-mobile] [data-cf-pad] .cf-b:after{content:'';position:absolute;inset:-4px;border:1px solid rgba(var(--cf-neon),.18);border-radius:50%;pointer-events:none}
[data-cf-mobile] .cf-icone-wrap{display:flex;align-items:center;justify-content:center;pointer-events:none}
[data-cf-mobile] [data-cf-pad] .cf-icone{width:calc(var(--cf-touch-size)*.48);height:calc(var(--cf-touch-size)*.48);overflow:visible;pointer-events:none}
[data-cf-mobile] .cf-rotulo{font:650 clamp(7px,calc(var(--cf-touch-size)*.145),9px)/1.05 system-ui;color:#f5ebcf;text-align:center;max-width:100%;max-height:2.15em;overflow-wrap:normal;text-wrap:balance;text-shadow:0 1px 2px #000;pointer-events:none;letter-spacing:-.1px}
[data-cf-mobile] [data-cf-pad] .cf-b.on,[data-cf-mobile] [data-cf-pad] .cf-b:active,[data-cf-mobile] .cf-top-control:active,[data-cf-mobile] .cf-menu-action:active{transform:scale(.95);box-shadow:inset 0 0 13px rgba(var(--cf-neon),.3),0 0 7px rgba(var(--cf-neon),.9),0 0 19px rgba(var(--cf-neon),.5)!important;color:#fff3cd!important}
[data-cf-mobile] .cf-b.on .cf-icone{filter:drop-shadow(0 0 3px rgba(var(--cf-neon),.8))}
[data-cf-mobile] .cf-pulso{animation:cf-neon-toque .42s ease-out}
@keyframes cf-neon-toque{0%,25%{box-shadow:inset 0 0 14px rgba(var(--cf-neon),.4),0 0 8px rgba(var(--cf-neon),1),0 0 24px rgba(var(--cf-neon),.65)}100%{box-shadow:inset 0 0 0 1px #a9914f77,0 3px 7px #0009}}
[data-cf-mobile] .cf-pad-status{font-size:10px;letter-spacing:.3px;color:#f2d994}
[data-cf-mobile] [data-cf-joystick]{box-sizing:border-box;width:clamp(100px,min(34dvh,31vw),146px)!important;height:clamp(100px,min(34dvh,31vw),146px)!important;border:2px solid #ccad5e!important;background:radial-gradient(circle,#293b2394 0 46%,#c7bb6b3d 47% 48%,#1b30257a 49% 65%,#f8d77b77 66% 67%,#132a20b5 68%)!important;box-shadow:inset 0 0 0 5px #0c211ce0,inset 0 0 0 6px #b3a36b8c,0 4px 13px #0007;transition:box-shadow .12s,border-color .12s}
[data-cf-mobile] [data-cf-joystick]:before{content:'▲';position:absolute;left:46%;top:4%;color:#e3d27e77;font-size:12px;pointer-events:none}
[data-cf-mobile] [data-cf-joystick]:after{content:'▼';position:absolute;left:46%;bottom:4%;color:#e3d27e77;font-size:12px;pointer-events:none}
[data-cf-mobile] [data-cf-joystick]>div{box-sizing:border-box;left:33%!important;top:33%!important;width:34%!important;height:34%!important;border:2px solid #ffda7d!important;background:radial-gradient(circle at 35% 28%,#ffc756,#db851d 65%,#985014)!important;box-shadow:inset 0 0 0 2px #cf791d,inset 0 2px 5px #ffe4a280,0 0 7px #f7a53588}
[data-cf-mobile] [data-cf-joystick][data-pid]{border-color:#ffe5a1!important;box-shadow:inset 0 0 0 5px #0c211ce0,inset 0 0 0 6px #e4bf79,0 0 10px #ffcc6d,0 0 25px #e0a53c88}
[data-cf-mobile] [data-cf-joystick][data-pid]>div{box-shadow:inset 0 0 0 2px #cf791d,0 0 12px #ffd26d,0 0 23px #ffab3c99}
[data-cf-mobile] .cf-top-control{box-sizing:border-box;position:relative;border-radius:50%;opacity:1!important;display:grid!important;place-items:center!important;padding:7px!important}
[data-cf-mobile] .cf-top-control>.cf-icone{width:26px;height:26px;pointer-events:none}
[data-cf-mobile] [data-mobile-menu] section{border-color:#a28a4e!important;box-shadow:inset 0 0 0 3px #081a1455,0 12px 40px #0008}
[data-cf-mobile] .cf-menu-action{color:#efe4c2!important;border-color:#8d8050!important;background:linear-gradient(135deg,#31432c,#152b22)!important;--cf-neon:255,176,40;transition:box-shadow .12s,transform .12s}
[data-cf-mobile] .cf-menu-action .cf-icone{width:26px;height:26px;color:#e8c878;flex:none}
[data-cf-mobile] .cf-neon-interagir{border-color:#d0ad63!important;color:#ffe3a4!important;box-shadow:inset 0 0 8px #eab45c22,0 2px 8px #0006;border-radius:14px}
@media(prefers-reduced-motion:reduce){[data-cf-mobile] .cf-pulso{animation:none}[data-cf-mobile] .cf-b,[data-cf-mobile] .cf-top-control{transition:none}}
`;

export const CSS_HUD_EDITOR=`
[data-hud=velocimetro]{background:linear-gradient(135deg,#0d252dec,#091b23ed)!important;border:1px solid #75dbe1aa!important;border-left:3px solid #f8be56!important;border-radius:13px 6px 13px 6px!important;box-shadow:inset 0 0 0 2px #102e35,0 3px 10px #0006!important;color:#bbf5f3!important}
[data-hud=velocimetro] [data-n]{font-size:24px!important;color:#b4f7f6!important;animation:none!important;text-shadow:0 0 7px #50d9e65c!important}
[data-hud=velocimetro]>div:not([data-n]):not([data-b]){font-size:9px!important;color:#a9e9eb!important}
[data-hud=velocimetro] [data-f]{background:linear-gradient(90deg,#48c5d4,#ffc56e)!important;box-shadow:none!important}

[data-cf-mobile] [data-cf-pad][data-cf-moderno]{display:block!important;inset:0!important;width:100%!important;height:100%!important;pointer-events:none;z-index:36}
[data-cf-mobile] [data-cf-pad] .cf-b{position:absolute!important;display:grid;place-items:center;padding:8px!important;touch-action:none;overflow:visible}
[data-cf-mobile] [data-cf-pad] .cf-icone{width:calc(var(--cf-button-size,52px)*.63);height:calc(var(--cf-button-size,52px)*.63)}
[data-cf-mobile] .cf-rotulo{display:none;position:absolute;top:calc(100% + 5px);left:-16px;right:-16px;max-height:none;color:#f5eed7;font:600 11px/1.2 system-ui;max-width:none;pointer-events:none;background:#12221be0;border-radius:5px;padding:3px}
[data-cf-mobile] [data-hud-nome-visivel=true] .cf-rotulo{display:block}
[data-cf-mobile] [data-cf-joystick]:before{content:'▲';top:5%}[data-cf-mobile] [data-cf-joystick]:after{content:'▼';bottom:5%}
.cf-direcao-lateral{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:6px;pointer-events:none;color:#e3d27e66;font:12px system-ui}
[data-cf-mobile] .cf-habilidade-ativa{box-shadow:inset 0 0 12px #4ed7c633,0 0 0 2px #71e6d7,0 0 10px #61c7b544!important}
.cf-cd-anel{display:none;position:absolute;inset:-4px;border-radius:50%;background:conic-gradient(#6aeadb var(--cf-recarga,0%),transparent 0);mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 0);pointer-events:none}
.cf-em-recarga .cf-cd-anel{display:block}.cf-em-recarga .cf-icone{opacity:.5}
[data-cf-mobile] .cf-hud-oculto,[data-hud-editor] .cf-hud-oculto{display:none!important}.cf-hud-recuperar{position:absolute!important;right:calc(max(12px,env(safe-area-inset-right)) + 108px);top:max(10px,env(safe-area-inset-top));width:44px;height:44px;pointer-events:auto;z-index:49;touch-action:manipulation}
.cf-hud-tooltip{position:absolute;left:50%;top:max(74px,env(safe-area-inset-top));transform:translateX(-50%);padding:8px 14px;max-width:70vw;background:#0d1b17ee;border:1px solid #bea662;border-radius:10px;font:600 14px system-ui;color:#efe4bb;pointer-events:none;z-index:110}
[data-hud-editor] [data-hud-item]{pointer-events:auto!important;touch-action:none!important;user-select:none!important;z-index:91!important;cursor:grab;outline:1px dashed #d1c28b70;outline-offset:3px}
[data-hud-editor] [data-cf-pad]{z-index:90!important}[data-hud-editor] [data-hud=velocimetro]{z-index:91!important;pointer-events:auto!important}
[data-hud-editor] .cf-hud-selecionado{outline:2px solid #58ecdc!important;outline-offset:5px;box-shadow:0 0 12px #58ecdc99!important}
[data-hud-editor] .cf-hud-bloqueado{outline-color:#f2ac5e!important;cursor:not-allowed}
[data-hud-editor] .cf-neon-interagir{display:grid!important;place-items:center}[data-hud-editor] .cf-neon-interagir:empty:before{content:'Interagir'}
[data-hud-editor] .cf-hud-recuperar{display:none!important}
[data-hud-editor] .cf-aviso-movimento{visibility:hidden!important}
.cf-editor-fundo{position:absolute;inset:0;z-index:74;pointer-events:auto;background:linear-gradient(#10191522,#10191533);touch-action:none}
.cf-editor-barra{position:absolute;top:env(safe-area-inset-top,0px);left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px);z-index:150;background:#111b19ed;padding:5px;pointer-events:auto;border-bottom:1px solid #9c925b;font:13px system-ui;color:#f1e6c4;max-height:62px}
.cf-editor-ferramentas{display:flex;gap:5px;overflow-x:auto;overscroll-behavior:contain}.cf-editor-ferramentas button{flex:none}.cf-editor-ferramentas button:first-child{position:sticky;left:0;z-index:1;background:#315244}.cf-editor-ferramentas button:nth-child(2){position:sticky;left:62px;z-index:1;background:#4a3433}
[data-editor-ui] button{min-height:44px;border:1px solid #8b8357;border-radius:9px;padding:7px 10px;background:#25362c;color:#f1e8c9;font:600 12px system-ui;touch-action:manipulation;cursor:pointer}[data-editor-ui] button:disabled{opacity:.4}
.cf-editor-inspector,.cf-editor-disponiveis{position:absolute;z-index:140;bottom:max(8px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);background:#14231cee;border:1px solid #a5945e;border-radius:12px;padding:10px;max-height:48dvh;overflow:auto;width:min(270px,72vw);box-sizing:border-box;pointer-events:auto;font:13px system-ui;color:#f2e9cf}
.cf-editor-propriedades{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:8px}.cf-editor-propriedades label{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:12px}.cf-editor-propriedades label:has(input[type=range]){grid-column:1/-1}.cf-editor-propriedades input[type=range]{flex:1;min-width:70px;accent-color:#d7b05f;min-height:28px}.cf-editor-propriedades output{width:32px;text-align:right}.cf-editor-propriedades button{grid-column:1/-1}.cf-editor-propriedades input[type=checkbox]{width:18px;height:18px;accent-color:#d7b05f}
.cf-editor-disponiveis{left:auto;right:max(8px,env(safe-area-inset-right));transform:none;max-height:54dvh}.cf-editor-disponiveis>div{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}.cf-editor-disponiveis button{touch-action:none}
.cf-editor-voltar{position:absolute;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:150;pointer-events:auto;background:#19372bef;color:#f3e2af;border:1px solid #d7b05f;border-radius:10px;padding:8px 14px;min-height:44px;font:600 13px system-ui}
.cf-editor-aviso{position:absolute;left:50%;top:65px;transform:translateX(-50%);max-width:70vw;z-index:142;pointer-events:none;background:#15271ddd;color:#f0dfab;border-radius:9px;padding:6px 10px;font:12px system-ui;text-align:center}
.cf-editor-barra[hidden],.cf-editor-fundo[hidden],.cf-editor-inspector[hidden],.cf-editor-disponiveis[hidden],.cf-editor-voltar[hidden],.cf-hud-tooltip[hidden],.cf-editor-aviso[hidden]{display:none!important}
@media(max-height:360px){.cf-editor-inspector{max-height:58dvh;width:230px}.cf-editor-aviso{top:60px;font-size:10px}}
`;

export const CSS_PILOTAGEM=`
[data-cf-mobile] .cf-ataque-fechado{visibility:hidden!important;pointer-events:none!important}
[data-hud-editor] .cf-ataque-fechado{visibility:visible!important;pointer-events:auto!important}
[data-cf-mobile] [data-acento=vermelho]{--cf-neon:255,54,63;--cf-luz:#ff5b66;border-color:#f94050!important}
[data-cf-mobile] [data-acento=roxo]{--cf-neon:185,92,255;--cf-luz:#ddb1ff;border-color:#bb74ff!important}
[data-cf-mobile] [data-action=tipo]{--cf-neon:60,197,255;--cf-luz:#70d6ff}
[data-cf-mobile] [data-action=tempo]{--cf-neon:255,193,48;--cf-luz:#ffce63}
[data-cf-mobile] [data-action=poder]{--cf-neon:122,246,105;--cf-luz:#b0ff87}
[data-cf-mobile] [data-action=hack]{--cf-neon:48,236,202;--cf-luz:#6ffff0}
[data-cf-mobile] [data-hud=mapa]{display:flex!important;pointer-events:auto;border-radius:0;overflow:visible;z-index:30}
[data-cf-mobile] [data-hud=mapa]>[data-hud=status]{position:absolute;top:calc(100% + 4px);left:0;margin-top:0}
[data-cf-mobile] [data-hud=mapa]>div:first-child{flex:0 0 auto;width:100%!important;height:100%!important;box-sizing:border-box;border:2px solid #58d5b1!important}
[data-cf-mobile] [data-hud=velocimetro]{border-radius:50%!important;border:2px solid var(--cf-speed,#88e6fa)!important;display:flex;align-content:center;padding:8px 2px!important;min-width:0!important}
[data-hud=velocimetro] [data-n]{color:var(--cf-speed,#b4f7f6)!important}
[data-hud=velocimetro][data-estagio=aceleracao]{--cf-speed:#ffb345}
[data-hud=velocimetro][data-estagio=mach3]{--cf-speed:#c88bff}
[data-cf-mobile] [data-hud=mapa].cf-hud-oculto{display:none!important}
[data-cf-mobile] [data-pilotagem] select{max-width:100%;min-height:40px;background:#132a22;color:#fff}
[data-cf-mobile] [data-pilotagem] label{display:grid;font:12px system-ui;gap:4px}
[data-cf-mobile] .cf-b[data-hud-nome-visivel=true] .cf-rotulo{font-size:10px!important;max-height:2.2em}
`;

export const CSS_NANO=`.cf-pelotoes{position:absolute;display:flex;gap:3px;top:-8px;pointer-events:none}.cf-pelotoes i{width:12px;height:12px;border-radius:50%;background:var(--pelotao,#a5ed80);border:1px solid #0b1725;box-shadow:0 0 3px var(--pelotao);font:8px system-ui;color:#fff;text-align:center;font-style:normal}.cf-protecao .cf-cd-anel{display:block;background:conic-gradient(#57edff var(--cf-recarga),transparent 0)}`;
