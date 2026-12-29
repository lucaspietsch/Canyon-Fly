import { AnimationMixer, LoopOnce, LoopRepeat, Box3, Vector3, Vector4, Quaternion, Euler, MathUtils, MeshPhysicalMaterial, Color } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { U } from "../config.js";
import { clone as clonaEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { PERSONAGENS_GLB, ANIM_GLB, ARMADURA_PIT, ROSTO_PIT } from "../../visual-config.js";
import { bracosDoRig, pernasDoRig, troncoDoRig, pesoGesto } from "./corpo-rig.js";
import { criarTransformacaoPit } from "./transformacao-pit.js";
import { ehRosto, materialRosto, luzDoRosto, criarRosto } from "./rosto-pit.js";
import { criarArmaduraPit, preparaMaterial, uniformesPit } from "./armadura-pit.js";

/* ============================================================================================================
   ETAPA 4 (plano cinema) — PERSONAGENS COM ESQUELETO (GLB)
   Sincero: gente realista não se faz com cilindros e esferas em código. Este módulo é o caminho para modelos de
   verdade (glTF 2.0 binário com esqueleto e animações, ver docs/PERSONAGENS-GLB.md). Enquanto o arquivo de um
   personagem não existir, NADA muda: ele continua com o boneco atual (missões, poderes, transformações e saves iguais).
   Com o arquivo em src/visual-config.js → PERSONAGENS_GLB:
   • o modelo é preso ao mesmo objeto do boneco (física, colisão e câmera não mudam) e o corpo antigo é escondido;
   • animações por estado (parado, andar, correr, pulo, queda, pouso, voo) com transição suave e velocidade dos
     passos casada com a velocidade real (sem pé deslizando);
   • camadas procedurais por cima: respiração (mais rápida depois de correr), cabeça acompanhando a câmera,
     IK de duas articulações nas pernas (pé assenta em degrau e rampa, quadril desce) e ossos de roupa/cabelo
     com mola reagindo ao vento do jogo e ao movimento;
   • materiais pelo nome: pele (brilho avermelhado de pele, especular baixo), olhos (córnea com verniz), cabelo
     (anisotropia + alpha hash para mechas em cartões), tecido (sheen de fibra), resto mantém o PBR do arquivo;
   • LOD pelo nome da malha (_LOD1, _LOD2) e sombras ligadas.
   Formatos: .glb (com ou sem compressão Meshopt). FBX não entra no jogo: converta para GLB (o FBX pesa mais, carrega
   devagar no celular e o carregador do three é incompleto para materiais).
   ============================================================================================================ */

const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), q1 = new Quaternion(), q2 = new Quaternion();
const NOMES = {                                                    // ossos procurados (Mixamo, Blender/Rigify e nomes genéricos)
  quadril: /^(mixamorig:?)?hips$|^pelvis$|^root_?hips$/i, coluna: /^(mixamorig:?)?spine$|^spine_?01$/i, peito: /^(mixamorig:?)?spine2$|^spine_?03$|^chest$/i,
  pescoco: /^(mixamorig:?)?neck$|^neck_?01$/i, cabeca: /^(mixamorig:?)?head$/i,
  coxaE: /^(mixamorig:?)?leftupleg$|^thigh_l$|^upperleg\.l$/i, joelhoE: /^(mixamorig:?)?leftleg$|^calf_l$|^lowerleg\.l$/i, peE: /^(mixamorig:?)?leftfoot$|^foot_l$|^foot\.l$/i,
  coxaD: /^(mixamorig:?)?rightupleg$|^thigh_r$|^upperleg\.r$/i, joelhoD: /^(mixamorig:?)?rightleg$|^calf_r$|^lowerleg\.r$/i, peD: /^(mixamorig:?)?rightfoot$|^foot_r$|^foot\.r$/i,
  bracoE: /^(mixamorig:?)?leftarm$|^upperarm_l$/i, anteE: /^(mixamorig:?)?leftforearm$|^lowerarm_l$/i, maoE: /^(mixamorig:?)?lefthand$|^hand_l$/i,
  bracoD: /^(mixamorig:?)?rightarm$|^upperarm_r$/i, anteD: /^(mixamorig:?)?rightforearm$|^lowerarm_r$/i, maoD: /^(mixamorig:?)?righthand$|^hand_r$/i
};
const MOLA = /cloth|tecido|saia|skirt|capa|cape|poncho|cabelo|hair|rabo|tail|alca|strap|lenco|scarf/i;

/** ossos-chave e ossos de mola de uma cena (exportado para os testes) */
export function achaOssos(cena){
  const ossos = {}, molas = [];
  cena.traverse(o => { if(!o.isBone) return; for(const [k2, re] of Object.entries(NOMES)) if(!ossos[k2] && re.test(o.name)) ossos[k2] = o; if(MOLA.test(o.name) && o.parent?.isBone) molas.push({ o, q0: o.quaternion.clone(), ang: new Vector3(), vel: new Vector3() }); });
  return { ossos, molas };
}
/** estado do jogo → clipe do GLB (nome exato primeiro, depois "contém" sem roubar o nome exato de outro estado) */
export function mapaClipes(animacoes){
  const nm = (c) => c.name.toLowerCase().replace(/^.*\|/, ""), r = {};
  for(const [estado, nomes] of Object.entries(ANIM_GLB.clipes)){
    const c = animacoes.find(a => nomes.includes(nm(a))) || animacoes.find(a => nomes.some(n => nm(a).includes(n)) && !Object.entries(ANIM_GLB.clipes).some(([e2, l2]) => e2 !== estado && l2.includes(nm(a))));
    if(c) r[estado] = c;
  }
  return r;
}

/* o relevo fino já vem no arquivo: o detalhe PBR genérico é preso ao mundo e deslizaria sobre o corpo em movimento */
function materialCinema(m){ const r = acabamento(m); r.userData = { ...r.userData, semDetalhe: true }; return r; }
function acabamento(m){
  const n = (m.name || "").toLowerCase(); if(!m.isMeshStandardMaterial) return m; if(ehRosto(m)) return materialRosto(m);
  const base = { map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, aoMap: m.aoMap, color: m.color, roughness: m.roughness, metalness: m.metalness, alphaMap: m.alphaMap, transparent: m.transparent, opacity: m.opacity, side: m.side, name: m.name, vertexColors: m.vertexColors };
  if(/pele|skin|rosto|face|corpo_pele|body_skin/.test(n)) return new MeshPhysicalMaterial({ ...base, roughness: Math.max(.45, m.roughness), metalness: 0, sheen: .35, sheenRoughness: .6, sheenColor: new Color(.75, .32, .24), specularIntensity: .45 });
  if(/olho|eye|cornea|iris/.test(n)) return new MeshPhysicalMaterial({ ...base, roughness: .15, metalness: 0, clearcoat: 1, clearcoatRoughness: .03 });
  if(/cabelo|hair|barba|beard|sobrancelha|brow|cilio|lash/.test(n)) return new MeshPhysicalMaterial({ ...base, roughness: .38, metalness: 0, anisotropy: .85, sheen: .4, sheenRoughness: .35, alphaHash: !!(m.map || m.alphaMap), transparent: false, side: 2 });
  if(/roupa|tecido|cloth|camisa|shirt|calca|pants|jeans|jaqueta|jacket|poncho|la\b|wool|algodao|cotton/.test(n)) return new MeshPhysicalMaterial({ ...base, roughness: Math.max(.75, m.roughness), metalness: 0, sheen: .6, sheenRoughness: .8, sheenColor: m.vertexColors ? new Color(.05, .06, .055) : m.color.clone().multiplyScalar(.6) });
  return m;
}

/* IK analítico de duas articulações: gira coxa e joelho para o tornozelo chegar em `alvo` (mundo), mantendo o plano do joelho */
function ik2(coxa, joelho, pe, alvo){
  const A = coxa.getWorldPosition(v1), B = joelho.getWorldPosition(v2), C = pe.getWorldPosition(v3);
  const a = A.distanceTo(B), b = B.distanceTo(C), c = MathUtils.clamp(A.distanceTo(alvo), Math.abs(a - b) + 1e-4, a + b - 1e-4);
  const angAtual = Math.acos(MathUtils.clamp(v4.copy(A).sub(B).normalize().dot(C.clone().sub(B).normalize()), -1, 1));
  const angAlvo = Math.acos(MathUtils.clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1));
  const eixo = v4.copy(B).sub(A).cross(C.clone().sub(B)); if(eixo.lengthSq() < 1e-10) eixo.set(1, 0, 0); eixo.normalize();
  giraMundo(joelho, eixo, angAtual - angAlvo);
  coxa.updateMatrixWorld(true);
  const C2 = pe.getWorldPosition(new Vector3()), A2 = coxa.getWorldPosition(new Vector3());
  q1.setFromUnitVectors(C2.sub(A2).normalize(), alvo.clone().sub(A2).normalize());
  giraMundoQ(coxa, q1); coxa.updateMatrixWorld(true);
}
function giraMundo(osso, eixo, ang){ giraMundoQ(osso, q1.setFromAxisAngle(eixo, ang)); }
function giraMundoQ(osso, qMundo){
  const pai = osso.parent.getWorldQuaternion(q2), mundo = osso.getWorldQuaternion(new Quaternion());
  osso.quaternion.copy(pai.clone().invert().multiply(qMundo).multiply(mundo)); osso.updateMatrixWorld(true);
}

/* JATOS DAS MÃOS: nasceram presos às mãos do boneco antigo, que não coincidem com as do corpo novo. Depois da pose, cada jato vai
   para a palma da mão que aparece. Ordem das peças (pit-voo.js): bota D, bota E, mão D, mão E. */
const PALMA = .3, _mao = new Vector3(), _ante = new Vector3();         // do punho até a palma, em fração do antebraço
export function prendeJatos(ossos, jatos){
  const P = jatos?.peças; if(!P) return;
  for(const [i, mao, ante] of [[2, ossos.maoD, ossos.anteD], [3, ossos.maoE, ossos.anteE]]){ const g = P[i]?.g; if(!g?.parent || !mao || !ante) continue;
    mao.updateWorldMatrix(true, false); g.parent.updateWorldMatrix(true, false); mao.getWorldPosition(_mao); ante.getWorldPosition(_ante);
    g.position.copy(g.parent.worldToLocal(_mao.add(_ante.subVectors(_mao, _ante).multiplyScalar(PALMA)))); }
}

export function criarAvatarGLB(M){
  const S = { ativos: {}, carregando: {}, prontos: {}, erros: {}, loader: null, extras: new Map() };    // extras: outros corpos do mesmo personagem (Pit do Dia 1), um por boneco
  const loader = () => S.loader || (S.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder));
  const avatarAtual = () => { const am = M.H?.andarMod; const A = am?.avatar ? am.avatar() : M.ctx?.avatar?.(); return A || null; };

  function carrega(id){
    const cfg = PERSONAGENS_GLB[id]; if(!cfg || S.ativos[id] || S.erros[id]) return null; if(S.carregando[id]) return S.carregando[id];
    S.carregando[id] = new Promise((ok) => loader().load(cfg.arquivo, (g) => { S.prontos[id] = g; ok(g); }, undefined, (e) => { S.erros[id] = String(e?.message || e); M.registraErro?.("glb:" + id, e); ok(null); }));
    return S.carregando[id];
  }

  function monta(id, g, AV, extra = false){
    const cfg = PERSONAGENS_GLB[id], modelo = clonaEsqueleto(g.scene);     // sempre uma cópia: o arquivo original fica intacto (escala e pose) para o próximo corpo
    modelo.updateMatrixWorld(true);
    const caixa = new Box3().setFromObject(modelo), alt = caixa.max.y - caixa.min.y || 1;
    const k = (cfg.alturaM || 1.75) * U / alt; modelo.scale.setScalar(k); modelo.position.y = -caixa.min.y * k;
    modelo.rotation.y = cfg.giro || 0;
    const { ossos, molas } = achaOssos(modelo), lods = [], U_ = id === "pit" && modelo.getObjectByProperty("isSkinnedMesh", true)?.geometry.attributes._fx ? uniformesPit() : null;
    const materialDe = new Map(), brisa = { value: new Vector4() };
    modelo.traverse(o => {
      if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; if(o.isSkinnedMesh) o.frustumCulled = false; materialDe.set(o, o.material); o.material = Array.isArray(o.material) ? o.material.map(materialCinema) : materialCinema(o.material);
        if(U_) o.material = preparaMaterial(o.material === materialDe.get(o) ? o.material.clone() : o.material, "corpo", U_); if(!Array.isArray(o.material) && ehRosto(o.material)) luzDoRosto(o.material, brisa);
        const l = /_lod(\d)(?:_\d+)?$/i.exec(o.name); if(l) lods.push({ o, n: +l[1] }); }
    });
    const mixer = new AnimationMixer(modelo), acoes = {};
    for(const [estado, clip] of Object.entries(mapaClipes(g.animations))){
      const a = mixer.clipAction(clip); a.enabled = true; a.setEffectiveWeight(0); a.play();
      if(estado === "pouso" || estado === "pulo"){ a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(LoopRepeat, Infinity);
      acoes[estado] = { a, clip, peso: 0 };
    }
    AV.av.add(modelo);
    const repouso = [...new Set([...Object.values(ossos), ...molas.map(m => m.o)])].map(o => ({ o, q: o.quaternion.clone(), p: o.position.clone(), s: o.scale.clone() }));
    const R = { id, modelo, mixer, acoes, ossos, molas, lods, AV, mostra: null, carga: 0, fase: 0, cfg, repouso, resp: 0, esforco: 0, noChaoAntes: true, quadrilY0: ossos.quadril ? ossos.quadril.position.y : 0, olhar: new Euler(), escala: k, U: U_, arm: null, gesto: { D: 0, E: 0 }, rosto: id === "pit" ? criarRosto(modelo, brisa) : null };
    if(extra) S.extras.set(AV, R); else S.ativos[id] = R; mostraGLB(R, !armado(R)); if(!extra && U_) vesteArmadura(R); return R;
  }

  /* armadura: chega em segundo plano; enquanto não chega, vale a armadura antiga do boneco */
  function vesteArmadura(R){ if(!ARMADURA_PIT.arquivo || S.erros.armadura) return; loader().load(ARMADURA_PIT.arquivo, (g) => { try{ R.arm = criarArmaduraPit(M, R, g.scene, { halo: (M.H?.desempenho?.qualidade || "media") !== "baixa" }); R.transf = criarTransformacaoPit(M, R); R.arm.aoDano = R.transf.dano; M.efeitoCamera = R.transf.camera; R.mostra = null; sincroniza(); }catch(e){ S.erros.armadura = String(e?.message || e); M.registraErro?.("glb:armadura", e); } }, undefined, (e) => { S.erros.armadura = String(e?.message || e); M.registraErro?.("glb:armadura", e); }); }
  const pulaTransformacao = () => !!S.ativos.pit?.transf?.pula();
  const temArmadura = () => !!S.ativos.pit?.arm;

  /* troca corpo GLB ↔ boneco antigo. O antigo é escondido por CAMADA (layers), não por `visible`: caminhada, missões,
     transformação e tirolesa continuam mandando no `visible` das peças e nada se perde ao voltar. */
  const percorre = (o, f) => { if(o.userData.efeito) return; f(o); for(const c of o.children) percorre(c, f); };       // `efeito`: chamas, luzes e escudos presos ao boneco continuam aparecendo
  const vestido = (R) => R.id === "pit" && !!R.AV.pitVisual?.armado, armado = (R) => vestido(R) && !R.arm;   // armado = precisa do boneco antigo (a armadura nova não carregou)
  function mostraGLB(R, sim){
    const agora = performance.now(); if(R.mostra === sim && !(sim && agora - (R.varrido || 0) > 1200)) return; R.mostra = sim; R.varrido = agora;      // de tempos em tempos varre de novo: poderes criam peças no boneco depois R.modelo.visible = sim;
    for(const c of R.AV.av.children){ if(c === R.modelo || (R.cfg.manter || []).includes(c.name) || c.userData.efeito) continue;
      percorre(c, o => { if(!o.isMesh && !o.isLine && !o.isPoints) return; if(sim){ if(o.userData.camadaGLB === undefined){ o.userData.camadaGLB = o.layers.mask; o.layers.mask = 0; } } else if(o.userData.camadaGLB !== undefined){ o.layers.mask = o.userData.camadaGLB; delete o.userData.camadaGLB; } }); }
  }
  /** acerta na hora qual corpo aparece (retrato, transformação) */
  function sincroniza(){ for(const R of [...Object.values(S.ativos), ...S.extras.values()]){ mostraGLB(R, !armado(R)); if(R.arm){ R.transf.corta(vestido(R)); lod(R); } } }

  /* CORPO GUIADO PELO BONECO: na tirolesa e no Dia 1 quem manda são os gestos do boneco antigo; o corpo novo os copia osso a osso */
  function guiado(R, dt){
    const rig = R.AV; for(const A of Object.values(R.acoes)){ A.peso = 0; A.a.setEffectiveWeight(0); } const I = R.acoes.parado; if(I){ I.peso = 1; I.a.setEffectiveWeight(1); }
    for(const r of R.repouso){ r.o.quaternion.copy(r.q); r.o.position.copy(r.p); r.o.scale.copy(r.s); }
    R.mixer.update(dt); rig.av.updateMatrixWorld(true);
    const and = rig.pernasA?.grupo?.visible, H = R.ossos.quadril; if(H){ H.position.x = 0; H.position.y = R.quadrilY0; }
    if(H && and) for(const o of [H, R.ossos.coluna, R.ossos.peito]) o?.quaternion.copy(R.repouso.find(r => r.o === o)?.q || o.quaternion);
    R.modelo.updateMatrixWorld(true);
    vive(R, dt, { voando: !!M.poderes?.pit?.mobilidade?.S?.voando && S.ativos[R.id] === R }); troncoDoRig(R.ossos, rig); bracosDoRig(R.ossos, rig); pernasDoRig(R.ossos, rig, and ? 1 : .85);
    lod(R);
  }
  /** rosto vivo: piscada, esforço ao correr ou voar, surpresa na queda; a ponta da barba balança pouco com o vento e a velocidade */
  function vive(R, dt, e){ if(!R.rosto) return; const w = M.vento?.U?.uVento?.value, k = ROSTO_PIT.brisa * Math.min(1, (w?.z || 0) + (e.vel || 0) * .03); R.rosto.V.value.set((w?.x || 0) * k, 0, (w?.y || 0) * k - (e.vel || 0) * ROSTO_PIT.brisa * .01, R.rosto.t); R.rosto.tick(dt, e); }
  function lod(R){ if(!R.lods.length || !M.cam) return; const d = M.cam.position.distanceTo(R.AV.av.getWorldPosition(v3)) / U, n = d > ANIM_GLB.lodM[1] ? 2 : d > ANIM_GLB.lodM[0] ? 1 : 0, maxN = Math.max(...R.lods.map(l => l.n)); for(const l of R.lods) l.o.visible = l.n === Math.min(n, maxN) && (l.arm ? !!R.arm?.visivel : !R.arm?.inteira); }
  /** dá o corpo novo a outro boneco do mesmo personagem (Pit do Dia 1). Fica pronto quando o arquivo chegar. */
  function veste(rig, id){ if(!rig?.av || !PERSONAGENS_GLB[id] || S.extras.has(rig)) return; const p = S.prontos[id] ? Promise.resolve(S.prontos[id]) : carrega(id) || S.carregando[id]; p?.then?.(g => { if(g && !S.extras.has(rig)) monta(id, g, rig, true); }); }
  const naCena = (o) => { for(let p = o; p; p = p.parent){ if(!p.visible) return false; if(p.isScene) return true; } return false; };

  /* estado do jogador → pesos das animações */
  function alvos(R, E, voando){
    const vel = Math.abs(E.vel || 0) / U, t = {}; for(const k2 of Object.keys(R.acoes)) t[k2] = 0;
    const tem = (k2) => !!R.acoes[k2];
    if(voando){ const kmh = vel * 3.6; const est = kmh > 400 && tem("vooHorizontal") ? "vooHorizontal" : kmh > 40 && tem("vooDiagonal") ? "vooDiagonal" : tem("vooEmPe") ? "vooEmPe" : "queda"; t[est] = 1; return { t, vel }; }
    if(!E.noChao){ t[(E.vy || 0) > 0 && tem("pulo") ? "pulo" : "queda"] = 1; return { t, vel }; }
    const andarV = ANIM_GLB.andarMS, correrV = ANIM_GLB.correrMS;
    if(vel < .15) t.parado = 1;
    else if(vel < andarV){ const f = vel / andarV; t.parado = 1 - f; t.andar = f; }
    else if(vel < correrV){ const f = (vel - andarV) / (correrV - andarV); t.andar = 1 - f; t.correr = f; }
    else t.correr = 1;
    return { t, vel };
  }

  function anima(R, dt){
    const am = M.H?.andarMod, E = am?.estado ? am.estado() : null; if(!E) return;
    const cap = am.capturaTemporal ? am.capturaTemporal() : {}; E.vy = cap.vy;
    const voando = !!M.poderes?.pit?.mobilidade?.S?.voando && R.id === "pit";
    const { t, vel } = alvos(R, E, voando);
    if(E.noChao && !R.noChaoAntes && R.acoes.pouso){ const p = R.acoes.pouso; p.a.reset(); p.peso = 1; }
    R.noChaoAntes = !!E.noChao;
    const suave = 1 - Math.exp(-dt * ANIM_GLB.transicao);
    for(const [k2, A] of Object.entries(R.acoes)){
      let alvo = t[k2] || 0; if(k2 === "pouso" && A.peso > 0 && A.a.time < A.clip.duration * .9) alvo = Math.max(alvo, .7);
      A.peso += (alvo - A.peso) * suave; A.a.setEffectiveWeight(A.peso);
    }
    /* passo em fase: andar e correr começam no mesmo apoio (pé esquerdo) e usam UMA fase só. Misturados fora de fase, o pé patinava.
       A cadência sai da passada (metros por ciclo) da mistura atual, então o pé apoiado acompanha o chão em qualquer velocidade. */
    const PA = R.acoes.andar, PC = R.acoes.correr, pA = PA ? PA.peso : 0, pC = PC ? PC.peso : 0;
    if(pA + pC > .01){ const passada = ((PA ? pA * PA.clip.duration * ANIM_GLB.andarMS : 0) + (PC ? pC * PC.clip.duration * ANIM_GLB.correrMS : 0));
      R.fase = (R.fase + dt * MathUtils.clamp(vel / Math.max(.4, passada), 0, 3.2)) % 1; } else R.fase = 0;
    for(const A of [PA, PC]) if(A){ A.a.timeScale = 0; A.a.time = R.fase * A.clip.duration; }
    for(const r of R.repouso){ r.o.quaternion.copy(r.q); r.o.position.copy(r.p); r.o.scale.copy(r.s); }   // as camadas procedurais partem da pose de repouso (ossos sem clipe não acumulam)
    R.mixer.update(dt);
    R.modelo.updateMatrixWorld(true);
    /* respiração: mais rápida e funda depois de correr; decai em ~20 s */
    R.esforco = MathUtils.clamp(R.esforco + (vel > ANIM_GLB.andarMS ? dt * .08 : -dt * .05), 0, 1);
    R.resp += dt * (0.25 + .45 * R.esforco) * Math.PI * 2;
    const r = Math.sin(R.resp) * (ANIM_GLB.respiracao * (1 + R.esforco));
    if(R.ossos.peito){ R.ossos.peito.rotateX(-r * .6); R.ossos.peito.scale.setScalar(1 + r * .35); }
    if(R.ossos.coluna) R.ossos.coluna.rotateX(r * .25);
    /* cabeça acompanha a direção da câmera (limitado) */
    if(R.ossos.cabeca && E.camYaw !== undefined && !voando){
      let d = (E.camYaw + Math.PI) - E.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      const alvoY = MathUtils.clamp(-d, -ANIM_GLB.cabecaMax, ANIM_GLB.cabecaMax) * (vel < ANIM_GLB.correrMS ? 1 : .3);
      R.olhar.y += (alvoY - R.olhar.y) * (1 - Math.exp(-dt * 4)); R.ossos.cabeca.rotateY(R.olhar.y * .7); if(R.ossos.pescoco) R.ossos.pescoco.rotateY(R.olhar.y * .3);
    }
    /* armadura: gestos do boneco (aparelho na mão, poderes, plasma) entram por cima da animação */
    if(vestido(R) && !R.transf?.emCena()){ R.AV.av.updateMatrixWorld(true); const k = 1 - Math.exp(-dt * 9); for(const [l, B] of [["D", R.AV.bD], ["E", R.AV.bE]]) R.gesto[l] += (pesoGesto(B) - R.gesto[l]) * k; bracosDoRig(R.ossos, R.AV, (B, l) => R.gesto[l]); }
    if(R.transf) R.transf.pose(E.noChao ? Math.max(0, 1 - vel / 1.2) : 0);
    /* carregando peça (modo construir): braços estendidos para a frente, como no boneco antigo */
    const carrega = E.noChao && (R.AV.bD?.pv.rotation.x ?? 0) < -1.2 && (R.AV.bE?.pv.rotation.x ?? 0) < -1.2;
    R.carga += ((carrega ? 1 : 0) - R.carga) * (1 - Math.exp(-dt * 10));
    if(R.carga > .02 && R.ossos.bracoE && R.ossos.bracoD){ const yaw = E.yaw || 0, frente = new Vector3(Math.sin(yaw), -.12, Math.cos(yaw)).normalize();
      for(const l of ["E", "D"]) for(const [o, f] of [[R.ossos["braco" + l], R.ossos["ante" + l]], [R.ossos["ante" + l], R.ossos["mao" + l]]]){ if(!o || !f) continue; o.updateMatrixWorld(true);
        const d = f.getWorldPosition(new Vector3()).sub(o.getWorldPosition(new Vector3())).normalize(), q = new Quaternion().setFromUnitVectors(d, frente); giraMundoQ(o, new Quaternion().slerp(q, R.carga)); } }
    R.modelo.updateMatrixWorld(true);
    /* IK dos pés: só parado/andando no chão */
    if(ANIM_GLB.ikPes && E.noChao && !voando && vel < ANIM_GLB.correrMS && R.ossos.coxaE && R.ossos.joelhoE && R.ossos.peE && R.ossos.coxaD && R.ossos.joelhoD && R.ossos.peD && M.cen?.chao){
      const pes = [[R.ossos.coxaE, R.ossos.joelhoE, R.ossos.peE], [R.ossos.coxaD, R.ossos.joelhoD, R.ossos.peD]];
      const base = R.AV.av.getWorldPosition(new Vector3()).y, alt = [];
      for(const [, , pe] of pes){ const p = pe.getWorldPosition(new Vector3()); alt.push({ p, chao: M.cen.chao(p.x, p.z, base + 1.5 * U) }); }
      const desce = Math.min(0, ...alt.map(a => a.chao - base)); const lim = -ANIM_GLB.ikMaxM * U;
      if(R.ossos.quadril && desce < 0){ R.ossos.quadril.position.y += Math.max(desce, lim) / (R.escala * R.modelo.parent.getWorldScale(v1).y || 1); R.modelo.updateMatrixWorld(true); }
      pes.forEach(([c, j, pe], i) => { const a = alt[i], tornozelo = pe.getWorldPosition(new Vector3()), alturaTornozelo = a.p.y - base;
        const alvo = tornozelo.clone(); alvo.y = MathUtils.clamp(a.chao, base + lim, base + ANIM_GLB.ikMaxM * U) + Math.max(0, alturaTornozelo);
        if(Math.abs(alvo.y - tornozelo.y) > .01 * U) ik2(c, j, pe, alvo); });
    }
    /* molas de roupa/cabelo: vento do jogo + arrasto do movimento */
    if(R.molas.length){
      const Vv = M.vento?.U?.uVento?.value, vento = v1.set(Vv ? Vv.x : 0, 0, Vv ? Vv.y : 0).multiplyScalar(Vv ? Vv.z * ANIM_GLB.ventoRoupa : 0);
      const arr = v2.set(-Math.sin(E.yaw || 0), 0, -Math.cos(E.yaw || 0)).multiplyScalar(-vel * .04);
      const forca = vento.add(arr);
      for(const m of R.molas){
        const alvoX = MathUtils.clamp(forca.z, -.6, .6), alvoZ = MathUtils.clamp(-forca.x, -.6, .6) + Math.sin(R.resp * 1.7 + m.o.id) * .02 * (Vv ? Vv.z : 0);
        m.vel.x += ((alvoX - m.ang.x) * 40 - m.vel.x * 6) * dt; m.vel.z += ((alvoZ - m.ang.z) * 40 - m.vel.z * 6) * dt;
        m.ang.x += m.vel.x * dt; m.ang.z += m.vel.z * dt;
        m.o.rotateX(m.ang.x * .5); m.o.rotateZ(m.ang.z * .5);
      }
    }
    vive(R, dt, { vel, voando, caindo: !E.noChao && !voando && (E.vy || 0) < -9 * U });
    lod(R);
  }

  function muda(R, A){ mostraGLB(R, false); R.AV.av.remove(R.modelo); A.av.add(R.modelo); R.AV = A; R.mostra = null; }
  function tick(dt){
    for(const R of S.extras.values()) if(naCena(R.AV.av)){ mostraGLB(R, !armado(R)); if(R.mostra) guiado(R, Math.min(dt, .1)); }
    if(M.andando && !M.andando()){                                       // tirolesa: o operador Pit usa os gestos do boneco, no corpo novo
      const g = S.prontos.pit, rig = M.H?.PIT_RIG; if(!rig || !PERSONAGENS_GLB.pit) return; if(!g){ carrega("pit"); return; }
      const R = S.ativos.pit || monta("pit", g, rig); if(R.AV !== rig) muda(R, rig); mostraGLB(R, !armado(R)); if(R.mostra && naCena(rig.av)) guiado(R, Math.min(dt, .1)); return; }
    const A = avatarAtual(); if(!A) return;
    const id = M.personagens?.ativo; if(!id || !PERSONAGENS_GLB[id]) return;
    const R = S.ativos[id];
    if(!R){ if(S.prontos[id]) monta(id, S.prontos[id], A); else carrega(id); return; }
    if(R.AV !== A) muda(R, A);
    mostraGLB(R, !armado(R)); if(!R.mostra) return;
    const passo = Math.min(dt, .1), voa = R.id === "pit" && !!M.poderes?.pit?.mobilidade?.S?.voando;
    if(R.arm){ const e = M.H?.andarMod?.estado?.(); R.transf.pede(vestido(R), voa || !!e && !e.noChao); R.transf.tick(passo); R.arm.tick(passo, voa ? .35 + .65 * Math.min(1, (M.poderes.pit.vooPoderes?.S?.chama || 0) / 2) : 0); }
    if(voa || (vestido(R) && M.poderes?.pit?.vooPoderes?.S?.animandoVoo)) guiado(R, passo); else anima(R, passo);
    if(R.id === "pit") prendeJatos(R.ossos, M.poderes?.pit?.vooPoderes?.S?.jatos);
  }
  function info(){ const n = Object.keys(S.ativos).length, e = Object.keys(S.erros).length; return n || e ? "personagens GLB " + n + (e ? " · erros " + e : "") : ""; }
  /* desliga: volta o boneco antigo; ao ligar, já deixa o arquivo a caminho */
  function desliga(){ for(const R of Object.values(S.ativos)) mostraGLB(R, false); }
  function liga(){ const id = M.personagens?.ativo; if(id) carrega(id); }
  return { S, tick, info, carrega, veste, liga, desliga, sincroniza, temArmadura, pulaTransformacao, transformacaoPit: () => S.ativos.pit?.transf || null, armadura: () => S.ativos.pit?.arm || null, nome: "avatar-glb", semCongelar: true };
}
