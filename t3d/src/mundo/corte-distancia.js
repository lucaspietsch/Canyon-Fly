import { Box3, Sphere } from "three";
import { U } from "./config.js";

/* ============================================================================================================
   CORTE POR DISTÂNCIA (Etapa 2 do plano "estabilidade e planície")
   No voo de teste, mais de 3.000 draw calls vinham de objetos pequenos (casas, vilas, gaúchos, animais, personagens)
   desenhados a quilômetros da câmera. Este módulo esconde cada objeto pequeno que está longe, sem que o sistema
   dono dele perceba:
   • o "visible" de cada candidato vira um acessor: o que os sistemas escrevem fica guardado (__cfVis) e o que o
     renderizador lê é __cfVis && !longe. Nenhum sistema perde o próprio liga/desliga.
   • limite por qualidade (baixa 1,1 km · média 1,7 km · alta 2,5 km), proporcional ao tamanho do objeto
     (um galpão some antes de um morro);
   • LOD por altitude e velocidade: voando alto ou em Mach 3 o detalhe fino (raio < 12 m) some mais cedo.
   Candidatos: filhos do grupo do cenário com raio < 600 m; grupos maiores são abertos (até 3 níveis) e seus filhos
   viram candidatos. Terreno, céu, água e horizonte (raio grande) nunca são cortados.
   A colisão do voo (pit-colisao) só considera objetos visíveis; os cortados estão sempre longe do jogador.
   ============================================================================================================ */
const LIMITE_M = { baixa: 1100, media: 1700, alta: 2500 };
const RAIO_MAX_M = 600, FINO_M = 12;
const caixa = new Box3(), esfera = new Sphere();

export function criarCorteDistancia(M){
  const qualidade = M.H.desempenho?.qualidade || "media";
  const S = { lista: [], vistos: new WeakMap(), i: 0, t: 0, tVarre: 0, cortados: 0, ativo: true, limiteM: LIMITE_M[qualidade] || 1700, fator: 1 };
  function adota(o, raio, cx, cy, cz){
    o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements;
    o.userData.__cfCorte = { r: raio, ox: cx - e[12], oy: cy - e[13], oz: cz - e[14] };
    o.__cfVis = o.visible; o.__cfLonge = false;
    Object.defineProperty(o, "visible", { configurable: true, enumerable: true, get(){ return this.__cfVis && !this.__cfLonge; }, set(v){ this.__cfVis = v; } });
    S.lista.push(o);
  }
  function solta(o){ if(o.__cfVis === undefined) return; const v = o.__cfVis; delete o.visible; o.visible = v; delete o.__cfVis; delete o.__cfLonge; delete o.userData.__cfCorte; }
  /* abre os grupos grandes e adota os filhos pequenos; nunca corta o jogador nem o que é do próprio HUD */
  function considera(o, nivel, fimMs){
    const v = S.vistos.get(o);
    if(v === "folha") return true;
    if(v === "aberto"){ if(nivel < 3) for(const c of o.children) if(!considera(c, nivel + 1, fimMs)) return false; return true; }
    if(performance.now() > fimMs) return false;                               // orçamento de 3 ms por varredura; continua na próxima
    if(o.isLight || o.isCamera || o === M.cen.ceu || /^(pit|krig)$|ceu|horizonte|oceano|nevoa|chuva|nuvem/i.test(o.name || "") || o.userData && o.userData.semCorte){ S.vistos.set(o, "folha"); return true; }
    caixa.makeEmpty(); try{ caixa.setFromObject(o); }catch(_){ S.vistos.set(o, "folha"); return true; }
    if(caixa.isEmpty()){ S.vistos.set(o, o.children.length ? "aberto" : "folha"); return considera(o, nivel, fimMs); }
    caixa.getBoundingSphere(esfera);
    if(esfera.radius > RAIO_MAX_M * U){ S.vistos.set(o, nivel < 3 && o.children.length ? "aberto" : "folha"); return considera(o, nivel, fimMs); }
    S.vistos.set(o, "folha"); adota(o, esfera.radius, esfera.center.x, esfera.center.y, esfera.center.z); return true;
  }
  function varre(){ const fim = performance.now() + 3; for(const c of M.cen.grupo.children) if(!considera(c, 0, fim)) break; }
  function tick(dt){
    if(!S.ativo) return;
    S.tVarre -= dt; if(S.tVarre <= 0){ S.tVarre = 2.5; varre(); }       // objetos novos (NPCs, vilas montadas depois) entram na lista
    const cam = M.cam.matrixWorld.elements, cx = cam[12], cy = cam[13], cz = cam[14];
    const J = M.jogador && M.jogador(), V = M.diagnostico?.S?.voo, kmh = V ? V.kmh : J ? (J.vel || 0) / U * 3.6 : 0;
    let altM = 0; try{ altM = (cy - M.cen.chao(cx, cz)) / U; }catch(_){ /* sem chão */ }
    const rapido = kmh > 1500, alto = altM > 150;
    S.fator = rapido ? .6 : alto ? .8 : 1;
    const L = S.limiteM * U * S.fator, n = S.lista.length; if(!n) return;
    /* round-robin: até 600 objetos por quadro (o corte inteiro se renova a cada poucos quadros) */
    const passo = Math.min(n, 600);
    for(let k = 0; k < passo; k++){
      if(S.i >= S.lista.length) S.i = 0;
      const o = S.lista[S.i];
      if(!o.parent){ if(o.__cfLonge) S.cortados--; S.lista.splice(S.i, 1); solta(o); continue; }       // removido da cena: sai da lista
      S.i++;
      const c = o.userData.__cfCorte, e = o.matrixWorld.elements, dx = e[12] + c.ox - cx, dy = e[13] + c.oy - cy, dz = e[14] + c.oz - cz;
      const fino = c.r < FINO_M * U, lim = (fino && (rapido || alto) ? L * .5 : L) * Math.min(1.6, .45 + c.r / (60 * U)) + c.r;
      const longe = dx * dx + dy * dy + dz * dz > lim * lim;
      if(longe !== o.__cfLonge){ o.__cfLonge = longe; S.cortados += longe ? 1 : -1; }
    }
  }
  function liga(on = true){ S.ativo = on; if(!on){ for(const o of S.lista) o.__cfLonge = false; S.cortados = 0; } }
  function desliga(){ for(const o of S.lista) solta(o); S.lista.length = 0; S.vistos = new WeakMap(); S.cortados = 0; }
  return { S, tick, liga, desliga, semCongelar: true, nome: "corte-distancia", info: () => "" };
}
