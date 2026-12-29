import { Quaternion, Vector3, MathUtils } from "three";

/* CORPO CONTÍNUO SEGUINDO O BONECO ANTIGO
   O boneco antigo continua sendo o "controle": missões, tirolesa, Dia 1, poderes e voo giram os pivôs dele (ombro, cotovelo, mão, quadril, joelho,
   tronco e cabeça). Aqui cada osso do corpo novo é virado para a direção do pivô correspondente, então nenhum gesto existente se perde. */
const a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), qa = new Quaternion(), qb = new Quaternion(), qc = new Quaternion(), qAv = new Quaternion(), ID = new Quaternion();

export function giraNoMundo(osso, q){ osso.parent.getWorldQuaternion(qa); osso.getWorldQuaternion(qb); osso.quaternion.copy(qa.invert().multiply(q).multiply(qb)); osso.updateMatrixWorld(true); }
/** vira `osso` para que `filho` fique na direção `dir` (mundo); peso 0–1 */
export function aponta(osso, filho, dir, peso = 1){
  if(!osso || !filho || peso <= .002 || dir.lengthSq() < 1e-8) return;
  osso.getWorldPosition(c); filho.getWorldPosition(d).sub(c).normalize(); qc.setFromUnitVectors(d, b.copy(dir).normalize()); if(peso < 1) qc.slerp(ID, 1 - peso); giraNoMundo(osso, qc);
}
const mundoQ = new Quaternion(), relQ = new Quaternion();
/* braços: direção dos dois segmentos e o giro próprio da mão */
export function bracosDoRig(O, rig, pesoDe){
  for(const [l, B] of [["D", rig.bD], ["E", rig.bE]]){ if(!B) continue; const w = pesoDe ? pesoDe(B, l) : 1; if(w <= .002) continue;
    const p0 = B.pv.getWorldPosition(new Vector3()), p1 = B.co.getWorldPosition(new Vector3()), p2 = B.mao.getWorldPosition(new Vector3());
    aponta(O["braco" + l], O["ante" + l], a.copy(p1).sub(p0), w); aponta(O["ante" + l], O["mao" + l], a.copy(p2).sub(p1), w);
    if(O["mao" + l]){ B.mao.getWorldQuaternion(mundoQ); B.co.getWorldQuaternion(relQ); mundoQ.multiply(relQ.invert()); if(w < 1) mundoQ.slerp(ID, 1 - w); giraNoMundo(O["mao" + l], mundoQ); } }
}
/* pernas: as articuladas quando estão em uso; senão, as pernas paradas do boneco (retas) */
export function pernasDoRig(O, rig, peso = 1){
  const usa = rig.pernasA?.grupo?.visible, Q = usa ? rig.pernasA.quadril : rig.estat, J = usa ? rig.pernasA.joelho : rig.estat?.map(g => g.children.find(k => !k.isMesh && k.position.y < -1)); if(!Q || !J) return;
  ["D", "E"].forEach((l, i) => { const q = Q[i], j = J[i]; if(!q || !j) return; const p0 = q.getWorldPosition(new Vector3()), p1 = j.getWorldPosition(new Vector3()); j.getWorldQuaternion(mundoQ);
    aponta(O["coxa" + l], O["joelho" + l], a.copy(p1).sub(p0), peso); aponta(O["joelho" + l], O["pe" + l], a.set(0, -1, 0).applyQuaternion(mundoQ), peso); });
}
/* tronco e cabeça: o giro do pivô em relação ao corpo é repartido na coluna e no pescoço */
export function troncoDoRig(O, rig, peso = 1){
  rig.av.getWorldQuaternion(qAv); const gira = (piv, ossos) => { if(!piv) return; const L = ossos.filter(Boolean); if(!L.length) return; mundoQ.copy(qAv).multiply(piv.quaternion).multiply(relQ.copy(qAv).invert()); mundoQ.slerp(ID, 1 - peso / L.length); const q = mundoQ.clone(); for(const o of L) giraNoMundo(o, q); };
  gira(rig.tronco, [O.coluna, O.peito]); gira(rig.cab, [O.pescoco, O.cabeca]);
}
/* braço "ocupado" (poder, aparelho, peça): 0 = solto ao lado do corpo, 1 = segue o gesto do boneco */
export const pesoGesto = (B) => { const s = Math.max(Math.abs(B.pv.rotation.x) - .75, Math.abs(B.pv.rotation.z) - .6, Math.abs(B.co.rotation.x) - .8) / .3; return MathUtils.clamp(s, 0, 1); };
