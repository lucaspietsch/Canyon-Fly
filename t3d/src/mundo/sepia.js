import { Material } from "three";

/* ============================================================================================================
   SÉPIA DE 1950 POR MATERIAL (pedido do Lucas): antes o filtro CSS deixava a tela INTEIRA em sépia. Agora o sépia entra no fim do
   shader de cada material da cena (o que inclui <dithering_fragment>), então o CÉU (ShaderMaterial próprio, com estrelas, Via Láctea
   e a aurora violeta) continua colorido. Um material pode ficar colorido também com material.userData.semSepia = true (ex.: vitrais).
   Ligar/desligar: aplicaSepia(true | false). Funciona junto com os onBeforeCompile que cada sistema já tem (encadeia).
   ============================================================================================================ */
export const SEPIA = { value: 0 };
/* ganchos de shader (plano visual): outros módulos acrescentam trechos aos shaders padrão do three.js pelo mesmo encadeamento.
   Cada gancho: { injeta(shader, material), chave(material) → texto que separa o cache de programas }. */
export const GANCHOS_SHADER = [];
export function registraGanchoShader(g){ GANCHOS_SHADER.push(g); return g; }
const alvoSepia = { v: 0 };
const injeta = (shader, mat) => {
  if(mat && mat.userData && mat.userData.semSepia) return;
  if(!shader.fragmentShader.includes("#include <dithering_fragment>")) return;
  if(shader.fragmentShader.includes("uniform float cfSepia")) return;      // já injetado (material que reaproveita o onBeforeCompile de outro): injetar de novo redefinia cfSepia e o shader não compilava
  shader.uniforms.cfSepia = SEPIA;
  shader.fragmentShader = "uniform float cfSepia;\n" + shader.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
  if(cfSepia > 0.001){ vec3 cfC = gl_FragColor.rgb; vec3 cfS = vec3(dot(cfC, vec3(.393, .769, .189)), dot(cfC, vec3(.349, .686, .168)), dot(cfC, vec3(.272, .534, .131)));
    cfS = mix(vec3(dot(cfS, vec3(.299, .587, .114))), cfS, .8); gl_FragColor.rgb = mix(cfC, (cfS - .5) * .95 + .5, cfSepia * .65); }`);
};
/* encadeia com o onBeforeCompile de cada material (getter/setter no protótipo) e separa o cache de programas por hook original */
if(!Material.prototype.__cfSepia){
  Material.prototype.__cfSepia = true;
  const proto = Material.prototype;
  Object.defineProperty(proto, "onBeforeCompile", { configurable: true,
    get(){ const f = this.__cfObc; const self = this; return this.__cfWrap || (this.__cfWrap = function(shader, renderer){ if(f) f.call(self, shader, renderer); for(const g of GANCHOS_SHADER){ try{ g.injeta(shader, self); }catch(e){ console.warn('gancho de shader', e); } } injeta(shader, self); }); },
    set(f){ this.__cfObc = f; this.__cfWrap = null; } });
  const ck = proto.customProgramCacheKey;
  proto.customProgramCacheKey = function(){ let g = ""; for(const h of GANCHOS_SHADER) g += h.chave(this) + "|"; return "cf|" + (this.__cfObc ? this.__cfObc.toString() : "") + "|" + (this.userData && this.userData.semSepia ? 1 : 0) + "|" + g + (ck && ck !== proto.customProgramCacheKey ? "" : ""); };
}
export function aplicaSepia(on){ alvoSepia.v = on ? 1 : 0; }
/* transição suave (chamar a cada quadro) */
export function tickSepia(dt){ SEPIA.value += (alvoSepia.v - SEPIA.value) * Math.min(1, dt * 3); if(Math.abs(SEPIA.value - alvoSepia.v) < .002) SEPIA.value = alvoSepia.v; }
