import {U} from '../config.js';
import {suave,indiceBordas} from './bordas-perfil.js';
import {normal2} from './itaim-tracado.js';
import {fbm1,ruido2} from '../../paredoes.js';
import {RIO} from '../../visual-config.js';
export const PROFUNDIDADES_ITAIM={vertice:300,curva:500,portal:720};
export function profundidadeItaim(lat){const a=-lat;if(a<29.166)return 300*suave(29.158,29.166,a);if(a<29.183)return 300+200*suave(29.166,29.183,a);return 500+220*suave(29.183,29.208,a);}
export function zonaEcologica({ladoM,declive,distRioM=Infinity,alturaRelativaM=0}){if(declive>.9||ladoM>=0&&ladoM<14)return'paredao';if(ladoM<0)return alturaRelativaM> -70?'planalto':'encosta';return distRioM<18?'margem':ladoM<180?'pe-paredao':'fundo';}
/* RIO (Etapa 2): perfil sempre descendente; largura, fundo e margens variam por ruído em mais de uma escala.
   remanso (0..1) = trecho largo, fundo e lento · corredeira (0..1) = trecho estreito entre blocos.
   lat = distância com sinal ao eixo · fora>0 = lado de fora da curva (mais fundo); fora<0 = lado de dentro (raso, com praia). */
export function criarPerfilRio(P,altura,cfg=RIO){
 const carater=sM=>{const f=fbm1(sM/115,211,3);return{rem:suave(.08,.42,f),cor:suave(.08,.42,-f)};};
 let acc=0;const L=P.map(([x,z],i)=>{if(i)acc+=Math.hypot(x-P[i-1][0],z-P[i-1][1]);const c=carater(acc/U),[rx,rz]=normal2(P,i);return{x,z,y:altura(x,z)-.65*U,nx:0,nz:1,rx,rz,s:acc,itaim:true,k:0,peso:.12+2*c.cor+.45*(1-c.rem)};});
 /* perfil longitudinal: nunca sobe; os saltos do piso viram uma descida suave (~±250 m); depois a queda é
    redistribuída: quase plana nos remansos, concentrada nas corredeiras (degraus de poço e corredeira) */
 const media=(V,raio)=>{const A=[0];for(const v of V)A.push(A.at(-1)+v);return V.map((_,i)=>{const r=Math.min(raio,i,V.length-1-i);return(A[i+r+1]-A[i-r])/(2*r+1);});};
 if(L.length>2){const passo=L.at(-1).s/(L.length-1),raio=Math.round(cfg.suavizaPerfilM*U/passo);let Y=L.map(p=>p.y);for(let i=1;i<Y.length;i++)Y[i]=Math.min(Y[i],Y[i-1]);Y=media(media(Y,raio),raio);
  const w=media(L.map(p=>p.peso),1),mw=media(w,Math.round(170*U/passo)),D0=[0];for(let i=1;i<L.length;i++)D0.push(D0[i-1]+(w[i]/mw[i]-1));const Dm=media(D0,Math.round(120*U/passo));let ant=0;
  L.forEach((p,i)=>{const v=Math.max(ant,Math.min(L.length-1,i+D0[i]-Dm[i]));ant=v;const a=Math.floor(v),b=Math.min(L.length-1,a+1);p.y=Y[a]+(Y[b]-Y[a])*(v-a);});}
 for(let i=0;i<L.length;i++){if(i)L[i].y=Math.min(L[i].y,L[i-1].y-.0004*(L[i].s-L[i-1].s));L[i].topo=L[i].base=L[i].y;}
 /* curvatura com sinal, suavizada: 1 = curva fechada (raio ~60 m) */
 for(let i=2;i<L.length-2;i++){const a=L[i-2],b=L[i+2],ds=(b.s-a.s)||1;L[i].k=Math.max(-1,Math.min(1,(a.rx*b.rz-a.rz*b.rx)/ds*60*U));}
 for(let v=0;v<4;v++){const K=L.map(p=>p.k);for(let i=1;i<L.length-1;i++)L[i].k=(K[i-1]+2*K[i]+K[i+1])/4;}
 const I=indiceBordas([L],220*U,120*U),W=cfg.larguraM,D=cfg.profundidadeM;
 function secao(sM){const c=carater(sM),n=fbm1(sM/21,212,2);return{largura:Math.max(3.5,W.normal+(W.remanso-W.normal)*c.rem-(W.normal-W.estreito)*c.cor+n*1.9)*U,prof:(D.normal+(D.remanso-D.normal)*c.rem-(D.normal-D.corredeira)*c.cor)*(1+.25*fbm1(sM/34,213,2))*U,rem:c.rem,cor:c.cor};}
 function amostra(x,z){const q=I.proximo(x,z);if(!q)return null;const a=q.s.a,b=q.s.b,t=q.t,s=a.s+(b.s-a.s)*t,c=secao(s/U),k=a.k+(b.k-a.k)*t,lat=(x-q.x)*(a.rx+(b.rx-a.rx)*t)+(z-q.z)*(a.rz+(b.rz-a.rz)*t),fora=-Math.sign(lat)*k,praia=(cfg.praiaM[0]+(cfg.praiaM[1]-cfg.praiaM[0])*Math.max(0,-fora)+3*c.rem)*(.7+.6*(fbm1(s/U/17,lat>0?214:215,2)*.5+.5))*U;
  return{x:q.x,z:q.z,d:q.d,y:q.topo,largura:c.largura,prof:c.prof,s,lat,fora,praia,remanso:c.rem,yaw:Math.atan2(q.s.dx,q.s.dz),corredeira:c.cor>.45||Math.abs(b.y-a.y)/Math.sqrt(q.s.l2)>.03};}
 /* altura do fundo (dentro d'água) e das margens; fora do vale do rio devolve h sem mudar */
 function cava(x,z,h,ladoParede=400*U){const r=amostra(x,z);if(!r)return h;const m=r.largura*.5,sM=r.s/U;
  if(r.d<=m){const t=r.d/m,a=1+cfg.assimetria*r.fora*Math.min(1,t*1.5),f=r.prof*Math.pow(Math.max(0,1-t*t),.7)*a;let leito=r.y-Math.max(.06*U,f);
   if(cfg.ilhas&&r.largura>17*U){const il=r.remanso*suave(.12,.4,ruido2(sM/30,r.lat/U/9,216))*(1-suave(.55,.85,t))*suave(.12,.32,t);leito+=il*(f+.4*U);}
   return Math.min(leito,Math.max(h,r.y+.45*U));}
  const e=r.d-m,topoP=r.y+(.12+.4*Math.min(1,e/r.praia))*U+.12*U*ruido2(x/(4*U),z/(4*U),217);
  if(e<=r.praia)return topoP;
  /* o vale sobe do rio até o pé da parede (perfil em V aberto, irregular), em vez de um canal cortado num piso plano */
  const vao=Math.max(10*U,Math.min(190*U,e-r.praia+Math.max(0,ladoParede-15*U))),t=(e-r.praia)/vao;if(t>=1)return h;const k=Math.pow(t,1.25+.3*fbm1(sM/90,218,2)),kk=k*(1-suave(.8,1,t))+suave(.8,1,t);return topoP+(h-topoP)*kk+1.6*U*Math.sin(Math.PI*t)*fbm1((x+z*.7)/(38*U),219,2);}
 return{L,amostra,cava,indice:I,secao};}
export function corTopografia(q,rio,h,declive=0){if(!q)return null;const d=(q.topo-h)/U;if(rio&&rio.d<rio.largura*.5)return'#338f9c';if(declive>.9||q.lado>0&&q.lado<14*U)return d>500?'#55534d':'#827768';if(q.lado>0)return d>500?'#183c2a':'#264f31';return'#72804b';}
