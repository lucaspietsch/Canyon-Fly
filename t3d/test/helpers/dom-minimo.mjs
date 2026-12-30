/* DOM mínimo para testar menus em Node: árvore, estilo, atributos e eventos com propagação. Não calcula layout. */
class Alvo {
 constructor(){this.ouvintes=[];}
 addEventListener(t,f,o){this.ouvintes.push({t,f,c:o===true||!!o?.capture});}
 removeEventListener(t,f){this.ouvintes=this.ouvintes.filter(q=>q.t!==t||q.f!==f);}
 dispara(e){for(const q of [...this.ouvintes]){if(e.paradoJa)return;if(q.t===e.type)q.f.call(this,e);}this['on'+e.type]?.(e);}
}
export class El extends Alvo {
 constructor(tag='div'){super();this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.texto='';this.parentNode=null;
  let css='';this.style={setProperty(){},getPropertyValue:()=>'',getPropertyPriority:()=>'',removeProperty(){},get cssText(){return css;},set cssText(v){css=v;for(const p of v.split(';')){const i=p.indexOf(':');if(i>0)this[p.slice(0,i).trim().replace(/-(\w)/g,(_,c)=>c.toUpperCase())]=p.slice(i+1).trim();}}};
  const c=new Set();this.classList={add:(...n)=>n.forEach(k=>c.add(k)),remove:(...n)=>n.forEach(k=>c.delete(k)),toggle:(k,v)=>(v??!c.has(k))?c.add(k):c.delete(k),contains:k=>c.has(k)};}
 append(...l){for(let f of l){if(typeof f==='string'){const n=new El('#text');n.texto=f;f=n;}f.remove?.();f.parentNode=this;this.children.push(f);}} appendChild(f){this.append(f);return f;} add(f){this.append(f);}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(f=>f!==this);this.parentNode=null;}
 setAttribute(k,v){this.attrs[k]=String(v);} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];} hasAttribute(k){return k in this.attrs;}
 get textContent(){return this.texto+this.children.map(f=>f.textContent).join('');} set textContent(v){this.texto=String(v);this.children=[];}
 set innerHTML(v){this.textContent=v.replace(/<[^>]*>/g,'');}
 get todos(){return this.children.flatMap(f=>[f,...f.todos]);} querySelectorAll(){return[];} querySelector(){return null;}
 focus(){if(globalThis.document)document.activeElement=this;} closest(s){for(let n=this;n;n=n.parentNode)if(s.split(",").some(q=>q.trim()===n.tagName.toLowerCase()))return n;return null;} setPointerCapture(){} getBoundingClientRect(){return{left:0,top:0,width:100,height:100,right:100,bottom:100};}
}
export function evento(type,extra={}){return{type,button:0,pointerId:1,pointerType:'touch',repeat:false,defaultPrevented:false,parado:false,preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.parado=true;},stopImmediatePropagation(){this.parado=this.paradoJa=true;},...extra};}
/** dispara no elemento e sobe pela árvore, como o navegador */
export function envia(el,type,extra){const e=evento(type,{target:el,...extra});for(let n=el;n&&!e.parado;n=n.parentNode)n.dispara(e);return e;}
export const toca=el=>{for(const t of ['pointerdown','pointerup','click'])envia(el,t);};
/** instala document e window falsos; devolve { raiz, tecla(code), desfaz() } */
export function instalaDom(){
 const antes=['document','window','localStorage','parent','Option'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]),raiz=new El();raiz.raiz=true;
 const doc=new Alvo(),win=new Alvo(),mem=new Map();
 Object.assign(doc,{createElement:t=>new El(t),getElementById:()=>null,querySelector:s=>{const m=/^\[data-([\w-]+)\]$/.exec(s),k=m?.[1].replace(/-(\w)/g,(_,c)=>c.toUpperCase());return k&&raiz.todos.find(e=>k in e.dataset||e.hasAttribute("data-"+m[1]))||null;},head:new El('head'),body:raiz,documentElement:raiz,fullscreenElement:null,hidden:false,exitFullscreen(){}});
 win.dispatchEvent=e=>win.dispara(e);
 const poe=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 poe('document',doc);poe('window',win);poe('parent',win);poe('Option',class extends El{constructor(t,v){super('option');this.textContent=t;this.value=v;}});poe('localStorage',{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)});
 return{raiz,doc,win,tecla(code,extra){const e=evento('keydown',{code,key:code,target:raiz,...extra});win.dispara(e);return e;},
  /* tecla como no navegador: solta() à parte; o keypress e o clique do Enter vão para quem estiver com o foco depois do keydown */
  aperta(code,extra){const foco=()=>doc.activeElement||raiz,manda=(type,x)=>{const e=evento(type,{code,key:code,target:foco(),...x});for(const a of [win,doc])if(!e.parado)a.dispara(e);return e;};
   const k=manda('keydown',extra);if(k.defaultPrevented||code!=='Enter')return k;const q=manda('keypress',extra);if(!q.defaultPrevented&&foco().tagName==='BUTTON')envia(foco(),'click');return k;},
  solta(code){const e=evento('keyup',{code,key:code,target:doc.activeElement||raiz});for(const a of [win,doc])if(!e.parado)a.dispara(e);return e;},
  desfaz(){for(const[k,d]of antes)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}};
}
