import {CATALOGO,MOEDA,RECOMPENSAS_POR_SERIE} from '../../../../data/economia.js';
const inteiro=n=>Number.isSafeInteger(n)&&n>=0;
const copia=x=>JSON.parse(JSON.stringify(x));
export const novaCarteira=()=>({v:1,saldo:0,ganhos:0,gastos:0,recompensas:{},inventario:{}});
export function normalizaCarteira(v){const e=novaCarteira();if(!v||v.v!==1)return e;for(const k of ['saldo','ganhos','gastos'])if(inteiro(v[k]))e[k]=v[k];for(const k of ['recompensas','inventario'])if(v[k]&&typeof v[k]==='object'&&!Array.isArray(v[k]))for(const [id,a]of Object.entries(v[k])){if(!/^[a-zA-Z0-9:_-]{1,100}$/.test(id)||!a||!inteiro(a.valor)||!inteiro(a.em))continue;Object.defineProperty(e[k],id,{value:{valor:a.valor,em:a.em},enumerable:true,writable:true,configurable:true});}return e;}
export function valorMissao(m){if(!m||m.emBreve)return 0;const n=m.recompensas?.moedas;return inteiro(n)&&n<=1000000?n:RECOMPENSAS_POR_SERIE[m.serie]??MOEDA.padrao;}
export function recompensaMissao(estado,m,em=Date.now()){
 const e=normalizaCarteira(estado),valor=valorMissao(m);if(!m?.id||!valor||Object.hasOwn(e.recompensas,m.id))return{estado:e,credito:0};if(!inteiro(e.saldo+valor)||!inteiro(e.ganhos+valor))return{estado:e,credito:0};
 Object.defineProperty(e.recompensas,m.id,{value:{valor,em},enumerable:true,writable:true,configurable:true});e.saldo+=valor;e.ganhos+=valor;return{estado:e,credito:valor};
}
export function reconciliaCarteira(prog,missoes,em=Date.now()){
 let e=normalizaCarteira(prog.economia);for(const m of missoes)if(prog.concl?.[m.id]&&!prog.concl[m.id].debug)e=recompensaMissao(e,m,em).estado;return e;
}
export function compraItem(estado,id,em=Date.now()){
 const item=CATALOGO.find(i=>i.id===id),e=normalizaCarteira(estado),falha=erro=>({ok:false,erro,estado:e});if(!item)return falha('Este item não existe.');if(Object.hasOwn(e.inventario,id))return falha('Você já possui este item.');if(e.saldo<item.preco)return falha('Pinhões insuficientes. Complete mais missões.');if(!inteiro(e.gastos+item.preco))return falha('Não foi possível registrar esta compra.');
 e.saldo-=item.preco;e.gastos+=item.preco;e.inventario[id]={valor:item.preco,em};return{ok:true,estado:e,item:copia(item)};
}
