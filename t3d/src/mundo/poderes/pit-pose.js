// Velocidade em km/h. Pairar e manobrar devagar mantêm o corpo vertical.
export function inclinacaoVooPit(kmh,{turbo=false,descendo=false}={}){
 if(kmh<=40)return 0;
 const transicao=Math.max(0,Math.min(1,(kmh-40)/40));
 return (descendo?2.1:turbo?1.52:1.12)*transicao;
}
