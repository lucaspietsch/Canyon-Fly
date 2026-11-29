// Corrida em metros; integração com passo fixo e chegada interpolada entre quadros.
export function criarPareo(comprimento, {galope=15,trote=4.5,largura=11,cerca=7.9,sorteio=Math.random}={}){
  const recuo=34,raias=[-largura*.22,largura*.22],eventos=[];
  const S={t:0,fase:'largada',espera:4,vencedor:-1,pareo:0,chegadas:[null,null],s:[comprimento,comprimento],v:[0,0],cavalos:[]};
  let acumulado=0;
  function prepara(){
    S.pareo++;S.chegadas=[null,null];S.vencedor=-1;
    S.cavalos=raias.map((o,i)=>({s:comprimento,o,v:0,yaw:Math.PI,trecho:'aguarda',curva:0,vmax:galope*(.93+sorteio()*.14),fora:Math.sign(o)*(cerca+1.5),i}));
  }
  prepara();
  function passo(dt){
    S.t+=dt;
    if(S.fase==='largada'){
      S.espera-=dt;if(S.espera>0)return;
      S.fase='pareo';S.cavalos.forEach(c=>c.trecho='ida');eventos.push({tipo:'largada',pareo:S.pareo});
    }
    for(const c of S.cavalos){
      if(c.trecho==='ida'){
        const antes=c.s;c.v=Math.min(c.vmax,c.v+4.2*dt);c.s-=c.v*dt;
        if(antes>0&&c.s<=0){S.chegadas[c.i]=S.t-dt+dt*antes/(antes-c.s);c.trecho='saida';}
      }else if(c.trecho==='saida'){
        c.v=Math.max(trote,c.v-4.2*dt);c.s-=c.v*dt;
        if(c.s<=-recuo){c.s=-recuo;c.trecho='curvaChegada';c.curva=0;}
      }else if(c.trecho==='curvaChegada'||c.trecho==='curvaLargada'){
        const chegada=c.trecho==='curvaChegada',de=chegada?raias[c.i]:c.fora,ate=chegada?c.fora:raias[c.i],R=Math.abs(ate-de)/2;
        c.v=trote;c.curva=Math.min(1,c.curva+c.v*dt/(Math.PI*R));const a=c.curva*Math.PI;
        const ds=(chegada?-1:1)*R*Math.cos(a),doo=(ate-de)/2*Math.sin(a);
        c.s=(chegada?-recuo:comprimento+recuo)+(chegada?-1:1)*R*Math.sin(a);c.o=(de+ate)/2+(de-ate)/2*Math.cos(a);c.yaw=Math.atan2(doo,ds);
        if(c.curva>=1){c.trecho=chegada?'volta':'alinhar';c.s=chegada?-recuo:comprimento+recuo;c.o=ate;}
      }else if(c.trecho==='volta'){
        c.v=trote;c.s+=c.v*dt;c.yaw=0;
        if(c.s>=comprimento+recuo){c.s=comprimento+recuo;c.curva=0;c.trecho='curvaLargada';}
      }else if(c.trecho==='alinhar'){
        c.v=2;c.s=Math.max(comprimento,c.s-c.v*dt);c.yaw=Math.PI;
        if(c.s===comprimento){c.trecho='aguarda';c.v=0;}
      }
      S.s[c.i]=c.s;S.v[c.i]=c.v;
    }
    const chegados=S.chegadas.map((t,i)=>({t,i})).filter(c=>c.t!==null).sort((a,b)=>a.t-b.t);
    if(S.vencedor<0&&chegados.length){S.vencedor=chegados[0].i;eventos.push({tipo:'chegada',vencedor:S.vencedor,pareo:S.pareo});}
    if(chegados.length===2)S.fase='volta';
    if(S.fase==='volta'&&S.cavalos.every(c=>c.trecho==='aguarda')){S.fase='largada';S.espera=6;prepara();}
  }
  function tick(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    // Uma aba suspensa pausa o espetáculo; não dispara vários páreos ao retornar.
    acumulado+=Math.min(dt,.25);
    while(acumulado>=1/60){passo(1/60);acumulado-=1/60;}
  }
  return {S,tick,eventos,comprimento,recuo};
}
