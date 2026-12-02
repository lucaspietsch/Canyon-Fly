import {Group} from 'three';
/** Uma Raia suspensa, sem ticks, colisores ou hotspots ativos no mundo atual.
 * Não mantém uma segunda cena completa. O registro pertence ao lugar e é idempotente. */
export function criarCacheRaia(M,construir){
 let pronto=null,pendente=null,contexto=null,ativo=false,versao=0;
 const metricas={construcoes:0,acertos:0,bytes:0};
 function retira(a,b){for(const q of b){const i=a.indexOf(q);if(i>=0)a.splice(i,1);}}
 function registros(){return [[M.cen.colisores,contexto.cen.colisores],[M.cen.hotspots,contexto.cen.hotspots],[M.zonas.bloqueios,contexto.zonas.bloqueios],[M.vegetacao.base.excluir,contexto.vegetacao.base.excluir]];}
 function suspende(){if(!pronto||!ativo)return;for(const [a,b]of registros())retira(a,b);pronto.g.removeFromParent();ativo=false;M.vegetacao.solicitaRegeneracao();}
 function ativa(){if(!pronto)throw Error('A Raia ainda não está pronta');if(!ativo){for(const [a,b]of registros())for(const q of b)if(!a.includes(q))a.push(q);ativo=true;M.vegetacao.solicitaRegeneracao();}return pronto;}
 function limpaGrupos(){if(!contexto)return;const geos=new Set(),mats=new Set(),tex=new Set();for(const g of contexto.preparacao.grupos)g.traverse(o=>{if(o.geometry&&!o.geometry.userData.compartilhada)geos.add(o.geometry);for(const m of [].concat(o.material||[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}});for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of tex)t.dispose();}
 function limpa(){versao++;M.filaTemporal.cancelaId('raia');suspende();if(pronto)pronto.dispose();limpaGrupos();pronto=null;contexto=null;pendente=null;}
 function prepara({prioridade=false,progresso}={}){
  if(pronto){metricas.acertos++;return Promise.resolve(pronto);}
  if(pendente){if(prioridade)M.filaTemporal.prioriza('raia');return pendente;}
  const token=versao;
  contexto={...M,preparacao:{grupos:[]},cen:{...M.cen,grupo:new Group(),colisores:[],hotspots:[]},zonas:{...M.zonas,bloqueios:[]},vegetacao:{...M.vegetacao,base:{...M.vegetacao.base,excluir:[]},solicitaRegeneracao(){}}};
  // UI/controles podem nascer depois do preload da tela inicial.
  for(const k of ['ctx','ui','congelado','transicaoTemporal'])Object.defineProperty(contexto,k,{enumerable:true,get:()=>M[k]});
  const ctx=contexto;
  pendente=M.filaTemporal.adiciona(construir(ctx),{id:'raia',prioridade,progresso}).then(o=>{
   if(token!==versao){o.dispose();throw Error('Raia invalidada');}pronto=o;metricas.construcoes++;
   const geos=new Set(),textures=new Set();o.g.traverse(n=>{if(n.geometry)geos.add(n.geometry);for(const m of [].concat(n.material||[]))for(const v of Object.values(m))if(v?.isTexture)textures.add(v);});
   metricas.bytes=0;for(const g of geos){for(const a of Object.values(g.attributes))metricas.bytes+=a.array.byteLength;metricas.bytes+=g.index?.array.byteLength||0;}for(const t of textures)metricas.bytes+=(t.image?.width||0)*(t.image?.height||0)*4;
   return o;
  }).catch(e=>{if(token===versao){limpaGrupos();contexto=null;pendente=null;}throw e;});
  return pendente;
 }
 return {prepara,ativa,suspende,limpa,metricas,get pronto(){return pronto;},get ativo(){return ativo;}};
}
