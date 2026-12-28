import { Box3 } from "three";
import { ACESFilmicToneMapping, AgXToneMapping, NoToneMapping, PMREMGenerator, Scene, Mesh, Vector3, Vector2, Color, DataTexture, PlaneGeometry, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, UnsignedByteType } from "three";
import { CSM } from "three/examples/jsm/csm/CSM.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { registraGanchoShader } from "../sepia.js";
import { nivelVisual } from "../../visual-config.js";
import { U } from "../config.js";

/* ============================================================================================================
   VISUAL 1 — MATERIAIS E LUZ (valores em src/visual-config.js)
   • Tone mapping ACES/AgX com exposição.
   • IBL: o próprio céu do ciclo (com sol, nuvens e cor do horizonte) vira um mapa de ambiente filtrado (PMREM) e ilumina os
     materiais PBR; recalculado a cada poucos segundos ou quando o sol anda. As luzes de hemisfério/ambiente antigas são
     reduzidas na mesma proporção para o total não estourar.
   • Sombras em cascata (CSM do three.js): 2–3 mapas do perto ao longe, presos ao tamanho do texel (não tremem com o
     movimento) e com transição suave entre as cascatas. Só de dia, com o jogador andando; à noite e no nível baixo fica a
     sombra única antiga. O sol do ciclo continua mandando na cor, intensidade e direção.
   • Detalhe PBR gerado por código: um mapa de ruído (altura + derivadas) projetado em coordenadas do mundo (triplanar no
     alto, eixo dominante no médio) dá relevo fino na normal, variação de rugosidade e oclusão nas cavidades de todos os
     materiais padrão, inclusive os que não têm UV (terreno, paredões, rochas). userData.semDetalhe desliga por material.
   ============================================================================================================ */
const TONS = { ACES: ACESFilmicToneMapping, AgX: AgXToneMapping, nenhum: NoToneMapping };

let texDetCache = null;
export function texturaDetalhe(N = 256){
  if(texDetCache) return texDetCache;
  /* ruído de valor periódico em 3 oitavas → altura; normal pelas diferenças centrais (canal R,G), altura em B, ruído 2 em A */
  const h = new Float32Array(N * N), h2 = new Float32Array(N * N), rnd = (i, j, s) => { let x = Math.imul((i % s + s) % s, 374761393) ^ Math.imul((j % s + s) % s, 668265263) ^ Math.imul(s, 1274126177); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const valor = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = rnd(i, j, s), b = rnd(i + 1, j, s), c = rnd(i, j + 1, s), d = rnd(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ let t = 0, t2 = 0, amp = .55, f = 8;
    for(let o = 0; o < 4; o++){ t += amp * valor(x / N * f, y / N * f, f); t2 += amp * valor(x / N * f + 17, y / N * f + 31, f); amp *= .5; f *= 2; }
    h[y * N + x] = t; h2[y * N + x] = t2; }
  const dados = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N];
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ const dx = (at(x + 1, y) - at(x - 1, y)) * 6, dy = (at(x, y + 1) - at(x, y - 1)) * 6, k = (y * N + x) * 4;
    dados[k] = Math.max(0, Math.min(255, 128 + dx * 127)); dados[k + 1] = Math.max(0, Math.min(255, 128 + dy * 127)); dados[k + 2] = Math.min(255, h[y * N + x] * 255); dados[k + 3] = Math.min(255, h2[y * N + x] * 255); }
  const t = new DataTexture(dados, N, N, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (texDetCache = t);
}

export function criarLuzCinema(M, luzes){
  const qualidade = M.H.desempenho?.qualidade || "media", V = nivelVisual(qualidade), R = M.renderer, cena = M.cena;
  const S = { nivel: V.nome, csm: null, cascataAtiva: false, pmrem: null, envRT: null, tEnv: 0, solAnt: new Vector3(), modoCeu: null, ultHemi: -1, ultAmb: -1, envMs: 0 };

  /* ---------- tone mapping ---------- */
  R.toneMapping = TONS[V.toneMapping] ?? ACESFilmicToneMapping; R.toneMappingExposure = V.exposicao;

  /* ---------- detalhe PBR (gancho em todos os MeshStandardMaterial) ---------- */
  const D = V.detalhe, UNI = { cfDet: { value: null }, cfDetEsc: { value: 1 / (D.escalaM * U) }, cfDetForca: { value: D.forcaNormal }, cfDetRug: { value: D.variacaoRugosidade }, cfDetAO: { value: D.oclusao } };
  if(D.ligado){
    UNI.cfDet.value = texturaDetalhe();
    registraGanchoShader({ chave: (m) => (m.userData?.semDetalhe ? "d0" : "d" + (D.triplanar ? 3 : 1)),
      injeta(shader, m){
        if(m.userData?.semDetalhe || !m.isMeshStandardMaterial) return;
        const fs = shader.fragmentShader; if(fs.includes("cfDetW") || !fs.includes("#include <normal_fragment_maps>") || !fs.includes("#include <lights_physical_fragment>")) return;
        Object.assign(shader.uniforms, UNI);
        shader.vertexShader = "varying vec3 cfDetW;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  { vec4 cfw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cfw = instanceMatrix * cfw;
  #endif
  #ifdef USE_BATCHING
    cfw = batchingMatrix * cfw;
  #endif
    cfDetW = (modelMatrix * cfw).xyz; }`);
        const amostra = D.triplanar ? `
  vec3 cfB = pow(abs(cfNW), vec3(4.0)); cfB /= (cfB.x + cfB.y + cfB.z + 1e-4);
  vec4 cfX = texture2D(cfDet, cfDetW.zy * cfDetEsc), cfY = texture2D(cfDet, cfDetW.xz * cfDetEsc), cfZ = texture2D(cfDet, cfDetW.xy * cfDetEsc);
  vec2 gX = cfX.rg * 2.0 - 1.0, gY = cfY.rg * 2.0 - 1.0, gZ = cfZ.rg * 2.0 - 1.0;
  vec3 cfDW = vec3(0.0, gX.y, gX.x) * cfB.x + vec3(gY.x, 0.0, gY.y) * cfB.y + vec3(gZ.x, gZ.y, 0.0) * cfB.z;
  float cfH = cfX.b * cfB.x + cfY.b * cfB.y + cfZ.b * cfB.z, cfH2 = cfX.a * cfB.x + cfY.a * cfB.y + cfZ.a * cfB.z;` : `
  vec3 cfA = abs(cfNW); vec2 cfUV = cfA.y > max(cfA.x, cfA.z) ? cfDetW.xz : (cfA.x > cfA.z ? cfDetW.zy : cfDetW.xy);
  vec4 cfT = texture2D(cfDet, cfUV * cfDetEsc); vec2 cfG = cfT.rg * 2.0 - 1.0;
  vec3 cfDW = cfA.y > max(cfA.x, cfA.z) ? vec3(cfG.x, 0.0, cfG.y) : (cfA.x > cfA.z ? vec3(0.0, cfG.y, cfG.x) : vec3(cfG.x, cfG.y, 0.0));
  float cfH = cfT.b, cfH2 = cfT.a;`;
        shader.fragmentShader = "uniform sampler2D cfDet; uniform float cfDetEsc, cfDetForca, cfDetRug, cfDetAO; varying vec3 cfDetW;\n" + fs
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  vec3 cfNW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);${amostra}
  cfDW -= cfNW * dot(cfDW, cfNW);
  normal = normalize(normal + (viewMatrix * vec4(cfDW, 0.0)).xyz * cfDetForca);`)
          .replace("#include <lights_physical_fragment>", `roughnessFactor = clamp(roughnessFactor * (1.0 + (cfH2 - 0.5) * 2.0 * cfDetRug), 0.04, 1.0);
  diffuseColor.rgb *= 1.0 - cfDetAO * smoothstep(0.55, 0.15, cfH);
#include <lights_physical_fragment>`);
      } });
  }

  /* ---------- sombras em cascata ---------- */
  const SH = V.sombras;
  if(SH.cascatas > 0 && R.shadowMap.enabled){
    const toque = !!M.ctx?.toque || matchMedia("(pointer:coarse)").matches, mapa = toque ? Math.min(SH.mapa, 1024) : SH.mapa;
    const csm = new CSM({ camera: M.cam, parent: cena, cascades: SH.cascatas, maxFar: SH.distanciaM * U, mode: "practical", shadowMapSize: mapa,
      lightDirection: new Vector3(-1, -1, -1).normalize(), lightIntensity: 0, lightNear: 1, lightFar: 6000, lightMargin: 260 });
    csm.fade = !!SH.transicaoSuave;
    csm.lights.forEach((l, i) => { l.shadow.bias = -.00025; l.shadow.normalBias = .06; l.shadow.radius = (SH.suavidadePorCascata && SH.suavidadePorCascata[i]) || SH.suavidade; l.visible = false; l.castShadow = true; });   // perto nítida, longe difusa
    S.csm = csm; S.camAnt = "";
    /* o gancho liga USE_CSM só nos programas compilados com a cascata ativa (o número de luzes muda e o three recompila) */
    const breaks = [], UC = { CSM_cascades: { value: breaks }, cameraNear: { value: M.cam.near }, shadowFar: { value: SH.distanciaM * U } };
    S.uniCSM = UC; csm.updateFrustums(); csm.getExtendedBreaks(breaks);
    registraGanchoShader({ chave: () => (S.cascataAtiva ? "csm" + SH.cascatas : "sem"),
      injeta(shader, m){
        if(!S.cascataAtiva || !shader.fragmentShader.includes("#include <lights_fragment_begin>") || shader.fragmentShader.includes("USE_CSM")) return;
        if(!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
        shader.fragmentShader = "#define USE_CSM 1\n#define CSM_CASCADES " + SH.cascatas + "\n" + (csm.fade ? "#define CSM_FADE\n" : "") + shader.fragmentShader;
        Object.assign(shader.uniforms, UC);
      } });
  }
  function ligaCascata(on){
    if(!S.csm || on === S.cascataAtiva) return;
    S.cascataAtiva = on;
    S.csm.lights.forEach(l => { l.visible = on; });
    luzes.sol.visible = !on;                                       // com a cascata, o sol do ciclo só empresta cor/intensidade/direção
  }
  /* index.js chama isto no lugar das sombras antigas; devolve true quando a cascata cuidou das sombras */
  function sombras(deve, J, E){
    if(!S.csm) return false;
    ligaCascata(deve);
    if(!deve) return false;
    gradeLuz(E);
    const sol = luzes.sol, csm = S.csm;
    csm.lightDirection.copy(E.sunDir).multiplyScalar(-1).normalize();
    csm.lights.forEach(l => { l.color.copy(sol.color); l.intensity = sol.intensity * (V.sol || 1); });
    const cam = M.cam, k = cam.fov + "|" + cam.aspect + "|" + cam.near + "|" + cam.far;
    if(k !== S.camAnt){ S.camAnt = k; csm.updateFrustums(); csm.getExtendedBreaks(S.uniCSM.CSM_cascades.value); S.uniCSM.cameraNear.value = cam.near; S.uniCSM.shadowFar.value = Math.min(cam.far, csm.maxFar); }
    cam.updateMatrixWorld(); csm.update();
    return true;
  }

  /* ---------- IBL a partir do céu ---------- */
  const IB = V.ibl;
  if(IB.ligado){
    S.pmrem = new PMREMGenerator(R); S.cenaCeu = new Scene(); S.ceuEnv = new Mesh(M.cen.ceu.geometry, M.cen.ceu.material); S.ceuEnv.frustumCulled = false; S.cenaCeu.add(S.ceuEnv);
    cena.environmentIntensity = IB.intensidade;
  }
  function atualizaEnv(){
    const t0 = performance.now();
    S.ceuEnv.material = M.cen.ceu.material;
    const rt = S.pmrem.fromScene(S.cenaCeu, 0, 1, 9000);
    if(S.envRT) S.envRT.dispose(); S.envRT = rt; cena.environment = rt.texture;
    S.envMs = performance.now() - t0;
  }
  /* reduz hemisfério/ambiente do ciclo depois que ele escreveu os valores do quadro (sem acumular se o ciclo parar) */
  function reduz(luz, f, campo){ if(f <= 0) return; if(luz.intensity !== S[campo]){ luz.intensity *= (1 - f); S[campo] = luz.intensity; } }

  /* sombras recebidas em todo o cenário (cidade, vilas e trechos montados depois), não só no grupo do parque */
  S.tMarca = 0;
  const projeta = new WeakSet();
  function marcaRecebe(){ M.cena.traverse(o => { if(!o.isMesh || o.userData.semSombra || !o.material || !(o.material.isMeshStandardMaterial || o.material.isMeshLambertMaterial)) return;
    if(!o.receiveShadow) o.receiveShadow = true;
    /* alto: objetos do cenário de até ~25 m (casas, cercas, postes, pedras) também projetam; terreno e paredões não (são enormes e já se sombreiam pelo relevo) */
    if(SH.casasProjetam && !o.castShadow && !projeta.has(o) && !o.isInstancedMesh){ projeta.add(o); const g = o.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); const esc = o.matrixWorld.getMaxScaleOnAxis ? o.matrixWorld.getMaxScaleOnAxis() : 1; if(g.boundingSphere && g.boundingSphere.radius * esc < 25 * U && !o.material.transparent) o.castShadow = true; } }); }
  function tick(dt){
    gradeLuz(M.ciclo?.estado); contato(); if(S.gtao) S.gtao.refaz(dt);
    if(S.cascataAtiva){ S.tMarca -= dt; if(S.tMarca <= 0){ S.tMarca = 3; marcaRecebe(); } }
    if(!S.pmrem) return;
    const E = M.ciclo.estado, modo = M.cen.ceu.material;
    S.tEnv -= dt;
    const andou = E.sunDir && S.solAnt.angleTo(E.sunDir) > .012;
    if(S.tEnv <= 0 || andou || modo !== S.modoCeu){ S.tEnv = IB.intervaloS; S.modoCeu = modo; if(E.sunDir) S.solAnt.copy(E.sunDir); try{ atualizaEnv(); }catch(e){ M.diagnostico?.registraErro("ibl", e); } }
    if(cena.environment && cena.environmentIntensity !== IB.intensidade) cena.environmentIntensity = IB.intensidade;
    reduz(luzes.hemi, IB.reducaoHemisferio, "ultHemi"); reduz(luzes.amb, IB.reducaoAmbiente, "ultAmb");
  }
  /* ---------- Etapa 1: sol dourado e sombras azuladas ----------
     O ciclo do dia reescreve as cores a cada quadro; aqui elas são ajustadas uma vez por quadro (sem acumular: guarda a cor
     escrita e só mexe quando o ciclo pôs outra). Quem preenche as sombras é o céu (IBL + hemisfério), então "sombra azulada"
     é puxar essa luz para o azul; o sol baixo vai para o dourado. */
  const COR = V.cor || { solDourado: 0, sombraAzulada: 0, altDouradoGraus: 30 };
  const gs = { sol: new Color(), hemi: new Color(), amb: new Color() }, OURO = new Color(1, .74, .46), AZUL = new Color(.8, .9, 1.18), tmp = new Color();
  function ajustaCor(luz, guardada, alvo, k){ if(k <= 0 || !luz) return; if(luz.color.equals(guardada)) return; luz.color.lerp(tmp.copy(luz.color).multiply(alvo), k); guardada.copy(luz.color); }
  function gradeLuz(E){
    if(!E) return;
    const alt = E.alt ?? 90, dia = Math.max(0, Math.min(1, (alt + 2) / 6));
    const ouro = COR.solDourado * dia * Math.max(0, Math.min(1, 1 - (alt - 4) / Math.max(1, COR.altDouradoGraus - 4)));
    ajustaCor(luzes.sol, gs.sol, OURO, ouro);
    ajustaCor(luzes.hemi, gs.hemi, AZUL, COR.sombraAzulada * dia);
    ajustaCor(luzes.amb, gs.amb, AZUL, COR.sombraAzulada * dia * .8);
  }

  /* ---------- Etapa 1: oclusão de ambiente ----------
     • GTAO do three.js na tela (Alto): usa só a profundidade da própria renderização (normais reconstruídas), sem desenhar a
       cena de novo; calculado em meia resolução e limpo com o filtro de Poisson; escurece fendas, a base das árvores e o
       contato dos pés. Com ele o quadro passa por um compositor (render → GTAO → saída com o tone mapping). O HUD é HTML e
       fica fora disso.
     • Mancha de contato sob o personagem (todos os níveis): disco suave no chão que some quando ele sobe. */
  const OC = V.oclusao || {};
  const toqueAO = !!M.ctx?.toque || matchMedia("(pointer:coarse)").matches;          // celular: sem GTAO mesmo no Alto (fica só a mancha de contato)
  if(OC.gtao && !toqueAO && R.capabilities.isWebGL2){
    try{
      const tam = new Vector2(); R.getDrawingBufferSize(tam); const k = OC.resolucao || .5;
      const w = () => Math.max(1, Math.ceil(tam.x * k)), h = () => Math.max(1, Math.ceil(tam.y * k));
      const g = new GTAOPass(cena, M.cam, w(), h());
      g.updateGtaoMaterial({ radius: OC.raioM * U, distanceExponent: 1.6, thickness: 1.2 * U, scale: 1, samples: OC.amostras || 12, distanceFallOff: 1, screenSpaceRadius: false });
      g.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      g.output = GTAOPass.OUTPUT.Off;
      /* o three percorre a cena inteira duas vezes por quadro para esconder pontos/linhas; aqui a lista do que esconder
         (pontos, linhas, transparentes, materiais invisíveis/aditivos/sem profundidade, céu e a mancha de contato: com o material trocado pelo de normais eles apareceriam) é refeita a cada 2 s e só ela é ligada/desligada */
      const ocultos = [], estado = []; let tLista = 0;
      g.overrideVisibility = () => { for(let i = 0; i < ocultos.length; i++){ const o = ocultos[i]; estado[i] = o.visible; o.visible = false; } };
      g.restoreVisibility = () => { for(let i = 0; i < ocultos.length; i++) ocultos[i].visible = estado[i]; };
      const refazLista = () => { ocultos.length = 0; cena.traverse(o => { if(o.isPoints || o.isLine || o.isSprite || o === M.cen?.ceu || o === S.contato || (o.isMesh && o.material && [].concat(o.material).some(m => m.transparent || m.visible === false || m.colorWrite === false || m.depthWrite === false || m.blending !== 1))) ocultos.push(o); }); };
      S.gtao = { g, tam, k, caixa: new Box3(), refaz: (dt) => { tLista -= dt; if(tLista <= 0){ tLista = 2; refazLista(); } } };
    }catch(e){ S.gtao = null; M.diagnostico?.registraErro("gtao", e); }
  }
  /* depois do quadro normal (desenhado direto na tela, igual a antes): calcula a oclusão em meia resolução e multiplica
     por cima. Os shaders próprios do jogo (céu, névoa, efeitos) continuam desenhando na tela do jeito que foram feitos. */
  function render(){
    const G = S.gtao; if(!G || M.H.mundo?.transicaoTemporal) return false;
    R.render(cena, M.cam);
    try{
      const t = new Vector2(); R.getDrawingBufferSize(t);
      if(t.x !== G.tam.x || t.y !== G.tam.y){ G.tam.copy(t); G.g.setSize(Math.max(1, Math.ceil(t.x * G.k)), Math.max(1, Math.ceil(t.y * G.k))); }
      const au = R.shadowMap.autoUpdate, ar = R.info.autoReset; R.shadowMap.autoUpdate = false; R.info.autoReset = false;   // a passada de profundidade/normais não redesenha as sombras
      const J = M.jogador && M.jogador();                         // oclusão só perto do jogador: ao longe a profundidade perde precisão e o GTAO faz manchas no céu/horizonte
      if(J){ const r = (OC.alcanceM || 150) * U; G.caixa.min.set(J.x - r, J.y - r * .6, J.z - r); G.caixa.max.set(J.x + r, J.y + r * .6, J.z + r); G.g.setSceneClipBox(G.caixa); }
      G.g.render(R, null, null);
      G.g.blendMaterial.uniforms.intensity.value = OC.intensidade; G.g.blendMaterial.uniforms.tDiffuse.value = G.g.pdRenderTarget.texture;
      G.g.renderPass(R, G.g.blendMaterial, null);
      R.shadowMap.autoUpdate = au; R.info.autoReset = ar; R.setRenderTarget(null);
    }catch(e){ M.diagnostico?.registraErro("gtao", e); S.gtao = null; }
    return true;
  }
  if(OC.contato){
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(.45, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    const mat = new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: OC.contatoOpacidade, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false });
    mat.userData.semSepia = true; mat.userData.semDetalhe = true;
    const geo = new PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const disco = new Mesh(geo, mat); disco.name = "oclusao-contato"; disco.renderOrder = 2; disco.frustumCulled = false; disco.userData.semSombra = true; cena.add(disco);
    S.contato = disco;
  }
  function contato(){
    const d = S.contato; if(!d) return; const J = M.jogador && M.jogador();
    if(!J || !M.cen?.chao){ d.visible = false; return; }
    const y = M.cen.chao(J.x, J.z, J.y + 2 * U), h = Number.isFinite(y) ? (J.y - y) / U : 99;
    const k = Math.max(0, 1 - Math.max(0, h) / 2.5);
    d.visible = k > .02; if(!d.visible) return;
    d.position.set(J.x, y + .02 * U, J.z); const r = OC.contatoRaioM * U * 2 * (1 + Math.max(0, h) * .35); d.scale.set(r, 1, r); d.material.opacity = OC.contatoOpacidade * k;
  }

  function info(){ return "visual " + S.nivel + (S.cascataAtiva ? " · cascatas " + S.csm.cascades : "") + (S.envRT ? " · IBL " + S.envMs.toFixed(1) + " ms" : "") + (S.gtao ? " · GTAO " + Math.round(S.gtao.k * 100) + "%" : ""); }
  return { S, V, tick, sombras, render, info, semCongelar: true, nome: "luz-cinema" };
}
