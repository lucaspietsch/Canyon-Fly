import { BufferGeometry, Float32BufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D, Color, Mesh } from "three";
import { hashCampo } from "./campos-perfil.js";
import { geoPedra, PICO_XZ } from "./pico-jararaca.js";
import { PORT } from "../../portico.js";
import { RECEBIMENTO as K, PICO_JARARACA } from "../../visual-config.js";

/* ============================================================================================================
   RECEBIMENTO DA TIROLESA: campo nativo baixo, solo exposto e rocha, sem árvores (medidas em visual-config.js, bloco RECEBIMENTO).
   semArvores() é a regra única: a distribuição das árvores, o piso escuro da mata, os xaxins e a colisão passam por ela, em todas as qualidades.
   Vale para o planalto; a mata do fundo do vale, embaixo dos cabos, é outra camada (cenario.js) e continua.
   ============================================================================================================ */
const U = 2.94, Z0 = PORT.z7, Z1 = Math.max(...PORT.zs);
export const zonaRecebimento = (x, z) => Math.hypot(x - K.centro[0], z - K.centro[1]) < K.semArvoresM * U;
export const corredorCabos = (x, z) => Math.hypot(Math.max(PORT.x - x, 0, x - PORT.lanca), Math.max(Z0 - z, 0, z - Z1)) < K.corredorM * U;
export const cumeDoPico = (x, z) => Math.hypot(x - PICO_XZ[0], z - PICO_XZ[1]) < PICO_JARARACA.semArvoresM * U;
export const semArvores = (x, z) => zonaRecebimento(x, z) || corredorCabos(x, z) || cumeDoPico(x, z);

/** ondulações do campo perto do recebimento: [x, z, raio x, altura, raio z] → perfil liso (chega ao chão sem quina) */
export const perfilOndulacao = (L, x, z) => { let h = 0; for(const [cx, cz, rx, ry, rz] of L){ const s2 = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2; if(s2 < 1) h = Math.max(h, ry * .75 * (1 - s2) * (1 - s2)); } return h; };

/** malha das ondulações: a própria superfície em que se pisa, com o mesmo material do campo */
export function malhaOndulacoes({ lista, altura, material, chao, passo = 6 }){
  const pos = [], uv = [], idx = [], id = new Map(), v = (i, j) => { const k = i * 100003 + j; if(!id.has(k)){ id.set(k, pos.length / 3); const x = i * passo, z = j * passo; pos.push(x, chao + altura(x, z) - (perfilOndulacao(lista, x, z) > .02 ? 0 : .06), z); uv.push(x, -z); } return id.get(k); };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for(const [x, z, rx, , rz] of lista){ x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); z0 = Math.min(z0, z - rz); z1 = Math.max(z1, z + rz); }
  const on = (i, j) => perfilOndulacao(lista, i * passo, j * passo) > 0;
  for(let j = Math.floor(z0 / passo); j < z1 / passo; j++) for(let i = Math.floor(x0 / passo); i < x1 / passo; i++) if(on(i, j) || on(i + 1, j) || on(i, j + 1) || on(i + 1, j + 1)){ const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new Mesh(g, material); m.name = "recebimento-ondulacoes"; m.userData.pisoCaminhavel = true; m.renderOrder = 1; m.receiveShadow = true; return m;
}

/** lajes baixas de basalto no campo (sem colisão: ficam rentes ao chão) */
export function lajesRecebimento({ altura, livre, chao }){
  const L = []; for(let i = 0; L.length < K.lajes && i < K.lajes * 30; i++){
    const g = Math.floor(i / 5), a = hashCampo(g, 1, 231) * 6.283, r = (.16 + .8 * hashCampo(g, 2, 231)) * K.semArvoresM * U, x = K.centro[0] + Math.cos(a) * r + (hashCampo(i, 3, 231) - .5) * 14 * U, z = K.centro[1] + Math.sin(a) * r + (hashCampo(i, 4, 231) - .5) * 14 * U; if(livre(x, z)) L.push([x, z]); }      // em grupos de cinco
  const m = new InstancedMesh(geoPedra(), new MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true }), L.length), o = new Object3D(), c = new Color();
  L.forEach(([x, z], i) => { const e = (.4 + 1.5 * hashCampo(i, 5, 232) ** 2) * U; o.position.set(x, chao + altura(x, z) + e * .02, z); o.rotation.set((hashCampo(i, 6, 232) - .5) * .16, hashCampo(i, 7, 232) * 6.283, (hashCampo(i, 8, 232) - .5) * .16); o.scale.set(e * (1 + hashCampo(i, 9, 232)), e * .3, e); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = .2 + .14 * hashCampo(i, 11, 232); m.setColorAt(i, c.setRGB(v, v * .97, v * .9)); });
  m.computeBoundingSphere(); m.name = "recebimento-lajes"; m.receiveShadow = true; return m;
}
