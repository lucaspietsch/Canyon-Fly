// Velocidade horizontal em km/h. A altitude sozinha nunca inclina o corpo.
export function inclinacaoVooPit(kmh,{turbo=false,descendo=false,avancando=true}={}){
 if(!avancando||kmh<=40)return 0;
 const transicao=Math.max(0,Math.min(1,(kmh-40)/40));
 return (descendo?2.1:turbo?1.52:1.12)*transicao;
}
