import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, NormalBlending, Points, PointsMaterial, Quaternion, RingGeometry, Vector3 } from "three";
import { ARMADURA_PIT } from "../../visual-config.js";
import { U } from "../config.js";
import { aponta } from "./corpo-rig.js";
import { GRUPOS } from "./armadura-pit.js";

/* TRANSFORMAÇÃO DO PIT: uma máquina de estados (humano → montando → armado → desmontando → humano) e UMA linha do tempo.
   Nada é trocado atrás de clarão: a roupa se desfaz a partir do peito enquanto a malha cresce no lugar, e cada fragmento que chega
   É a placa da armadura (o mesmo osso, a mesma malha), que termina exatamente na posição dela.
   Regras de segurança: no ar usa a versão curta; dano acelera até o fim; J/T de novo durante a cena pula para o final; o estado final é sempre completo. */

/* tempos da versão completa, em segundos */
export const ROTEIRO = {
  total: 3.7, preparo: [0, .60], traje: [.42, 1.35], casco: [1.75, 2.10], voo: .95,
  encaixe: [1.22, 1.44, 1.66, 1.82, 2.00, 2.16, 2.30, 2.46, 2.62],   // instante em que cada grupo trava: pés, pernas, quadril, tronco, costas, ombros, braços, mãos, capacete
  espalha: .15,                                                     // atraso entre as placas de um mesmo grupo
  fusao: [2.92, 3.24], visor: 3.22, pulso: 3.30,
  volta: { total: 1.5, placas: .62, voo: .80, traje: [.45, 1.25] }
};
export const CHAVE_MODO = "canyonfly:transformacao:v1", MODOS = { auto: "Automática (completa e depois curta)", completa: "Sempre completa", curta: "Sempre curta", nenhuma: "Sem animação" };
export const leModo = () => { try{ const m = localStorage.getItem(CHAVE_MODO); return MODOS[m] ? m : "auto"; }catch(_){ return "auto"; } };
export const gravaModo = (m) => { try{ localStorage.setItem(CHAVE_MODO, m); }catch(_){} };
const L = MathUtils.clamp, faixa = (t, [a, b]) => { const k = L((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, sorte = (n) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };

/** instante em que a placa i trava (versão completa) — função pura, usada também nos testes */
export function instantes(placas){ const n = {}, tot = {}; for(const p of placas) tot[p.grupo] = (tot[p.grupo] || 0) + 1;
  return placas.map(p => { const i = n[p.grupo] = (n[p.grupo] ?? -1) + 1, c = p.grupo === 8 ? ({ elmo: 0, crista: .35, orelha: .45, viseira: .8, queixo: 1.5 })[p.nome.replace(/^P_|_[LRC]$/g, "")] ?? 0 : i / Math.max(1, tot[p.grupo] - 1); return ROTEIRO.encaixe[p.grupo] + c * ROTEIRO.espalha; }); }
/** qual versão usar */
export function escolheVersao({ modo = "auto", noAr = false, desdeCompleta = Infinity } = {}){ if(modo === "nenhuma") return "nenhuma"; if(noAr || modo === "curta") return "curta"; if(modo === "completa") return "completa"; return desdeCompleta > ARMADURA_PIT.transformacao.repeteS ? "completa" : "curta"; }

const v = new Vector3(), v2 = new Vector3(), q = new Quaternion(), qa = new Quaternion(), P0 = new Vector3(), P1 = new Vector3(), H = new Vector3();

export function criarTransformacaoPit(M, R){
  const A = R.arm, UU = A.U, C = ARMADURA_PIT.transformacao, travas = instantes(A.placas), T = { estado: "humano", t: 0, vel: 1, versao: "completa", ultimaCompleta: -Infinity, relogio: 0, feitos: new Set(), pose: 0, poder: 0, arco: 0, zoom: 0, tremor: 0, capim: 0 };
  const baque = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 };
  const som = (nome, d = {}) => M.poderes?.pit?.mobilidade?.eventos?.emite?.("transformacao:" + nome, { t: +T.t.toFixed(3), versao: T.versao, ...d });     // pontos de sincronização do som
  const uma = (id, f) => { if(T.feitos.has(id)) return; T.feitos.add(id); f(); };

  /* rota de cada placa (metros, no espaço do avatar) */
  const rotas = A.placas.map((p, i) => { const lado = /_L$/.test(p.nome) ? 1 : /_R$/.test(p.nome) ? -1 : (sorte(i) > .5 ? .35 : -.35), ang = (sorte(i + 5) - .5) * 2.6 + (p.grupo === 4 || p.nome === "P_mochila_C" ? Math.PI : 0) + lado * .9, d = 4 + sorte(i + 9) * 3.2;
    return { ini: new Vector3(Math.sin(ang) * d, .4 + sorte(i + 17) * 3.4, Math.cos(ang) * d), curva: new Vector3(Math.cos(ang) * (sorte(i + 23) - .5) * 5, 1.2 + sorte(i + 31) * 1.8, -Math.sin(ang) * (sorte(i + 23) - .5) * 5), eixo: new Vector3(sorte(i + 41) - .5, sorte(i + 43) - .5, sorte(i + 47) - .5).normalize(), voltas: (1.2 + sorte(i + 53) * 1.6) * Math.PI * 2 * (sorte(i + 59) > .5 ? 1 : -1), rastro: [] }; });

  /* ---------- efeitos (um conjunto só, reaproveitado) ---------- */
  const G = M.cen.grupo, cor = new Color(ARMADURA_PIT.corLuz), SEG = 5, nR = A.placas.length * SEG, rp = new Float32Array(nR * 6), rc = new Float32Array(nR * 6), rg = new BufferGeometry(); rg.setAttribute("position", new BufferAttribute(rp, 3)); rg.setAttribute("color", new BufferAttribute(rc, 3));
  const rastro = new LineSegments(rg, new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .75, blending: AdditiveBlending, depthWrite: false })); rastro.frustumCulled = false; rastro.visible = false; rastro.name = "pit-transformacao-rastro"; G.add(rastro);
  const macia = (() => { if(typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.45, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new CanvasTexture(c); })();
  function pontos(n, c, tam, mistura, op){ const pos = new Float32Array(n * 3).fill(-1e5), g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3)); const m = new Points(g, new PointsMaterial({ map: macia, color: c, size: tam * U, transparent: true, opacity: op, blending: mistura, depthWrite: false })); m.frustumCulled = false; m.visible = false; G.add(m); return { m, pos, n, prox: 0, vel: new Float32Array(n * 3), vida: new Float32Array(n) }; }
  const po = pontos(110, 0xa39478, .42, NormalBlending, .34), fa = pontos(120, ARMADURA_PIT.corLuz, .06, AdditiveBlending, 1);
  const solta = (S, x, y, z, vx, vy, vz, vida) => { const i = S.prox = (S.prox + 1) % S.n; S.pos.set([x, y, z], i * 3); S.vel.set([vx * U, vy * U, vz * U], i * 3); S.vida[i] = vida; S.m.visible = true; };
  const anda = (S, dt, g, arr) => { if(!S.m.visible) return; let vivos = 0; for(let i = 0; i < S.n; i++){ if(S.vida[i] <= 0) continue; S.vida[i] -= dt; const k = i * 3; if(S.vida[i] <= 0){ S.pos[k + 1] = -1e5; continue; } vivos++; S.vel[k + 1] -= g * U * dt; const f = Math.exp(-dt * arr); for(let j = 0; j < 3; j++){ S.vel[k + j] *= f; S.pos[k + j] += S.vel[k + j] * dt; } } S.m.geometry.attributes.position.needsUpdate = true; S.m.visible = vivos > 0; };
  const anel = new Mesh(new RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })); anel.visible = false; G.add(anel); let tAnel = 9;
  const pe = () => R.AV.av.getWorldPosition(v2);
  function poeira(forca){ const p = pe(); if(T.noAr) return; const chao = M.cen.chao ? M.cen.chao(p.x, p.z, p.y + 2 * U) : p.y; for(let i = 0; i < 50 * C.particulas * forca; i++){ const a = Math.random() * 6.283, r = .25 + Math.random() * .3, s = (2 + Math.random() * 3.5) * forca; solta(po, p.x + Math.sin(a) * r * U, chao + .06 * U, p.z + Math.cos(a) * r * U, Math.sin(a) * s, .5 + Math.random() * .9, Math.cos(a) * s, .7 + Math.random() * .7); } }
  function fagulhas(x, y, z, n){ for(let i = 0; i < n * C.particulas; i++) solta(fa, x, y, z, (Math.random() - .5) * 3, (Math.random() - .2) * 2.4, (Math.random() - .5) * 3, .18 + Math.random() * .3); }

  /* ---------- placas ---------- */
  function poePlaca(i, u, dist){                                  // u: 0 = lá longe … 1 = travada
    const p = A.placas[i], r = rotas[i]; if(u >= 1){ A.placa(p, 1); return; } if(u <= 0){ A.placa(p, 0, v.set(0, 0, 0), q.identity(), 0); r.rastro.length = 0; return; }
    P0.copy(r.ini).multiplyScalar(dist); H.copy(r.ini).setY(r.ini.y * .25).normalize().multiplyScalar(.085);
    if(u < .80){ const w = 1 - Math.pow(1 - u / .80, 2.6); P1.copy(P0).multiplyScalar(.5).addScaledVector(r.curva, dist); v.set(0, 0, 0).addScaledVector(P0, (1 - w) ** 2).addScaledVector(P1, 2 * w * (1 - w)).addScaledVector(H, w * w); q.setFromAxisAngle(r.eixo, r.voltas * (1 - w) ** 1.5); A.placa(p, 0, v, q, Math.min(1, u * 9)); }
    else { const s = (u - .80) / .20, k = s < .72 ? 1 - (s / .72) ** 2 : -.06 * Math.sin((s - .72) / .28 * Math.PI); A.placa(p, 0, v.copy(H).multiplyScalar(k), q.identity(), 1); }     // alinha, encaixa com um pequeno impacto e trava
  }
  function rastros(ativo){ rastro.visible = ativo; if(!ativo) return; let n = 0; A.placas.forEach((p, i) => { const r = rotas[i]; if(!r.voando){ r.rastro.length = 0; return; } r.rastro.unshift(p.osso.getWorldPosition(new Vector3())); if(r.rastro.length > SEG + 1) r.rastro.pop();
      for(let k = 0; k + 1 < r.rastro.length; k++){ const a = r.rastro[k], b = r.rastro[k + 1], fa2 = .55 * (1 - k / SEG), fb = .55 * (1 - (k + 1) / SEG); rp.set([a.x, a.y, a.z, b.x, b.y, b.z], n * 6); rc.set([cor.r * fa2, cor.g * fa2, cor.b * fa2, cor.r * fb, cor.g * fb, cor.b * fb], n * 6); n++; } }); rg.setDrawRange(0, n * 2); rg.attributes.position.needsUpdate = rg.attributes.color.needsUpdate = true; }

  /* ---------- começo, fim e atalhos ---------- */
  function comeca(estado, versao){ T.estado = estado; T.versao = versao; T.t = 0; T.feitos.clear(); T.vel = versao === "curta" ? (estado === "montando" ? ROTEIRO.total : ROTEIRO.volta.total) / C.curtaS : 1; T.dist = versao === "curta" ? .38 : 1; if(estado === "montando" && versao === "completa") T.ultimaCompleta = T.relogio; A.visivel = true; A.inteira = false; rotas.forEach(r => { r.rastro.length = 0; r.voando = false; }); }
  function conclui(armado){ T.estado = armado ? "armado" : "humano"; T.t = 0; armado ? A.montada() : A.solta(); A.aparelho(armado); rastros(false); som(armado ? "completa" : "encerrada"); }
  /** o jogo diz se o Pit deve estar armado; a cena certa começa sozinha */
  function pede(armado, noAr){ T.noAr = noAr; if(armado && (T.estado === "humano" || T.estado === "desmontando")){ const ver = escolheVersao({ modo: leModo(), noAr, desdeCompleta: T.relogio - T.ultimaCompleta }); if(ver === "nenhuma") return conclui(true); comeca("montando", ver); som("preparacao"); }
    else if(!armado && (T.estado === "armado" || T.estado === "montando")){ if(leModo() === "nenhuma") return conclui(false); comeca("desmontando", noAr ? "curta" : "completa"); A.aparelho(false); som("reversao"); } }
  function corta(armado){ T.pose = T.poder = T.arco = T.zoom = 0; for(const k in baque) baque[k] = 0; if((T.estado === "armado") !== armado || emCena()) { T.estado = armado ? "armado" : "humano"; armado ? A.montada() : A.solta(); A.aparelho(armado); rastros(false); } }
  const emCena = () => T.estado === "montando" || T.estado === "desmontando";
  /** J/T durante a cena: vai direto ao fim */
  function pula(){ if(!emCena()) return false; const armado = T.estado === "montando"; som("pulada"); if(armado) fagulhas(pe().x, pe().y + 1.2 * U, pe().z, 14); conclui(armado); return true; }
  function dano(){ if(emCena()) T.vel = Math.max(T.vel, C.danoVel); }

  function montando(t){
    UU.uTraje.value = UU.uDespe.value = faixa(t, ROTEIRO.traje); UU.uCasco.value = faixa(t, ROTEIRO.casco); A.base = 1; UU.uPeito.value = faixa(t, [.08, .55]) * (1 - faixa(t, [1.7, 2.0])) * (1 + .15 * Math.sin(t * 22)); UU.uAcende.value = .02 + .16 * faixa(t, [.05, .5]) + 1.05 * faixa(t, ROTEIRO.fusao);
    UU.uOnda.value = t > ROTEIRO.fusao[0] ? (t - ROTEIRO.fusao[0]) / (ROTEIRO.fusao[1] - ROTEIRO.fusao[0]) * 1.15 : -1; UU.uSolda.value = Math.exp(-(((t - ROTEIRO.fusao[0] - .10) / .10) ** 2)) * .8;
    uma("po", () => poeira(.8)); if(t > ROTEIRO.encaixe[0] - ROTEIRO.voo) uma("chegada", () => som("chegada"));
    A.placas.forEach((p, i) => { const u = (t - (travas[i] - ROTEIRO.voo)) / ROTEIRO.voo; rotas[i].voando = u > 0 && u < .8; poePlaca(i, u, T.dist);
      if(u >= 1) uma("p" + i, () => { p.osso.getWorldPosition(v); fagulhas(v.x, v.y, v.z, 3); const f = T.versao === "curta" ? .3 : 1; baque.vx += (sorte(i + 3) - .5) * 1.1 * f; baque.vz += (/_L$/.test(p.nome) ? -1 : /_R$/.test(p.nome) ? 1 : 0) * .42 * f; baque.vy -= .10 * f; }); });
    ROTEIRO.encaixe.forEach((e, g) => { if(t >= e) uma("g" + g, () => som("encaixe", { grupo: GRUPOS[g], ordem: g })); });
    if(t >= travas[A.placas.findIndex(p => p.nome === "P_queixo_C")]) UU.uCabeca.value = 1; else UU.uCabeca.value = 0;
    if(t >= ROTEIRO.fusao[0]) uma("fusao", () => som("fusao")); UU.uVisor.value = t < ROTEIRO.visor ? 0 : 1 + 2.2 * Math.exp(-(t - ROTEIRO.visor) * 7);
    if(t >= ROTEIRO.pulso) uma("pulso", () => { som("pulso"); T.tremor = T.versao === "completa" ? 1 : .25; poeira(1.25); if(!T.noAr){ const p = pe(); anel.position.set(p.x, (M.cen.chao ? M.cen.chao(p.x, p.z, p.y + 2 * U) : p.y) + .08 * U, p.z); tAnel = 0; } });
    T.capim = faixa(t, [.05, .45]) * (1 - faixa(t, [2.6, 3.2])) * .8 + 2.6 * Math.max(0, 1 - Math.abs(t - ROTEIRO.pulso - .12) / .35);
    const cheia = T.versao === "completa" ? 1 : .35; T.pose = faixa(t, ROTEIRO.preparo) * (1 - faixa(t, [2.75, 3.15])) * cheia; T.poder = faixa(t, [2.85, 3.25]) * cheia;
    if(t >= ROTEIRO.total) conclui(true);
  }
  function desmontando(t){ const V = ROTEIRO.volta, n = A.placas.length; UU.uVisor.value = 1 - faixa(t, [0, .2]); UU.uPeito.value = faixa(t, [.4, .7]) * (1 - faixa(t, [1.0, 1.45])); UU.uCabeca.value = t > .06 ? 0 : 1; UU.uCasco.value = 1 - faixa(t, [.35, .8]); UU.uTraje.value = UU.uDespe.value = 1 - faixa(t, V.traje); UU.uAcende.value = 1.2 * (1 - faixa(t, [.1, .7])); UU.uOnda.value = -1; UU.uSolda.value = .5 * Math.exp(-(((t - .06) / .06) ** 2));
    A.placas.forEach((p, i) => { const s = (8 - p.grupo) / 8 * V.placas + (i / n) * .06, u = (t - s) / V.voo; rotas[i].voando = u > .05 && u < 1; poePlaca(i, u <= 0 ? 1 : u >= 1 ? 0 : .8 * (1 - Math.pow(u, 1.25)), T.dist * .75); if(u > 0) uma("s" + i, () => { p.osso.getWorldPosition(v); fagulhas(v.x, v.y, v.z, 1); }); });
    T.pose = .45 * faixa(t, [0, .25]) * (1 - faixa(t, [.8, 1.4])); T.poder = 0; T.capim = .5 * T.pose; if(t >= V.total) conclui(false); }

  function tick(dt){
    T.relogio += dt; if(emCena()){ T.t += dt * T.vel; T.estado === "montando" ? montando(T.t) : desmontando(T.t); rastros(emCena()); } else { const k = Math.exp(-dt * 5); T.pose *= k; T.poder *= k; T.capim *= k; }
    anda(po, dt, .8, 2.6); anda(fa, dt, 5, 1.5);
    if(tAnel < .7){ tAnel += dt; const k = tAnel / .7; anel.visible = k < 1; anel.scale.setScalar((.4 + 6 * (1 - (1 - k) ** 2)) * U); anel.material.opacity = .85 * (1 - k); }
    for(const [e, w] of [["x", "vx"], ["z", "vz"], ["y", "vy"]]){ baque[w] += (-90 * baque[e] - 11 * baque[w]) * dt; baque[e] = L(baque[e] + baque[w] * dt, -.14, .14); }
    const cena = T.estado === "montando" && T.versao === "completa" && !T.noAr; if(cena){ const a = faixa(T.t, [.05, 3.3]); T.arco = C.arco * a; T.zoom = faixa(T.t, [0, .7]) * (1 - .25 * faixa(T.t, [3.0, 3.5])); } else { T.arco *= Math.exp(-dt * 2.4); T.zoom *= Math.exp(-dt * 2.4); if(Math.abs(T.arco) < .002) T.arco = 0; }
    T.tremor *= Math.exp(-dt * 5.5); M.empurraCapim = T.capim;
  }

  /** o corpo: pés firmes, braços abertos, peito erguido, reação a cada encaixe e pose de força (por cima da animação) */
  function pose(parado){ const O = R.ossos, w = T.pose, f = T.poder; if(w + f < .004 && Math.abs(baque.x) + Math.abs(baque.z) + Math.abs(baque.y) < .001) return; R.AV.av.getWorldQuaternion(qa); const dir = (x, y, z) => v.set(x, y, z).applyQuaternion(qa);
    if(O.quadril) O.quadril.position.y += (-.045 * (w + f) * parado + baque.y * .25);
    O.coluna?.rotateX(-.07 * w - .05 * f + baque.x * .5); O.peito?.rotateX(-.13 * w - .08 * f + baque.x); O.peito?.rotateZ(baque.z); O.cabeca?.rotateX(-.20 * w + .04 * f - baque.x * .6); R.modelo.updateMatrixWorld(true);
    for(const [l, s] of [["E", 1], ["D", -1]]){
      if(parado > .01){ aponta(O["coxa" + l], O["joelho" + l], dir(s * .20, -1, .10), Math.min(1, w + f) * parado); aponta(O["joelho" + l], O["pe" + l], dir(s * .08, -1, -.08), Math.min(1, w + f) * parado); }
      if(w > .003){ aponta(O["braco" + l], O["ante" + l], dir(s * .82, -.52, -.12), w); aponta(O["ante" + l], O["mao" + l], dir(s * .78, -.30, .42), w); }
      if(f > .003){ aponta(O["braco" + l], O["ante" + l], dir(s * .46, -.86, -.20), f); aponta(O["ante" + l], O["mao" + l], dir(s * .16, -.84, .46), f); } } }

  /** câmera: arco lento em volta do Pit e um leve tremor no pulso final (o controle da câmera continua do jogador) */
  function camera(cam, alvo){ if(!T.arco && T.tremor < .01) return; if(T.arco){ v.copy(cam.position).sub(alvo); const a = T.arco, x = v.x * Math.cos(a) + v.z * Math.sin(a), z = -v.x * Math.sin(a) + v.z * Math.cos(a); v.set(x, v.y * (1 - .35 * T.zoom), z).multiplyScalar(1 - C.aproxima * T.zoom); cam.position.copy(alvo).add(v); const ch = M.cen.chao?.(cam.position.x, cam.position.z, cam.position.y + U); if(Number.isFinite(ch)) cam.position.y = Math.max(cam.position.y, ch + .35 * U); }
    if(T.tremor > .01){ const t = T.relogio * 47, k = T.tremor * C.tremorM * U; cam.position.x += Math.sin(t) * k; cam.position.y += Math.sin(t * 1.37 + 1) * k; } if(T.arco || T.tremor > .01) cam.lookAt(alvo.x, alvo.y - .35 * U * T.zoom, alvo.z); }
  return { T, tick, pede, corta, pula, dano, pose, camera, emCena, rotas, travas };
}
