import { Vector2, Vector3, Vector4, Color } from "three";
import { registraGanchoShader } from "../sepia.js";
import { nivelVisual } from "../../visual-config.js";
import { U } from "../config.js";
import { GLSL_VENTO } from "../vento.js";
import { texturaDetalhe } from "./luz-cinema.js";

/* ============================================================================================================
   ETAPA 2 (plano cinema) — TERRENO E MATERIAIS (valores em src/visual-config.js, blocos "terreno" e "vegetacao")
   A geometria NÃO muda: o relevo continua vindo do DEM e dos KMLs. Tudo aqui é shader, por pixel:
   • Rocha pela inclinação: onde o chão passa de ~25–35° vira basalto (com borda irregular por ruído), o plano fica
     com a vegetação de antes. Nos paredões: estratos horizontais dos derrames de basalto (com saliências na normal) e
     escorridos verticais de água/erosão, liquens ocre e musgo nas partes baixas e úmidas.
   • Altitude: abaixo de ~600 m (fundo dos cânions) o verde fica mais denso e úmido; no planalto o campo fica mais seco.
     Geada/neve no topo é opcional (inverno), desligada por padrão: em Cambará é rara.
   • Variação em duas escalas (≈170 m e ≈40 m) e mistura de duas amostras giradas da textura do chão escondem a repetição.
   • Triplanar: o detalhe fino do Visual 1 já é triplanar no Alto; os estratos e escorridos usam coordenadas do próprio
     paredão (altura × direção horizontal ao longo da parede), então não esticam em superfícies verticais.
   • Árvores: já eram instanciadas com LOD (perto/médio/silhueta) e vento nas matas do parque; aqui as árvores do DEM e do
     Itaimbezinho também balançam, e todas ganham translucidez das folhas contra o sol baixo.
   • Desgaste e umidade: solo exposto/poeira no plano, barro e partes molhadas (mais escuras e com rugosidade menor) nas
     baixadas, musgo e mato nas cornijas, escorridos escuros, manchas grandes e riscos finos na rocha.
   • Perto da câmera (até ~30 m, some até ~110 m): tufos de capim com relevo na luz e touceiras de 3–9 m em verde × palha,
     em coordenadas giradas/deformadas para não formar grade.
   • Folhagem: cada árvore instanciada ganha um tom próprio (mais clara/oliva ou mais escura) e as copas ficam menos pretas.
   Materiais entram marcando userData.terreno = "solo" | "parede" e userData.folhagem / userData.balanco.
   ============================================================================================================ */

export function criarTerrenoCinema(M, luzes){
  const qualidade = M.H.desempenho?.qualidade || "media", V = nivelVisual(qualidade), T = V.terreno, VG = V.vegetacao;
  const inverno = /[?&]inverno=1/.test(location.search) || (() => { try{ return localStorage.getItem("sgv:inverno") === "1"; }catch(_){ return false; } })();
  const UNI = {
    cfRuido: { value: null }, cfTerU: { value: U }, cfAlt: { value: new Vector3(0, 1 / U, 0) },
    cfRocha: { value: new Vector3(T.rochaInclinacao[0], T.rochaInclinacao[1], 0) }, cfCorRocha: { value: new Color().fromArray(T.corRocha) },
    cfVar: { value: T.variacao }, cfAltBaixa: { value: T.altitudeUmidaM }, cfAltForca: { value: T.altitudeForca },
    cfEstr: { value: new Vector4(T.estratos, T.estratosNormal, T.erosao, T.matoPlataformas ?? .6) },
    cfPertoM: { value: new Vector2(T.detalheM?.[0] ?? 25, T.detalheM?.[1] ?? 90) }, cfMolh: { value: new Vector2(T.umidade ?? .5, 0) },
    cfDesg: { value: new Vector3(T.soloExposto ?? .6, T.barro ?? .6, T.tufos ?? 1) }, cfFolhaLuz: { value: VG.claridadeFolhas ?? 1 }, cfAnti: { value: T.antiRepeticao },
    cfNeve: { value: new Vector3(T.neve.altitudeM, T.neve.forca, 0) },
    cfSolDirW: { value: new Vector3(0, 1, 0) }, cfSolCor: { value: new Color(0, 0, 0) }, cfTransl: { value: VG.translucidez }
  };
  const S = { ligado: T.ligado, inverno: inverno && T.neve.permitido, mats: new Set() };
  if(!T.ligado && !VG.balanco) return { S, tick(){}, info: () => "", nome: "terreno-cinema", semCongelar: true };
  UNI.cfRuido.value = texturaDetalhe();

  const VERT_W = `
  { vec4 cfw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cfw = instanceMatrix * cfw;
  #endif
    cfTerW = (modelMatrix * cfw).xyz; cfTerN = normalize(mat3(modelMatrix) * objectNormal);
    cfInst = 0.5;
  #ifdef USE_INSTANCING
    cfInst = fract(sin(dot((modelMatrix * instanceMatrix[3]).xz, vec2(0.01297, 0.07823))) * 43758.5453);
  #endif
  }`;

  /* ---------- terreno: rocha por inclinação, estratos, escorridos, altitude, variação, geada ---------- */
  const FRAG_TERRENO = (parede) => `
  {
    vec3 cfP = cfTerW / cfTerU;                                         // metros
    vec3 cfN = normalize(cfTerN);
    float cfIncl = 1.0 - clamp(abs(cfN.y), 0.0, 1.0);
    float cfDist = length(cameraPosition - cfTerW) / cfTerU;
    float cfPerto = 1.0 - smoothstep(cfPertoM.x, cfPertoM.y, cfDist);         // detalhe fino só perto da câmera (some antes de tremer)
    vec4 cfNA = texture2D(cfRuido, cfP.xz / 173.0), cfNB = texture2D(cfRuido, cfP.xz / 37.0), cfNC = texture2D(cfRuido, cfP.xz / 9.0);
    float cfAltM = cfAlt.x + cfTerW.y * cfAlt.y;
    float cfVMac = (cfNA.b - 0.5) * 2.0, cfVMed = (cfNB.a - 0.5) * 2.0;
    float cfBaixa = (1.0 - smoothstep(cfAltBaixa - 150.0, cfAltBaixa + 150.0, cfAltM)) * cfAltForca;
    /* umidade: fundo de vale + baixadas do ruído grande; molhado = mais escuro e mais liso */
    float cfUmid = clamp(cfBaixa * 0.6 + smoothstep(0.62, 0.8, cfNA.a) * cfMolh.x, 0.0, 1.0);
    vec2 cfDH = normalize(cfN.xz + 1e-4);
    float cfHz = dot(cfP.xz, vec2(-cfDH.y, cfDH.x));                     // distância ao longo da parede
    float cfParK = smoothstep(0.42, 0.82, cfIncl);
    /* estratos dos derrames: espessura irregular (ruído esticado na horizontal), não listras regulares */
    float cfYb = cfP.y + (cfNA.a - 0.5) * 14.0;
    /* no chão a normal muda dentro do triângulo: a distância ao longo da parede (cfHz) girava com ela e a rocha saía com veios de madeira.
       Ali valem os dois eixos fixos do mundo, misturados pela direção da encosta. */
    ${parede ? `vec4 cfS1 = texture2D(cfRuido, vec2(cfHz / 700.0, cfYb / 34.0)), cfS2 = texture2D(cfRuido, vec2(cfHz / 210.0 + 0.37, cfYb / 8.5));`
      : `float cfEixo = smoothstep(0.3, 0.7, cfDH.x * cfDH.x);
    vec4 cfS1 = mix(texture2D(cfRuido, vec2(cfP.x / 700.0, cfYb / 34.0)), texture2D(cfRuido, vec2(cfP.z / 700.0, cfYb / 34.0)), cfEixo);
    vec4 cfS2 = mix(texture2D(cfRuido, vec2(cfP.x / 210.0 + 0.37, cfYb / 8.5)), texture2D(cfRuido, vec2(cfP.z / 210.0 + 0.37, cfYb / 8.5)), cfEixo);
    cfHz = (cfP.x + cfP.z) * 0.707;`}
    float cfEstrV = cfS1.b * 0.6 + cfS2.a * 0.4;                         // 0–1
    float cfPlat = smoothstep(0.66, 0.8, cfS2.b) * smoothstep(0.35, 0.6, cfS1.a);   // plataformas/cornijas onde cresce mato
    float cfSulco = smoothstep(0.5, 0.8, texture2D(cfRuido, vec2(cfHz / 19.0, cfP.y / ${parede ? "240.0" : "38.0"})).b) * cfEstr.z${parede ? "" : " * 0.5"};   // escorridos verticais
    float cfRisco = smoothstep(0.86, 0.97, texture2D(cfRuido, vec2(cfHz / 3.1, cfP.y / 41.0)).g) * cfPerto;     // riscos/fraturas finas
    vec3 cfBas = cfCorRocha * (0.72 + 0.5 * cfEstrV * cfEstr.x + 0.2 * (1.0 - cfEstr.x)) * (0.9 + 0.2 * cfNB.b);
    cfBas = mix(cfBas, cfBas * vec3(1.3, 1.05, 0.66), smoothstep(0.62, 0.84, cfS2.g) * 0.5);                // liquens ocre/ferrugem
    cfBas *= 1.0 - 0.5 * cfSulco;
    cfBas *= 0.7 + 0.6 * texture2D(cfRuido, vec2(cfHz / 140.0, cfP.y / 380.0)).b;                             // manchas grandes claras/escuras ao longo da parede                                                                            // escorridos escuros de água
    cfBas = mix(cfBas, cfBas * 0.62, cfRisco * 0.6);
    cfBas = mix(cfBas, vec3(0.075, 0.12, 0.055), clamp(cfPlat * cfEstr.w + smoothstep(0.55, 0.85, cfNA.b) * cfBaixa * 0.5, 0.0, 0.85));   // mato nas plataformas e musgo no úmido
    ${parede ? `
    diffuseColor.rgb = mix(diffuseColor.rgb, cfBas * (0.75 + 0.5 * diffuseColor.rgb), cfParK * cfEstr.x * 0.85);
    diffuseColor.rgb *= mix(1.0, 0.7, cfUmid * cfParK);
    roughnessFactor = mix(roughnessFactor, mix(0.93, 0.5, cfUmid * 0.7 + cfSulco * 0.3), cfParK);` : `
    /* chão: variação em 3 escalas, tufos perto, solo exposto, barro e partes úmidas */
    diffuseColor.rgb *= 1.0 + cfVar * (0.55 * cfVMac + 0.3 * cfVMed + 0.15 * (cfNC.b - 0.5) * 2.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.03, 0.78), cfVar * 2.4 * max(cfVMac, 0.0) * (1.0 - cfBaixa));   // manchas secas (capim amarelado)
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.8, 1.0, 0.84), cfBaixa);
    float cfPlano = 1.0 - smoothstep(0.08, 0.3, cfIncl);
    float cfSolo = smoothstep(0.7, 0.86, cfNB.g + (cfNC.a - 0.5) * 0.25) * cfPlano * cfDesg.x;            // solo exposto/poeira
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.24, 0.17) * (0.85 + 0.3 * cfNC.r), cfSolo * 0.75);
    float cfBarro = smoothstep(0.55, 0.8, cfNC.g) * cfUmid * cfDesg.y;                                     // barro nas partes úmidas
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.12, 0.08), cfBarro * 0.6);
    vec2 cfW = mat2(0.83, -0.56, 0.56, 0.83) * cfP.xz + (cfNC.ba - 0.5) * 1.1;   // coordenadas giradas e deformadas: sem grade
    vec4 cfT = texture2D(cfRuido, cfW / 1.3), cfT2 = texture2D(cfRuido, mat2(0.6, 0.8, -0.8, 0.6) * cfP.xz / 0.37);                 // tufos de capim (perto)
    vec4 cfT3 = texture2D(cfRuido, mat2(-0.35, 0.94, -0.94, -0.35) * cfP.xz / 1.9);
    float cfTufo = (cfT.b + cfT3.a) * 0.5 - 0.5, cfTufo2 = cfT2.a - 0.5;                              // duas redes giradas: sem quadradinhos
    diffuseColor.rgb *= 1.0 + cfPerto * cfDesg.z * (cfTufo * 0.7 + cfTufo2 * 0.35) * (1.0 - cfSolo);
    /* touceiras de 3–9 m: capim verde-escuro × palha, visíveis até longe (o mip suaviza sozinho) */
    float cfTouc = smoothstep(0.25, 0.75, (texture2D(cfRuido, cfW / 4.3 + vec2(0.31, 0.77)).b + texture2D(cfRuido, mat2(0.28, 0.96, -0.96, 0.28) * cfP.xz / 6.7).a) * 0.35 + cfNC.b * 0.3);
    diffuseColor.rgb *= mix(1.0, mix(0.8, 1.16, cfTouc), cfDesg.z * 0.8 * (1.0 - cfSolo));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.1, 1.04, 0.72), cfDesg.z * 0.45 * smoothstep(0.6, 0.8, cfNC.a));
    diffuseColor.rgb *= mix(1.0, 0.72, cfUmid * 0.6);
    roughnessFactor = mix(roughnessFactor, 0.55, cfUmid * 0.5 + cfBarro * 0.4);
    float cfRochaM = smoothstep(cfRocha.x, cfRocha.y, cfIncl + (cfNB.b - 0.5) * 0.22);
    diffuseColor.rgb = mix(diffuseColor.rgb, cfBas, cfRochaM);
    roughnessFactor = mix(roughnessFactor, 0.92 - 0.3 * cfSulco - 0.3 * cfUmid, cfRochaM);
    normal = normalize(normal + (viewMatrix * vec4((cfT.r + cfT3.g - 1.0) * 0.3, 0.0, (cfT.g + cfT3.r - 1.0) * 0.3, 0.0)).xyz * cfPerto * cfDesg.z * (1.0 - cfRochaM));`}
    /* relevo dos estratos na luz (paredão) */
    float cfDE = ((cfS1.b - 0.5) * 0.9 + (cfS2.a - 0.5) * 0.6) * cfEstr.y * cfParK;
    normal = normalize(normal + (viewMatrix * vec4(0.0, cfDE, 0.0, 0.0)).xyz);
    #ifdef CF_INVERNO
    float cfNeveM = smoothstep(cfNeve.x, cfNeve.x + 60.0, cfAltM + (cfNB.b - 0.5) * 90.0) * (1.0 - smoothstep(0.12, 0.34, cfIncl));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.93), cfNeveM * cfNeve.y); roughnessFactor = mix(roughnessFactor, 0.5, cfNeveM * cfNeve.y);
    #endif
  }`;
  const MAPA_ANTI = `
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  { vec2 cfUv2 = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv + vec2(0.31, 0.17);
    float cfK = smoothstep(0.3, 0.7, texture2D(cfRuido, cfTerW.xz / cfTerU / 61.0).a) * cfAnti;
    sampledDiffuseColor = mix(sampledDiffuseColor, texture2D( map, cfUv2 ), cfK); }
  diffuseColor *= sampledDiffuseColor;
#endif`;
  const FRAG_FOLHA = `
  { diffuseColor.rgb *= mix(vec3(0.82, 0.86, 0.8), vec3(1.25, 1.2, 0.95), cfInst) * cfFolhaLuz;      // cada árvore com um tom (mais clara/oliva ou mais escura)
 vec3 cfV = normalize(cameraPosition - cfTerW); float cfBack = pow(clamp(dot(-cfV, cfSolDirW), 0.0, 1.0), 5.0);
    totalEmissiveRadiance += diffuseColor.rgb * cfSolCor * cfBack * cfTransl; }`;
  const DECL = "uniform sampler2D cfRuido; uniform float cfTerU, cfVar, cfAltBaixa, cfAltForca, cfAnti, cfTransl; uniform vec3 cfAlt, cfRocha, cfCorRocha, cfNeve, cfSolDirW, cfSolCor; varying vec3 cfTerW; varying vec3 cfTerN; varying float cfInst; uniform vec2 cfPertoM, cfMolh; uniform vec4 cfEstr; uniform vec3 cfDesg; uniform float cfFolhaLuz;\n";

  const tipo = (m) => {
    const ud = m.userData || {}, t = S.ligado && (ud.terreno === "solo" || ud.terreno === "parede") ? ud.terreno : "";
    const f = ud.folhagem ? "f" : "", b = VG.balanco && ud.balanco ? "b" + ud.balanco : "";
    return t || f || b ? t + f + b + (S.inverno ? "i" : "") : "";
  };
  registraGanchoShader({ chave: (m) => "t" + tipo(m),
    injeta(shader, m){
      if(!m.isMeshStandardMaterial) return;
      const k = tipo(m); if(!k) return;
      let vs = shader.vertexShader, fs = shader.fragmentShader;
      if(fs.includes("cfTerW") || !vs.includes("#include <project_vertex>") || !fs.includes("#include <lights_physical_fragment>")) return;
      const ud = m.userData, terr = S.ligado && (ud.terreno === "solo" || ud.terreno === "parede"), parede = ud.terreno === "parede";
      Object.assign(shader.uniforms, UNI);
      if(VG.balanco && ud.balanco && vs.includes("#include <begin_vertex>") && !vs.includes("uVento")){
        Object.assign(shader.uniforms, M.vento.U);
        const alt = (+ud.balanco || 1).toFixed(3);
        vs = vs.replace("#include <common>", "#include <common>\n" + GLSL_VENTO).replace("#include <begin_vertex>", `#include <begin_vertex>
  #ifdef USE_INSTANCING
  { mat3 m3 = mat3(instanceMatrix); float s = length(m3[1]); vec3 wb = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float hf = clamp(position.y / ${alt}, 0.0, 1.2); hf *= hf;
    vec2 dir = normalize(uVento.xy + 1e-4); vec2 wo = dir * ondaVento(wb.xz * 0.35, 1.0) * hf * s * ${alt} * 0.04;
    vec3 l = transpose(m3) * vec3(wo.x, 0.0, wo.y); l /= (s * s); transformed.xz += l.xz; }
  #endif`);
      }
      vs = "varying vec3 cfTerW; varying vec3 cfTerN; varying float cfInst;\n" + vs.replace("#include <project_vertex>", "#include <project_vertex>" + VERT_W);
      fs = (S.inverno && terr ? "#define CF_INVERNO 1\n" : "") + DECL + fs;
      if(terr){
        if(!parede && T.antiRepeticao > 0 && fs.includes("#include <map_fragment>")) fs = fs.replace("#include <map_fragment>", MAPA_ANTI);
        fs = fs.replace("#include <lights_physical_fragment>", FRAG_TERRENO(parede) + "\n#include <lights_physical_fragment>");
      }
      if(ud.folhagem && fs.includes("#include <emissivemap_fragment>")) fs = fs.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>" + FRAG_FOLHA);
      shader.vertexShader = vs; shader.fragmentShader = fs;
      S.mats.add(m);
    } });

  /* altitude real (m) = a + b·y, tirada do DEM pela mesma conta das zonas; sol em coordenadas do mundo para a translucidez */
  const cor = new Color();
  function tick(){
    const Z = M.zonas;
    if(Z && Z.altitudeM){ const a0 = Z.altitudeM(0), a1 = Z.altitudeM(100 * U); if(a0 !== null && a1 !== null && Number.isFinite(a0) && Number.isFinite(a1)){ UNI.cfAlt.value.set(a0, (a1 - a0) / (100 * U), 0); } }
    const E = M.ciclo?.estado; if(E && E.sunDir){ UNI.cfSolDirW.value.copy(E.sunDir).normalize();
      const k = Math.max(0, Math.min(1, E.sunDir.y * 5)); cor.copy(luzes.sol.color).multiplyScalar(luzes.sol.intensity * k); UNI.cfSolCor.value.copy(cor); }
  }
  function info(){ return S.ligado ? "terreno · " + S.mats.size + " materiais" + (S.inverno ? " · inverno" : "") : ""; }
  return { S, UNI, tick, info, nome: "terreno-cinema", semCongelar: true };
}
