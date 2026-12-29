import { Color, MathUtils, Mesh, Quaternion, ShaderMaterial, AdditiveBlending, Skeleton, SkinnedMesh, Vector3, Group } from "three";
import { ARMADURA_PIT } from "../../visual-config.js";

/* ARMADURA DO PIT (assets/personagens/pit-armadura.glb, gerada por tools/pit-modelo/gera-armadura.mjs)
   • Usa os ossos do PRÓPRIO corpo do Pit: a malha técnica dobra com ele e cada placa tem um osso só dela, filho do osso certo.
     Por isso nenhuma animação precisa ser refeita e nenhuma placa "escorrega".
   • Luz das fendas em HDR (emissão acima de 1), com o brilho que ela joga nas placas vizinhas (atributo _FX, calculado no gerador)
     e um halo barato (casca aditiva), sem pós-processamento: serve no celular.
   • Tudo é controlado por números (E): roupa que se desfaz, malha que cresce do peito, placas, luz e visor. A transformação só anima esses números. */

const limita = MathUtils.clamp, mistura = MathUtils.lerp, suave = MathUtils.smoothstep;
export const GRUPOS = ["pés", "pernas", "quadril", "tronco", "costas", "ombros", "braços", "mãos", "capacete"];
export function grupoDaPlaca(nome){
  const n = nome.replace(/^P_/, "").replace(/_[LRC]$/, "");
  if(/^(bico|peito_pe|calcanhar)$/.test(n)) return 0; if(/^(canela|panturrilha|joelho|coxa)/.test(n)) return 1; if(/^(cinto|pelve|quadril|gluteo)/.test(n)) return 2;
  if(/^(trapezio|omoplata|dorsal|lombar|coluna|mochila)/.test(n)) return 4; if(/^ombro/.test(n)) return 5; if(/^(biceps|triceps|cotovelo|ante)/.test(n)) return 6; if(n === "mao") return 7; if(/^(elmo|crista|orelha|queixo|viseira)$/.test(n)) return 8; return 3;
}

/* ---------- materiais: um só trecho de shader, com variações por define ---------- */
const TIPO = { corpo: 1, malha: 2, placa: 3, luz: 4, visor: 5 };
export function preparaMaterial(m, tipo, U){
  m.defines = { ...(m.defines || {}), CF_PIT: TIPO[tipo] };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = "attribute vec4 _fx; varying vec4 vFx;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vFx = _fx;");
    s.fragmentShader = `varying vec4 vFx; uniform vec3 uCorLuz; uniform float uLuz, uAcende, uOnda, uDano, uT, uTraje, uDespe, uCabeca, uCasco, uVisor, uSolda, uPeito;
float cfOnda(float d){ float a = smoothstep(d - .10, d + .02, uAcende); float o = exp(-pow((d - uOnda) / .06, 2.)); float f = 1. - uDano * step(.45, fract(sin(floor(uT * 26.) * 12.9 + floor(d * 9.)) * 437.5)); return (a + o * 2.2 * a) * f; }
` + s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
 float cfBorda = 0.;
 #if CF_PIT == 1
  float cfN = vFx.w * .10, cfQ = vFx.z > .9 ? uCabeca : uCasco, cfD = vFx.z > .5 ? cfQ * 1.2 - vFx.w - .001 : uDespe * 1.15 - vFx.y - cfN;
  if(cfD > 0.) discard; cfBorda = smoothstep(-.05, 0., cfD) * step(.001, vFx.z > .5 ? cfQ : uDespe);
 #elif CF_PIT == 2
  float cfD = uTraje * 1.15 - vFx.y - vFx.w * .10; if(cfD <= 0.) discard; cfBorda = (1. - smoothstep(0., .06, cfD)) * step(uTraje, .999);
 #endif`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
 #if CF_PIT == 3
  roughnessFactor = mix(.30 + .16 * vFx.w, roughnessFactor + (vFx.w - .5) * .22, vColor.a);
 #endif`).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
 #if CF_PIT == 3
  metalnessFactor = mix(.92, metalnessFactor, vColor.a);
 #endif`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 totalEmissiveRadiance += uCorLuz * cfBorda * 5.;
 #if CF_PIT < 3
  totalEmissiveRadiance += uCorLuz * uPeito * (exp(-pow(vFx.y / .075, 2.)) * 1.5 + exp(-pow(vFx.y / .15, 2.)) * .14);
 #endif
 #if CF_PIT == 2 || CF_PIT == 3
  totalEmissiveRadiance += uCorLuz * vFx.x * (.20 * uLuz * cfOnda(vFx.y) + uSolda * 1.6);
 #elif CF_PIT == 4
  totalEmissiveRadiance += uCorLuz * (uLuz * cfOnda(vFx.y) + uSolda * 6.) + .02 * uCorLuz;
 #elif CF_PIT == 5
  totalEmissiveRadiance += uCorLuz * uVisor * (.015 + .30 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.));
 #endif`); };
  m.userData = { ...m.userData, semDetalhe: true }; m.needsUpdate = true; return m;
}
export const uniformesPit = () => ({ uCorLuz: { value: new Color(ARMADURA_PIT.corLuz) }, uLuz: { value: 0 }, uAcende: { value: 0 }, uOnda: { value: -1 }, uDano: { value: 0 }, uT: { value: 0 }, uTraje: { value: 0 }, uDespe: { value: 0 }, uCabeca: { value: 0 }, uCasco: { value: 0 }, uVisor: { value: 0 }, uSolda: { value: 0 }, uPeito: { value: 0 } });

function materialHalo(U){ return new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...U, uInfla: { value: ARMADURA_PIT.haloM } },
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
attribute vec4 _fx; varying vec4 vFx; varying vec3 vN, vV; uniform float uInfla;
void main(){ vFx = _fx;
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vec4 mundo = modelMatrix * vec4(transformed, 1.); vec3 n = normalize(mat3(modelMatrix) * objectNormal); mundo.xyz += n * uInfla;
 vec4 mv = viewMatrix * mundo; vN = normalize(mat3(viewMatrix) * n); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;
 #include <logdepthbuf_vertex>
}`,
  fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
varying vec4 vFx; varying vec3 vN, vV; uniform vec3 uCorLuz; uniform float uLuz, uAcende, uSolda;
void main(){
 #include <logdepthbuf_fragment>
 float f = pow(clamp(dot(vN, vV), 0., 1.), 2.6), a = smoothstep(vFx.y - .10, vFx.y + .02, uAcende); gl_FragColor = vec4(uCorLuz * f * (.030 * uLuz * a + uSolda * .5), 1.); }` }); }

const v = new Vector3(), q = new Quaternion();

/** R = registro do avatar (avatar-glb.js); g = arquivo carregado (já clonado) */
export function criarArmaduraPit(M, R, cena, { halo = true } = {}){
  const U = R.U, corpo = {}, placas = [], malhas = []; R.modelo.traverse(o => { if(o.isBone) corpo[o.name] = o; });
  const ossos = [], pele = []; cena.traverse(o => { if(o.isBone) ossos.push(o); if(o.isSkinnedMesh) pele.push(o); });
  const troca = new Map(); for(const b of ossos) if(corpo[b.name]) troca.set(b, corpo[b.name]);
  for(const b of ossos){ if(troca.has(b)) continue; const pai = troca.get(b.parent); if(!pai) continue; troca.set(b, b); placas.push({ osso: b, pai, nome: b.name, grupo: grupoDaPlaca(b.name), base: b.position.clone(), giro: b.quaternion.clone() }); }
  for(const p of placas) p.pai.add(p.osso);
  for(const m of pele){ const n = m.material.name, tipo = /Malha/.test(n) ? "malha" : /Luz/.test(n) ? "luz" : /Viseira/.test(n) ? "visor" : "placa", l = /_lod(\d)(?:_\d+)?$/i.exec(m.name);
    const mat = m.material.clone(); if(tipo === "luz"){ mat.color.set(0x05100a); mat.vertexColors = false; } if(tipo === "visor") mat.envMapIntensity = 1.4; m.material = preparaMaterial(mat, tipo, U);
    m.castShadow = tipo !== "luz"; m.receiveShadow = true; m.frustumCulled = false; R.modelo.add(m); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1);
    m.bind(new Skeleton(m.skeleton.bones.map(b => troca.get(b) || b), m.skeleton.boneInverses), m.bindMatrix); const e = { o: m, n: l ? +l[1] : 0, arm: true }; R.lods.push(e); malhas.push(m);
    if(tipo === "luz" && halo && e.n < 2){ const h = new SkinnedMesh(m.geometry, materialHalo(U)); h.name = m.name + "_halo"; h.bind(m.skeleton, m.bindMatrix); h.frustumCulled = false; h.renderOrder = 3; R.modelo.add(h); R.lods.push({ o: h, n: e.n, arm: true }); malhas.push(h); } }
  placas.sort((a, b) => a.grupo - b.grupo);

  const A = { U, placas, malhas, visivel: false, inteira: false, t: 0, dano: 0, voo: 0, base: 1, cardputer: null };
  /** posição de uma placa: k = 0 longe … 1 encaixada; desvio em metros no espaço do avatar */
  A.placa = (p, k, desvio, giro, escala = 1) => { if(k >= 1){ p.osso.position.copy(p.base); p.osso.quaternion.copy(p.giro); p.osso.scale.setScalar(escala); return; }
    p.pai.getWorldQuaternion(q).invert(); v.copy(desvio).applyQuaternion(R.AV.av.getWorldQuaternion(new Quaternion())).applyQuaternion(q); p.osso.position.copy(p.base).add(v); p.osso.quaternion.copy(p.giro).multiply(giro); p.osso.scale.setScalar(Math.max(.0001, escala)); };
  A.mostra = (sim) => { A.visivel = sim; };
  /** estados completos, sem animação */
  A.montada = () => { A.visivel = A.inteira = true; for(const p of placas) A.placa(p, 1); U.uTraje.value = 1; U.uDespe.value = 1; U.uCabeca.value = 1; U.uCasco.value = 1; U.uAcende.value = 1.2; U.uOnda.value = -1; U.uVisor.value = 1; U.uSolda.value = U.uPeito.value = 0; U.uLuz.value = ARMADURA_PIT.luz.parado; A.base = 1; };
  A.solta = () => { A.visivel = A.inteira = false; U.uTraje.value = 0; U.uDespe.value = 0; U.uCabeca.value = 0; U.uCasco.value = 0; U.uAcende.value = 0; U.uOnda.value = -1; U.uVisor.value = 0; U.uSolda.value = U.uPeito.value = 0; };
  A.levaDano = (f = 1) => { A.aoDano?.(); A.dano = Math.max(A.dano, limita(f, .3, 1)); };
  /* pulso lento parado, forte no voo, falha ao levar dano */
  A.tick = (dt, empuxo = 0) => { A.t += dt; A.voo += (limita(empuxo, 0, 1) - A.voo) * (1 - Math.exp(-dt * 3)); A.dano = Math.max(0, A.dano - dt / ARMADURA_PIT.danoS); U.uT.value = A.t; U.uDano.value = A.dano * .85;
    const C = ARMADURA_PIT.luz, pulso = 1 + C.pulso * Math.sin(A.t * Math.PI * 2 / C.periodoS) * (1 - A.voo * .7); U.uLuz.value = mistura(C.parado, C.voo, A.voo) * pulso * A.base; };
  /* aparelho com tela na mão esquerda: acompanha a mão do corpo novo */
  A.aparelho = (sim) => { const c = R.AV.pitVisual?.cardputer, mao = R.ossos.maoE; if(!c || !mao) return; if(!A.cardputer){ const g = new Group(); g.name = "pit-aparelho"; const C = ARMADURA_PIT.aparelho; g.scale.setScalar(C.escala / R.escala); g.position.set(...C.pos); g.rotation.set(...C.giro); mao.add(g); A.cardputer = { g, c, pai: c.parent, pos: c.position.clone(), rot: c.rotation.clone() }; c.userData.efeito = true; c.traverse(o => { if(o.userData.camadaGLB !== undefined){ o.layers.mask = o.userData.camadaGLB; delete o.userData.camadaGLB; } }); }
    const K = A.cardputer; if(sim && c.parent !== K.g){ K.g.add(c); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); } else if(!sim && c.parent === K.g){ K.pai.add(c); c.position.copy(K.pos); c.rotation.copy(K.rot); } };
  A.solta(); return A;
}
void suave; void Mesh;
