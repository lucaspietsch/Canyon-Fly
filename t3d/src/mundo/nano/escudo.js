export const NANO_ESCUDO={formacao:.45,protecao:5,desintegracao:.45,recarga:20};
export function criarEstadoEscudo({config={},evento=()=>{}}={}){
 const C={...NANO_ESCUDO,...config},S={t:0,fase:'inativo',inicio:0,fimProtecao:0,disponivelEm:0,impactos:0};
 function ativa(){if(S.fase!=='inativo'||S.t<S.disponivelEm)return false;S.fase='formando';S.inicio=S.t;S.fimProtecao=S.t+C.formacao+C.protecao;evento('escudo:ativacao');return true;}
 function tick(dt){S.t+=Math.max(0,dt);if(S.fase==='formando'&&S.t>=S.inicio+C.formacao){S.fase='protegendo';evento('escudo:campo');}if(S.fase==='protegendo'&&S.t>=S.fimProtecao){S.fase='desintegrando';S.disponivelEm=S.fimProtecao+C.recarga;evento('escudo:desintegracao');}if(S.fase==='desintegrando'&&S.t>=S.fimProtecao+C.desintegracao)S.fase='inativo';}
 function absorve(n,meta={}){if(!protegido()||!(n>0))return false;S.impactos++;evento(n>=80?'escudo:impacto-intenso':'escudo:impacto-leve',{...meta,dano:n});return true;}
 function protegido(){return S.fase==='protegendo'&&S.t<S.fimProtecao;}
 function cancela(){if(S.fase==='inativo')return;S.fase='inativo';S.disponivelEm=Math.max(S.disponivelEm,S.t+C.recarga);evento('escudo:desintegracao');}
 return{S,C,ativa,tick,absorve,protegido,cancela,get restante(){return protegido()?Math.max(0,S.fimProtecao-S.t):0;},get recarga(){return Math.max(0,S.disponivelEm-S.t);}};
}
