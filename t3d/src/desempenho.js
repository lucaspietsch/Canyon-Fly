// Preferências explícitas vencem a detecção; dados ausentes não significam PC fraco.
export function perfilDesempenho({resolucao='auto',qualidade=null,memoria=0,nucleos=0,toque=false}={}){
 const explicita=['baixa','media','alta'].includes(qualidade)?qualidade:null;
 const fraco=(memoria>0&&memoria<=4)||(nucleos>0&&nucleos<=4);
 const forte=memoria>=8&&nucleos>=8&&!toque;
 const q=explicita||(['baixa','minima'].includes(resolucao)?'baixa':resolucao==='alta'?'alta':resolucao==='media'?'media':fraco||toque&&(!memoria||memoria<=4)?'baixa':forte?'alta':'media');
 return{qualidade:q,leve:q==='baixa',antialias:q!=='baixa'&&!toque,sombras:q!=='baixa',pixelInicial:q==='baixa'?.75:q==='alta'?2:1.25};
}
