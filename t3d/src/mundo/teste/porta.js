/* PORTA do modo de teste: só abre no computador de quem desenvolve e só quando pedida no endereço.
   Exige http(s), host exatamente localhost ou 127.0.0.1 e exatamente um `teste=1`. Site publicado, file:// e qualquer dúvida: fechada. */
export function modoTesteLiberado(loc){
  if(!loc || !/^https?:$/.test(String(loc.protocol))) return false;
  if(loc.hostname !== "localhost" && loc.hostname !== "127.0.0.1") return false;
  const v = new URLSearchParams(String(loc.search || "")).getAll("teste");
  return v.length === 1 && v[0] === "1";
}
