import { CustomBlending, OneFactor, ZeroFactor, MathUtils, MeshPhysicalMaterial, MeshStandardMaterial, ShaderChunk, Color } from "three";
import { ROSTO_PIT } from "../../visual-config.js";

/* ROSTO DO PIT (malhas pit_pele, pit_fios, pit_olhos, pit_dentes e pit_miolo do pit.glb, geradas por tools/pit-modelo/cabeca.mjs)
   • materiais: pele com luz que passa um pouco pela borda da sombra, fios com brilho alongado e claridade contra o sol, olho com córnea molhada;
   • expressões por morph target: piscada, sorriso, fala, esforço e surpresa. A barba tem os mesmos alvos e acompanha a boca; */

const EH = /^(Pele_rosto|Fios_barba|Fios_manto|Fios_tufo|Olho|Dente|Miolo_barba)/;
export const ehRosto = (m) => EH.test(m?.name || "");

/** material de acabamento de cada parte do rosto (antes do shader comum do Pit) */
export function materialRosto(m){
  const b = { name: m.name, map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, roughnessMap: m.roughnessMap, roughness: m.roughness, metalness: 0, vertexColors: m.vertexColors, color: m.color };
  if(/^Pele/.test(m.name)) return new MeshPhysicalMaterial({ ...b, specularIntensity: .62, sheen: .18, sheenRoughness: .55, sheenColor: new Color(.8, .42, .32) });
  if(/^Fios/.test(m.name)) return new MeshPhysicalMaterial({ ...b, roughness: .62, anisotropy: .5, anisotropyRotation: Math.PI / 2, specularIntensity: .10, specularColor: new Color(1, .74, .52), alphaTest: ROSTO_PIT.corteFio, alphaToCoverage: true, side: 2,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor });
  if(/^Olho/.test(m.name)) return new MeshPhysicalMaterial({ ...b, roughness: .30, clearcoat: 1, clearcoatRoughness: .04 });
  if(/^Dente/.test(m.name)) return new MeshPhysicalMaterial({ ...b, roughness: .35, clearcoat: .5, clearcoatRoughness: .2, side: 2 });
  return new MeshStandardMaterial(b);
}
/* de raspão os fios da folha se fecham uns sobre os outros: sem isto, o fundo aparece pelos vãos e vira pontinho claro no contorno da barba */
const BEIRA = "diffuseColor.a = mix(diffuseColor.a, vColor.a, smoothstep(.55, .25, abs(dot(normalize(vNormal), normalize(vViewPosition)))));\n ";
/** liga a passagem de luz da pele e dos fios e o balanço da barba. Chamar DEPOIS de preparaMaterial (encadeia o shader) */
export function luzDoRosto(m, V){
  const fio = /^Fios/.test(m.name), manto = /^Fios_manto/.test(m.name), tufo = /^Fios_tufo/.test(m.name), pele = /^Pele/.test(m.name); if(!fio && !pele) return m;
  const antes = m.onBeforeCompile, cor = fio ? "vec3(.52,.33,.20)" : "vec3(.55,.13,.06)", larg = fio ? ".55" : ".28", forca = fio ? ROSTO_PIT.luzFio : ROSTO_PIT.luzPele;
  m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.uniforms.uBrisa = V;
    s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_pars_fragment>", ShaderChunk.lights_physical_pars_fragment.replace("vec3 irradiance = dotNL * directLight.color;", `float cfW = saturate((dot(geometryNormal, directLight.direction) + ${larg}) / (1. + ${larg})); vec3 irradiance = (vec3(dotNL) + ${cor} * ${forca.toFixed(3)} * max(0., cfW - dotNL)) * directLight.color;${fio ? " irradiance *= mix(vec3(1.), vec3(1.24, 1.10, 1.), smoothstep(.60, 1., dotNL));" : ""}`));
    /* em ângulo rasante o brilho direto estoura e vira risco branco no contorno do nariz e no canto da boca: fica limitado */
    if(pele) s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n reflectedLight.directSpecular = clamp(reflectedLight.directSpecular, vec3(0.), vec3(.35)); reflectedLight.indirectSpecular = clamp(reflectedLight.indirectSpecular, vec3(0.), vec3(.35));");
    if(fio){ s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", ShaderChunk.normal_fragment_begin.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;"));   // cartões iluminados pelos dois lados do mesmo jeito
      /* pontas suaves: com suavização de tela (PC) a transparência do fio vira cobertura; sem ela (celular), corte simples */
      const suaviza = !!r.getContextAttributes()?.antialias; s.fragmentShader = s.fragmentShader.replace("#include <alphatest_fragment>", (manto ? BEIRA : "") + (suaviza ? (tufo ? "diffuseColor.a = smoothstep(.02, 1., diffuseColor.a);" : "diffuseColor.a = smoothstep(.08, .80, diffuseColor.a);") + " if(diffuseColor.a < .06) discard;" : "if(diffuseColor.a < alphaTest) discard;"));
      s.vertexShader = "uniform vec4 uBrisa;\n" + s.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\n transformed += uBrisa.xyz * _fx.x * (.6 + .4 * sin(uBrisa.w * 5.3 + _fx.w * 9.));"); } };
  m.customProgramCacheKey = () => "rosto-" + (manto ? "manto" : tufo ? "tufo" : fio ? "fio" : "pele"); m.needsUpdate = true; return m;
}

const suave = (t) => t * t * (3 - 2 * t);
export function criarRosto(modelo, V = { value: { x: 0, y: 0, z: 0, w: 0 } }){
  const malhas = []; modelo.traverse(o => { if(o.isMesh && o.morphTargetInfluences && o.morphTargetDictionary?.piscar !== undefined) malhas.push(o);
    if(o.isMesh && /^Fios/.test(o.material?.name)) o.castShadow = false; });   // a sombra da barba vem do volume de baixo; fio sombreando fio formava manchas em gomos
  const E = { t: 0, prox: 2.4, pisca: 1, valor: { piscar: 0, sorriso: 0, fala: 0, esforco: 0, surpresa: 0 }, alvo: { sorriso: 0, fala: 0, esforco: 0, surpresa: 0 }, susto: 0, sorrisoEm: 9, sorriso: 0, falaAte: 0, V };
  const aplica = () => { for(const m of malhas) for(const [k, i] of Object.entries(m.morphTargetDictionary)) m.morphTargetInfluences[i] = E.valor[k] || 0; };
  /** fixa uma expressão (prints e cenas): E.fixa({ sorriso: 1 }) · E.fixa(null) volta ao automático */
  E.fixa = (v) => { E.preso = v; if(v){ for(const k of Object.keys(E.valor)) E.valor[k] = v[k] || 0; aplica(); } };
  E.fala = (s = 2) => { E.falaAte = E.t + s; }; E.assusta = () => { E.susto = 1; }; E.sorri = (s = 2.5) => { E.sorriso = s; };
  E.tick = (dt, { vel = 0, voando = false, caindo = false } = {}) => { E.t += dt; V.value.w = E.t; if(E.preso || !malhas.length) return;
    E.prox -= dt; if(E.prox <= 0 && E.pisca >= 1){ E.pisca = 0; E.prox = Math.random() < .15 ? .28 : 2 + Math.random() * 4; } if(E.pisca < 1) E.pisca = Math.min(1, E.pisca + dt / .17);
    E.sorrisoEm -= dt; if(E.sorrisoEm <= 0){ E.sorrisoEm = 22 + Math.random() * 26; if(vel < .3 && !voando) E.sorriso = 2.6; } E.sorriso = Math.max(0, E.sorriso - dt); E.susto = Math.max(0, E.susto - dt * 1.1);
    const A = E.alvo, calmo = vel < 2 && !caindo; A.sorriso = E.sorriso > .4 && calmo ? .8 : 0; A.esforco = voando ? .25 : MathUtils.clamp((vel - 5) / 5, 0, .75); A.surpresa = Math.max(caindo ? .6 : 0, suave(Math.min(1, E.susto * 1.6)) * .9); A.fala = E.t < E.falaAte ? .25 + .45 * Math.abs(Math.sin(E.t * 9.3) * Math.sin(E.t * 5.1 + 1)) : 0;
    for(const k of Object.keys(A)) E.valor[k] += (A[k] - E.valor[k]) * (1 - Math.exp(-dt * (k === "fala" ? 18 : 6))); const p = E.pisca; E.valor.piscar = p >= 1 ? 0 : p < .4 ? suave(p / .4) : 1 - suave((p - .4) / .6); aplica(); };
  return E;
}
