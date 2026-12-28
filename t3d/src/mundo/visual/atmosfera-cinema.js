import { Vector2, Vector3, Vector4, Color } from "three";
import { registraGanchoShader } from "../sepia.js";
import { nivelVisual } from "../../visual-config.js";
import { U } from "../config.js";
import { texturaDetalhe } from "./luz-cinema.js";

/* ============================================================================================================
   ETAPA 3 (plano cinema) — ATMOSFERA E ÁGUA (valores em src/visual-config.js, blocos "atmosfera" e "agua")
   Tudo por shader, sem passo de pós-processamento (o céu, a névoa da manhã e os efeitos continuam iguais):
   • Perspectiva aérea: a névoa de todos os materiais passa a ser física — o ar entre a câmera e o objeto
     acumula com a distância (as montanhas ao longe clareiam e azulam). A névoa exponencial antiga continua por
     baixo (ela esconde o fim do terreno carregado no horizonte).
   • Névoa de vale: densidade que cresce exponencialmente para baixo (altitude real do DEM). A conta é a integral
     exata ao longo do raio, então olhar do alto da borda para o fundo do cânion atravessa o ar úmido do vale, e
     quem está no fundo vê as paredes sumirem na umidade.
   • Raios de sol (sutil): o ar fica mais claro e dourado olhando para o lado do sol (espalhamento para frente).
     Não há feixes recortados pelas sombras: isso exigiria um passo de pós-processamento.
   • Água (materiais com userData.agua e atributo cfFluxo = [metros ao longo, 0–1 através do leito]):
     cor pela profundidade (raso nas margens deixa ver o leito, fundo verde-escuro no meio), Fresnel (rasante
     reflete o céu e fica opaco, de cima fica transparente), ondas em 3 escalas correndo com a correnteza e
     espuma nas margens e em listras de correnteza. A reflexão vem da luz do céu (IBL) da Etapa 1.
   A névoa linear das lendas (Fog) não muda.
   ============================================================================================================ */

export function criarAtmosferaCinema(M, luzes){
  const qualidade = M.H.desempenho?.qualidade || "media", V = nivelVisual(qualidade), A = V.atmosfera, AG = V.agua;
  const UNI = {
    caU: { value: U }, caAlt: { value: new Vector2(0, 1 / U) },
    caAr: { value: new Vector3(A.aereaPorKm, A.mie, A.mieExpoente) },
    caVale: { value: new Vector3(A.vale.densidadePorKm, A.vale.alturaEscalaM, A.vale.altitudeFundoM) },
    caSol: { value: new Vector3(0, 1, 0) }, caSolCor: { value: new Color(0, 0, 0) }, caCorVale: { value: new Color().fromArray(A.vale.cor) },
    caRuido: { value: null }, caT: { value: 0 },
    caAguaCor: { value: new Vector4(...AG.corFundo, 0) }, caAguaRaso: { value: new Color().fromArray(AG.corRaso) },
    caAguaP: { value: new Vector4(AG.ondas, AG.espuma, AG.velocidade, AG.opacidadeMin) }
  };
  const S = { mats: new Set(), agua: new Set(), atm: A.ligado, aguaOn: AG.ligado };
  UNI.caRuido.value = texturaDetalhe();

  /* ---------------- névoa física (substitui o fog_fragment de todos os materiais com névoa) ---------------- */
  const NEVOA_FRAG = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
  {
    vec3 caV = caFogW - cameraPosition; float caL = max(length(caV), 1e-3); vec3 caDir = caV / caL;
    float caD = caL / caU / 1000.0;                                                       // km
    float caHc = caAlt.x + cameraPosition.y * caAlt.y, caHp = caAlt.x + caFogW.y * caAlt.y; // altitudes reais (m)
    caHc = max(caHc, caVale.z); caHp = max(caHp, caVale.z);                               // abaixo do fundo de referência a névoa não adensa mais (o sul do cânion ficava branco)
    float caDl = clamp((caHp - caHc) / caVale.y, -30.0, 30.0);
    float caK = abs(caDl) < 1e-3 ? 1.0 - 0.5 * caDl : (1.0 - exp(-caDl)) / caDl;
    float caVal = caVale.x * exp(clamp(-(caHc - caVale.z) / caVale.y, -30.0, 12.0)) * caD * caK;     // névoa de vale (integral exata)
    float caExp = vFogDepth * fogDensity;                                                  // névoa antiga (esconde o horizonte)
    float caOpt = caExp * caExp + caAr.x * caD + caVal;
    float caF = 1.0 - exp(-caOpt);
    float caMie = pow(max(dot(caDir, caSol), 0.0), caAr.z) * caAr.y;
    vec3 caCol = mix(fogColor, caCorVale * (0.35 + 0.65 * dot(fogColor, vec3(0.333))) * 1.6, clamp(caVal / max(caOpt, 1e-4), 0.0, 1.0) * 0.6);
    caCol += caSolCor * caMie;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, caCol, caF);
  }
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
  #endif
#endif`;
  const NEVOA_DECL_F = "varying vec3 caFogW; uniform float caU; uniform vec2 caAlt; uniform vec3 caAr, caVale, caSol, caSolCor, caCorVale;\n";

  /* ---------------- água ---------------- */
  const AGUA_FRAG = `
  {
    vec2 caF = caFluxo; float caT2 = caT * caAguaP.z;
    
#ifdef CA_PROF
    float caBorda = clamp(caLeito.x, 0.0, 1.0);                                            // Etapa 2 do rio: profundidade real do leito
#else
    float caBorda = clamp(min(caF.y, 1.0 - caF.y) * 2.0, 0.0, 1.0);
#endif
                          // 0 margem · 1 meio
    vec4 caN1 = texture2D(caRuido, vec2(caF.x / 9.0 - caT2 * 0.11, caF.y * 1.3));           // correnteza (estica no sentido do fluxo)
    vec4 caN2 = texture2D(caRuido, caAguaW.xz / caU / 2.7 + caT2 * vec2(0.031, 0.047));
    vec4 caN3 = texture2D(caRuido, caAguaW.xz / caU / 0.83 - caT2 * vec2(0.061, 0.023));
    vec2 caG = ((caN1.rg - 0.5) * 0.5 + (caN2.rg - 0.5) * 0.35 + (caN3.rg - 0.5) * 0.25) * caAguaP.x;
    vec3 caNW = normalize(vec3(caG.x, 1.0, caG.y));
    normal = normalize((viewMatrix * vec4(caNW, 0.0)).xyz);
    vec3 caVw = normalize(cameraPosition - caAguaW);
    float caFr = pow(1.0 - clamp(dot(caNW, caVw), 0.0, 1.0), 5.0);                          // Fresnel (rasante → espelho)
    float caProf = smoothstep(0.0, 0.85, caBorda + (caN2.b - 0.5) * 0.25);
    vec3 caCor = mix(caAguaRaso, caAguaCor.rgb, caProf);
    float caEsp = smoothstep(0.14, 0.0, caBorda + (caN3.b - 0.5) * 0.3) * smoothstep(0.42, 0.68, caN2.a * 0.6 + caN1.b * 0.4) * 0.7   // espuma quebrada junto às pedras da margem
                + smoothstep(0.78, 0.92, caN1.a) * 0.22 * caProf;                             // listras de correnteza
#ifdef CA_PROF
    caEsp += caLeito.y * smoothstep(0.46, 0.66, caN1.g * 0.55 + caN3.r * 0.25 + caN2.g * 0.25) * 0.9;     // água branca só nas corredeiras
#endif
    caEsp = clamp(caEsp * caAguaP.y, 0.0, 1.0);
    diffuseColor.rgb = mix(caCor, vec3(0.72, 0.76, 0.75), caEsp);
    float caBeira = smoothstep(0.0, 0.25, caBorda);                                        // a beira some no barranco (sem linha dura)
    diffuseColor.a = clamp(mix(mix(caAguaP.w, 0.9, caProf), 1.0, caFr) * caBeira + caEsp * 0.8, 0.0, 1.0);
    roughnessFactor = mix(0.05 + 0.08 * (1.0 - caProf), 0.75, caEsp);
    metalnessFactor = 0.0;
  }`;
  const AGUA_DECL_F = "varying vec2 caFluxo; varying vec3 caAguaW; uniform sampler2D caRuido; uniform float caT; uniform vec4 caAguaCor, caAguaP; uniform vec3 caAguaRaso;\n";

  registraGanchoShader({ chave: (m) => "a" + (S.atm ? 1 : 0) + (S.aguaOn && m.userData?.agua ? (m.userData.aguaProf ? "wp" : "w") : ""),
    injeta(shader, m){
      let vs = shader.vertexShader, fs = shader.fragmentShader;
      if(S.atm && fs.includes("#include <fog_fragment>") && vs.includes("#include <fog_vertex>") && vs.includes("mvPosition") && !fs.includes("caFogW")){
        vs = "varying vec3 caFogW;\n" + vs.replace("#include <fog_vertex>", "#include <fog_vertex>\n#ifdef USE_FOG\n caFogW = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif");
        fs = NEVOA_DECL_F + fs.replace("#include <fog_fragment>", NEVOA_FRAG);
        Object.assign(shader.uniforms, { caU: UNI.caU, caAlt: UNI.caAlt, caAr: UNI.caAr, caVale: UNI.caVale, caSol: UNI.caSol, caSolCor: UNI.caSolCor, caCorVale: UNI.caCorVale });
        S.mats.add(m);
      }
      if(S.aguaOn && m.userData?.agua && m.isMeshStandardMaterial && fs.includes("#include <lights_physical_fragment>") && !fs.includes("caFluxo")){
        vs = "attribute vec2 cfFluxo; varying vec2 caFluxo; varying vec3 caAguaW;\n" + vs.replace("#include <project_vertex>", "#include <project_vertex>\n caFluxo = cfFluxo; caAguaW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        fs = AGUA_DECL_F + fs.replace("#include <lights_physical_fragment>", AGUA_FRAG + "\n#include <lights_physical_fragment>");
        if(m.userData.aguaProf){ vs = "attribute vec2 cfLeito; varying vec2 caLeito;\n" + vs.replace("caFluxo = cfFluxo;", "caFluxo = cfFluxo; caLeito = cfLeito;"); fs = "#define CA_PROF\nvarying vec2 caLeito;\n" + fs; }
        Object.assign(shader.uniforms, { caRuido: UNI.caRuido, caT: UNI.caT, caAguaCor: UNI.caAguaCor, caAguaRaso: UNI.caAguaRaso, caAguaP: UNI.caAguaP });
        if(!fs.includes("uniform float caU;")) { fs = "uniform float caU;\n" + fs; shader.uniforms.caU = UNI.caU; }
        S.agua.add(m);
      }
      shader.vertexShader = vs; shader.fragmentShader = fs;
    } });

  const cor = new Color();
  function tick(dt, J){
    UNI.caT.value = (UNI.caT.value + dt) % 3600;
    const Z = M.zonas;
    if(Z && Z.altitudeM){ const a0 = Z.altitudeM(0), a1 = Z.altitudeM(100 * U); if(Number.isFinite(a0) && Number.isFinite(a1)) UNI.caAlt.value.set(a0, (a1 - a0) / (100 * U)); }
    { const y = J?.y, L = A.vale.litoral; if(L && Number.isFinite(y)){ const h = UNI.caAlt.value.x + y * UNI.caAlt.value.y, k = Math.max(0, Math.min(1, (h - L.abaixoM) / (L.normalM - L.abaixoM))); UNI.caVale.value.x = A.vale.densidadePorKm * (L.fator + (1 - L.fator) * k * k * (3 - 2 * k)); } }   // no litoral (Praia Grande, Jacinto Machado) a névoa do vale afina
    const E = M.ciclo?.estado; if(E && E.sunDir){ UNI.caSol.value.copy(E.sunDir).normalize();
      const k = Math.max(0, Math.min(1, (E.sunDir.y + .03) * 6)); cor.copy(luzes.sol.color).multiplyScalar(k * .55); UNI.caSolCor.value.copy(cor); }
  }
  function info(){ return (S.atm ? "atmosfera · " + S.mats.size + " materiais" : "") + (S.aguaOn ? " · água " + S.agua.size : ""); }
  return { S, UNI, tick, info, nome: "atmosfera-cinema", semCongelar: true };
}
