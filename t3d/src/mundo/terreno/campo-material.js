import { Vector3, Vector4 } from "three";
import { RECEBIMENTO as K } from "../../visual-config.js";
import { texturaMascara, UV_MASCARA } from "./mascara-fortaleza.js";

/* Campo de altitude do Fortaleza no shader: capim baixo entre palha e oliva, solo exposto e laje de rocha, em coordenadas do mundo.
   É o mesmo código no planalto, no vale do arroio e nas ondulações: as malhas se encontram sem mudar de cor. */
export const CAMPO_U = { uCampoRec: { value: new Vector4(K.centro[0], K.centro[1], K.semArvoresM * 2.94, K.soloExposto) }, uCampoTom: { value: new Vector3(...K.corPalha) }, uCampoOliva: { value: new Vector3(...K.corOliva) }, uMasc: { value: null }, uMascX: { value: UV_MASCARA[0] }, uMascZ: { value: UV_MASCARA[1] } };
const DECL = `varying vec3 vCampoP; uniform vec4 uCampoRec; uniform vec3 uCampoTom, uCampoOliva, uMascX, uMascZ; uniform sampler2D uMasc; uniform float uCampoNorte;
  float cpH(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float cpN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(cpH(i), cpH(i + vec2(1., 0.)), f.x), mix(cpH(i + vec2(0., 1.)), cpH(i + vec2(1., 1.)), f.x), f.y); }`;
const COR = `{
    vec2 p = vCampoP.xz; float a = cpN(p / 210.), b = cpN(p / 47. + 19.), c = cpN(p / 11. + 7.), lum = dot(diffuseColor.rgb, vec3(.3, .55, .15));
    float grao = clamp(lum / .2, .55, 1.5);
    vec3 capim = mix(uCampoTom, uCampoOliva, smoothstep(.3, .72, a * .6 + b * .4)) * mix(1., grao, .7);
    /* no planalto norte a cor do campo já vem no vértice (corDoPlanalto, a mesma da faixa da estrada) */
    diffuseColor.rgb = mix(diffuseColor.rgb, capim, .82 * (1. - uCampoNorte));
    float perto = 1. - smoothstep(uCampoRec.z * .6, uCampoRec.z * 1.5, distance(p, uCampoRec.xy)), e = b * .55 + c * .3 + a * .15;
    float solo = smoothstep(.60, .70, e) * mix(.3, 1., perto) * uCampoRec.w * (1. - .8 * uCampoNorte);
    /* máscara: chão da mata e rocha, com a beira do pixel quebrada por ruído */
    vec3 mp = vec3(p + (vec2(cpN(p / 23.), cpN(p / 23. + 57.)) - .5) * 34., 1.); vec2 mk = texture2D(uMasc, vec2(dot(uMascX, mp), dot(uMascZ, mp))).rg;
    float naMata = smoothstep(.35, .65, mk.r), naRocha = smoothstep(.35, .65, mk.g);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .175, .155) * (.8 + .4 * c), naRocha * .8);
    solo *= 1. - naMata; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .17, .105) * mix(1., grao, .5), solo * .8);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.028, .05, .02), vec3(.05, .075, .03), b * .5 + c * .5), naMata * .9);
    float laje = (1. - naMata) * smoothstep(.77, .82, cpN(p / 29. + 91.) * .7 + c * .3) * mix(.25, 1., perto) * uCampoRec.w * (1. - .8 * uCampoNorte);
    laje *= smoothstep(150., 420., distance(p, uCampoRec.xy));                    // junto ao deck o chão é terra batida
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .185, .17) * mix(1., grao, .6), laje * .85);
  }`;
export function pintaCampo(mat, lado = "sul"){
  mat.userData.terreno = "solo";
  mat.onBeforeCompile = (sh) => {
    CAMPO_U.uMasc.value ||= texturaMascara(); Object.assign(sh.uniforms, CAMPO_U, { uCampoNorte: { value: lado === "norte" ? 1 : 0 } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCampoP;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vCampoP = (modelMatrix * vec4(position, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + DECL).replace("#include <color_fragment>", "#include <color_fragment>\n" + COR);
  };
  mat.customProgramCacheKey = () => "campo-fortaleza-v2"; return mat;
}
