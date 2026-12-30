import { InstancedMesh, IcosahedronGeometry, MeshStandardMaterial, Object3D, Color } from "three";
import { latLonParaMundo } from "../resgate/kml.js";
import { ALT_CHAO_M } from "./relevo-fortaleza.js";
import { ruidoCampo, hashCampo } from "./campos-perfil.js";
import { PICO_JARARACA as K } from "../../visual-config.js";

/* ============================================================================================================
   PICO DA JARARACA: cume na beira norte do Fortaleza, na coordenada do dono e na altura do DEM (parâmetros em visual-config.js).
   A grade do relevo (34 m) já traz o morro; aqui só o cume ganha forma: um dorso alongado ao longo da borda, com ombros irregulares,
   somado ao relevo com peso que chega a zero (valor e inclinação) no limite, para não aparecer cone, degrau nem platô.
   ============================================================================================================ */
const U = 2.94;
export const PICO_XZ = latLonParaMundo(K.lat, K.lon);

/** base(x, z) = altura do planalto sem o cume (u sobre o chão do recebimento). Devolve { delta(x, z), perto(x, z), raioU } */
export function criarPico(base, C = K, [px, pz] = PICO_XZ){
  const alvo = (C.altitudeM - ALT_CHAO_M) * U, falta = alvo - base(px, pz), ca = Math.cos(C.rumo), sa = Math.sin(C.rumo), Rl = C.meioComprimentoM * U, Rt = C.meiaLarguraM * U, raioU = Math.max(Rl, Rt);
  const teto = alvo - .02 * U;
  const delta = (x, z) => {
    const dx = x - px, dz = z - pz, l = (dx * ca + dz * sa) / Rl, t = (-dx * sa + dz * ca) / Rt, e2 = l * l + t * t; if(e2 >= 1) return 0;
    const peso = (1 - e2) * (1 - e2), r = Math.hypot(dx, dz) / U, longe = Math.min(1, r / 9);                               // o ruído nasce a partir do cume, que continua sendo o ponto mais alto
    const rocha = ((ruidoCampo(x / (13 * U), z / (13 * U), 211) - .5) * 1.7 + (ruidoCampo(x / (5.5 * U), z / (5.5 * U), 212) - .5) * .7) * C.irregularidadeM * U * longe * longe;
    const h = base(x, z), y = h + (falta + rocha) * peso, limite = teto - r * r * .004 * U;                                  // nada em volta passa do cume
    return y > limite && r > .5 ? Math.max(0, limite - h) * (peso > 0 ? 1 : 0) + Math.min(0, limite - h) * peso : y - h;
  };
  return { x: px, z: pz, delta, raioU, perto: (x0, x1, z0, z1) => Math.max(x0 - px, 0, px - x1) < raioU && Math.max(z0 - pz, 0, pz - z1) < raioU };
}

/** quanto de rocha aparece no chão em volta do cume (0–1) */
export function rochaNoPico(x, z, dBorda){
  const r = Math.hypot(x - PICO_XZ[0], z - PICO_XZ[1]) / U, k = 1 - Math.min(1, Math.max(0, (r - 14) / (K.rochaM - 14))), beira = 1 - Math.min(1, dBorda / (16 * U));
  if(k <= 0) return 0; const n = ruidoCampo(x / (9 * U), z / (9 * U), 214) * .65 + ruidoCampo(x / (4 * U), z / (4 * U), 215) * .35, t = Math.max(0, Math.min(1, (n + k * .32 + beira * .3 - .62) / .22));
  return t * t * (3 - 2 * t) * Math.min(1, k * 3);
}

/** bloco irregular de basalto, achatado em cima e embaixo */
export function geoPedra(){
  const geo = new IcosahedronGeometry(1, 1), p = geo.attributes.position; for(let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .82 + .36 * hashCampo(Math.round(x * 40), Math.round(z * 40), Math.round(y * 40)); p.setXYZ(i, x * k, Math.max(-.6, Math.min(.55, y * k)), z * k); } geo.computeVertexNormals();
  return geo;
}

/** afloramentos de basalto no cume e ao longo da beira: uma malha instanciada só */
export function pedrasDoPico({ altura, naTerra, distBorda, chao }){
  const geo = geoPedra();
  const L = [], R = K.rochaM * U; for(let i = 0; L.length < K.pedras && i < K.pedras * 40; i++){
    const a = hashCampo(i, 1, 221) * 6.283, r = Math.sqrt(hashCampo(i, 2, 221)) * R, x = PICO_XZ[0] + Math.cos(a) * r, z = PICO_XZ[1] + Math.sin(a) * r; if(!naTerra(x, z)) continue;
    const d = distBorda(x, z); if(d < 5 || hashCampo(i, 3, 221) > (d < 16 * U ? 1 : r < 16 * U ? .8 : .12)) continue; L.push([x, z, d]); }
  const m = new InstancedMesh(geo, new MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true }), L.length), o = new Object3D(), c = new Color();
  L.forEach(([x, z], i) => { const e = (.45 + 1.7 * hashCampo(i, 5, 222) ** 2.2) * U; o.position.set(x, chao + altura(x, z) + e * .08, z); o.rotation.set((hashCampo(i, 6, 222) - .5) * .5, hashCampo(i, 7, 222) * 6.283, (hashCampo(i, 8, 222) - .5) * .5); o.scale.set(e * (1 + hashCampo(i, 9, 222) * .8), e * (.55 + hashCampo(i, 10, 222) * .4), e); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = .16 + .13 * hashCampo(i, 11, 222); m.setColorAt(i, c.setRGB(v, v * .98, v * .92)); });
  m.computeBoundingSphere(); m.name = "pico-jararaca-pedras"; m.receiveShadow = true; return m;
}
