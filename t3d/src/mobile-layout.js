export const HUD_CHAVE='canyonfly:hud-mobile:v2';
export const NOVO_LAYOUT=()=>({versao:2,comuns:{},perfis:{}});
export const limita=(v,a,b)=>Math.max(a,Math.min(b,v));
export function saneiaItem(a={}){const r={};for(const [k,min,max]of [['x',0,1],['y',0,1],['tamanho',44,260],['opacidade',.2,1]])if(Number.isFinite(a[k]))r[k]=limita(a[k],min,max);for(const k of ['visivel','nome','bloqueado'])if(typeof a[k]==='boolean')r[k]=a[k];return r;}
export function saneiaLayout(a){const r=NOVO_LAYOUT();if(a?.versao!==2)return r;for(const [k,v]of Object.entries(a.comuns||{}))r.comuns[k]=saneiaItem(v);for(const [p,items]of Object.entries(a.perfis||{})){r.perfis[p]={};for(const [id,v]of Object.entries(items))r.perfis[p][id]=saneiaItem(v);}return r;}
export function ajustaRetangulo(x,y,w,h,W,H,s={}){const l=s.left||0,t=s.top||0,r=s.right||0,b=s.bottom||0;w=Math.min(w,Math.max(44,W-l-r));h=Math.min(h,Math.max(44,H-t-b));return{x:limita(x,l+w/2,W-r-w/2),y:limita(y,t+h/2,H-b-h/2),w,h};}
const cruza=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<(Math.max(a.w,a.h)+Math.max(b.w,b.h))/2+2;
// Distribuição padrão em arcos. As posições salvas substituem cada coordenada livremente.
export function planejaHud(W,H,acoes,s={}){if(acoes.some(a=>a.id==='ataques')){
 const l=s.left||0,r=s.right||0,t=s.top||0,b=s.bottom||0,portrait=H>W,scale=Math.min(1,H/480,W/880),size=Math.max(44,62*scale),big=Math.max(66,94*scale),joy=Math.min(210,Math.max(120,Math.min(H*.34,W*.29))*1.3),cx=W-r-18-big/2,cy=H-b-24-big/2,ax=W-r-18-size/2,ay=Math.max(t+122,H*.39),out={joystick:ajustaRetangulo(l+22+joy/2,H-b-24-joy/2,joy,joy,W,H,s)};
 const add=(id,x,y,n=size)=>out[id]=ajustaRetangulo(x,y,n,n,W,H,s);
 add('hiper',cx,cy,big);add('turbo',cx,cy-big/2-size/2-14);add('voo',cx-big/2-size/2-18,cy);add('forma',W-r-(H<360?116:24+size/2),t+86,size);add('ataques',ax,ay,size+10);add('pular',cx,cy,big);
 const group=acoes.filter(a=>a.ataque),fixed=acoes.filter(a=>!a.ataque&&!a.padraoOculto).map(a=>out[a.id]).filter(Boolean),ocupados=[out.joystick,...fixed,{x:l+64,y:t+64,w:112,h:112},{x:W-r-60,y:t+24,w:120,h:44}];
 for(let i=0;i<group.length;i++){const n=Math.max(44,size*.86);let melhor=null,score=Infinity;for(const rad of [88,118,150,184,220])for(let deg=-65;deg<=100;deg+=8){const theta=deg*Math.PI/180,x=ax-Math.cos(theta)*rad,y=ay-Math.sin(theta)*rad;if(x-n/2<l||x+n/2>W-r||y-n/2<t||y+n/2>H-b-16)continue;const q={x,y,w:n,h:n};if(ocupados.some(o=>Math.hypot(o.x-x,o.y-y)<(o.w+n)/2+12))continue;const sc=rad+Math.abs(deg-(-45+i*37))*.5;if(sc<score){score=sc;melhor=q;}}if(!melhor)melhor=ajustaRetangulo(ax-80-(i%2)*58,Math.max(t+100,ay-80)-Math.floor(i/2)*58,n,n,W,H,s);out[group[i].id]=melhor;ocupados.push(melhor);}
 add('subir',cx-big/2-size/2-18,cy-size-20);add('descer',cx-big/2-size*1.5-32,cy);
 return out;
 }
 const portrait=H>W,edge=16,main=acoes.find(a=>a.id==='hiper')||acoes.find(a=>a.id==='poder')||acoes[0],resto=acoes.filter(a=>a!==main).sort((a,b)=>['poder','subir','descer','pairar','voo','pular','turbo','forma','tipo','hack','tempo'].indexOf(a.id)-['poder','subir','descer','pairar','voo','pular','turbo','forma','tipo','hack','tempo'].indexOf(b.id));
 for(let k=0;k<12;k++){const escala=1-k*.015,grande=(portrait?66:76)*escala,joy=Math.min(Math.max(100,Math.min(146,H*.34,W*.31))*1.3*escala,portrait?W*.36:190),jx=(s.left||0)+edge+joy/2,jy=H-(s.bottom||0)-26-joy/2;
  for(let lift=0;lift<=128;lift+=16){const cx=W-(s.right||0)-edge-grande/2,cy=H-(s.bottom||0)-(portrait?80:edge+grande/2)-lift,items={joystick:{x:jx,y:jy,w:joy,h:joy}};if(main)items[main.id]={x:cx,y:cy,w:grande,h:grande};
   const rings=portrait?[[3,90,[0,45,90]],[4,150,[45,64,82,100]],[6,210,[52,69,86,103,120,137]]]:[[4,100,[-8,28,64,100]],[8,168,[-8,13.6,35.2,56.8,78.4,100,121,142]]];let i=0;
   for(const [cap,r,ang]of rings)for(let n=0;n<cap&&i<resto.length;n++,i++){const a=resto[i],size=Math.max(44,(portrait?44:i<4?52:46)*escala),theta=ang[n]*Math.PI/180;items[a.id]={x:cx-Math.cos(theta)*r*(portrait?1:escala),y:cy-Math.sin(theta)*r*(portrait?1:escala),w:size,h:size};}
   const R=Object.values(items),dentro=R.every(r=>r.x-r.w/2>=(s.left||0)&&r.x+r.w/2<=W-(s.right||0)&&r.y-r.h/2>=(s.top||0)+52&&r.y+r.h/2<=H-(s.bottom||0));if(i===resto.length&&dentro&&!R.some((a,i)=>R.slice(i+1).some(b=>cruza(a,b))))return items;
  }
 }
 // Telas excepcionalmente estreitas: conserva alvos de 44 px em arcos mais altos.
 const out={joystick:ajustaRetangulo(75,H-90,110,110,W,H,s)},cx=W-42;acoes.forEach((a,i)=>{const ring=Math.floor(i/4),t=(25+i%4*23)*Math.PI/180,r=68+ring*60;out[a.id]=ajustaRetangulo(cx-Math.cos(t)*r,H-100-Math.sin(t)*r,44,44,W,H,s);});return out;
}
export function direcaoAnalogica(x,y,frente){const n=Math.min(1,Math.hypot(x,y));return{forca:n<.12?0:(n-.12)/.88,yaw:frente+Math.atan2(-x,y)};}
