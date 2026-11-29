// Percursos em unidades do mundo. Distância percorrida mantém a fila estável nas curvas.
export const modulo = (n, m) => ((n % m) + m) % m;
export function giraPara(atual, alvo, dt, rapidez = 6){
  return atual + Math.atan2(Math.sin(alvo-atual),Math.cos(alvo-atual)) * (1-Math.exp(-rapidez*dt));
}
export function criarPercurso(pontos, fechado = true){
  const pts=pontos.filter((p,i)=>!i||Math.hypot(p[0]-pontos[i-1][0],p[1]-pontos[i-1][1])>.001).map(p=>[...p]);
  if(fechado&&Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])>.001)pts.push([...pts[0]]);
  const trechos=[];let comprimento=0;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>.001){trechos.push({a,b,l,ini:comprimento});comprimento+=l;}}
  if(!trechos.length)throw Error('Percurso precisa de dois pontos distintos');
  function ponto(dist){
    const s=fechado?modulo(dist,comprimento):Math.max(0,Math.min(comprimento,dist));
    const t=trechos.find(t=>s<=t.ini+t.l)||trechos.at(-1),k=Math.max(0,Math.min(1,(s-t.ini)/t.l));
    return {x:t.a[0]+(t.b[0]-t.a[0])*k,z:t.a[1]+(t.b[1]-t.a[1])*k,yaw:Math.atan2(t.b[0]-t.a[0],t.b[1]-t.a[1])};
  }
  return {comprimento,ponto,pontos:pts};
}
export function idaEVolta(pontos, meiaLargura){
  const linha=criarPercurso(pontos,false),L=linha.comprimento,pts=[];
  const amostra=(s,lado)=>{const p=linha.ponto(s);return [p.x+Math.cos(p.yaw)*lado,p.z-Math.sin(p.yaw)*lado];};
  for(let s=0;s<L;s+=3)pts.push(amostra(s,-meiaLargura));pts.push(amostra(L,-meiaLargura));
  const fim=linha.ponto(L),inicio=linha.ponto(0);
  for(let i=1;i<=16;i++){const a=i/16*Math.PI;pts.push([fim.x-Math.cos(fim.yaw)*meiaLargura*Math.cos(a)+Math.sin(fim.yaw)*meiaLargura*Math.sin(a),fim.z+Math.sin(fim.yaw)*meiaLargura*Math.cos(a)+Math.cos(fim.yaw)*meiaLargura*Math.sin(a)]);}
  for(let s=L-3;s>0;s-=3)pts.push(amostra(s,meiaLargura));pts.push(amostra(0,meiaLargura));
  for(let i=1;i<=16;i++){const a=i/16*Math.PI;pts.push([inicio.x+Math.cos(inicio.yaw)*meiaLargura*Math.cos(a)-Math.sin(inicio.yaw)*meiaLargura*Math.sin(a),inicio.z-Math.sin(inicio.yaw)*meiaLargura*Math.cos(a)-Math.cos(inicio.yaw)*meiaLargura*Math.sin(a)]);}
  return criarPercurso(pts);
}
