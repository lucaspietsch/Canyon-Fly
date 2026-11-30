// Consultas exatas, indexadas uma vez. Mantêm o mesmo contorno e alturas do mapa.
export function indicePoligono(pts,celula=128){
 const bins=new Map();let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [x,z]=pts[i],[xx,zz]=pts[j];x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);if(z===zz)continue;
  const e={x,z,xx,zz};for(let k=Math.floor(Math.min(z,zz)/celula);k<=Math.floor(Math.max(z,zz)/celula);k++){if(!bins.has(k))bins.set(k,[]);bins.get(k).push(e);}
 }
 return{contem(x,z){if(x<x0||x>x1||z<z0||z>z1)return false;let dentro=false;for(const e of bins.get(Math.floor(z/celula))||[])if((e.z>z)!==(e.zz>z)&&x<(e.xx-e.x)*(z-e.z)/(e.zz-e.z)+e.x)dentro=!dentro;return dentro;}};
}
export function indicePontos(pts){
 function monta(p,prof=0){if(!p.length)return null;const eixo=prof%2;p.sort((a,b)=>a[eixo]-b[eixo]);const i=p.length>>1;return{p:p[i],eixo,a:monta(p.slice(0,i),prof+1),b:monta(p.slice(i+1),prof+1)};}
 const raiz=monta(pts.slice());
 return{distancia(x,z){let melhor=Infinity;function visita(n){if(!n)return;const dx=x-n.p[0],dz=z-n.p[1];melhor=Math.min(melhor,dx*dx+dz*dz);const d=n.eixo?dz:dx;visita(d<0?n.a:n.b);if(d*d<melhor)visita(d<0?n.b:n.a);}visita(raiz);return Math.sqrt(melhor);}};
}
