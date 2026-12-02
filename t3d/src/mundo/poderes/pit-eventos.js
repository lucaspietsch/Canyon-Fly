// Contrato de áudio: nenhum som provisório. Um estado contínuo por emissor.
export function criarEventosPit(M){const ouvintes=new Set(),ultimos=new Map();let continuo=null;
 function emite(nome,dados={}){const e={nome,...dados};for(const fn of ouvintes)fn(e);if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('canyonfly:pit-audio',{detail:e}));}
 function estado(canal,nome,dados={}){if(ultimos.get(canal)===nome)return;const anterior=ultimos.get(canal);if(anterior)emite(anterior+':fim');ultimos.set(canal,nome);emite(nome,dados);}
 return{emite,estado,atualiza(dados){continuo={...dados};},get continuo(){return continuo;},assina(fn){ouvintes.add(fn);return()=>ouvintes.delete(fn);},dispose(){ouvintes.clear();ultimos.clear();continuo=null;}};}
