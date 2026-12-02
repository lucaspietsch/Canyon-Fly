import {U} from '../config.js';
import {suave,indiceBordas} from './bordas-perfil.js';
export const PROFUNDIDADES_ITAIM={vertice:300,curva:500,portal:720};
export function profundidadeItaim(lat){const a=-lat;if(a<29.166)return 300*suave(29.158,29.166,a);if(a<29.183)return 300+200*suave(29.166,29.183,a);return 500+220*suave(29.183,29.208,a);}
export function zonaEcologica({ladoM,declive,distRioM=Infinity,alturaRelativaM=0}){if(declive>.9||ladoM>=0&&ladoM<14)return'paredao';if(ladoM<0)return alturaRelativaM> -70?'planalto':'encosta';return distRioM<18?'margem':ladoM<180?'pe-paredao':'fundo';}
export function criarPerfilRio(P,altura){let anterior=Infinity,acc=0;const L=P.map(([x,z],i)=>{if(i)acc+=Math.hypot(x-P[i-1][0],z-P[i-1][1]);const y=Math.min(altura(x,z)-.65*U,anterior-(i?.0004*Math.hypot(x-P[i-1][0],z-P[i-1][1]):0));anterior=y;return{x,z,y,topo:y,base:y,nx:0,nz:1,s:acc,itaim:true};}),I=indiceBordas([L],220*U,120*U);
 function amostra(x,z){const q=I.proximo(x,z);if(!q)return null;const s=q.s.a.s+(q.s.b.s-q.s.a.s)*q.t,y=q.topo,largura=(8+2.5*Math.sin(s/(90*U))+1.3*Math.sin(s/(27*U)))*U,prof=(.55+.65*(.5+.5*Math.sin(s/(55*U))))*U;return{x:q.x,z:q.z,d:q.d,y,largura,prof,s,yaw:Math.atan2(q.s.dx,q.s.dz),corredeira:Math.abs(q.s.b.y-q.s.a.y)/Math.sqrt(q.s.l2)>.018};}
 function cava(x,z,h){const r=amostra(x,z);if(!r||r.d>r.largura*.5+9*U)return h;const k=suave(r.largura*.5,r.largura*.5+9*U,r.d),leito=r.y-r.prof*(1-.3*(r.d/(r.largura*.5))**2);return leito+(h-leito)*k;}
 return{L,amostra,cava,indice:I};}
export function corTopografia(q,rio,h,declive=0){if(!q)return null;const d=(q.topo-h)/U;if(rio&&rio.d<rio.largura*.5)return'#338f9c';if(declive>.9||q.lado>0&&q.lado<14*U)return d>500?'#55534d':'#827768';if(q.lado>0)return d>500?'#183c2a':'#264f31';return'#72804b';}
