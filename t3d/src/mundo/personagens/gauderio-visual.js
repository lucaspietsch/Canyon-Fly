import { Group, Mesh, SphereGeometry, CylinderGeometry, BoxGeometry, TorusGeometry, ConeGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, Points, PointsMaterial, BufferGeometry, BufferAttribute, AdditiveBlending, DoubleSide } from "three";
import { criarGaucho } from "../historico/gauchos.js";
import { criarVisualLobisomem } from "../lenda/lobisomem-visual.js";

/* ============================================================================================================
   GAUDÉRIO (personagem jogável, pedido do Lucas, a partir da fotografia antiga do gaúcho de pala listrado):
   • Forma humana: chapéu de aba, barba cheia, lenço no pescoço, PALA listrado caindo dos ombros, guaiaca, botas.
     Revólver .38 banhado a ouro e prata no coldre (vai para a mão direita ao atirar) e adaga gaúcha na cintura.
     Na esgrima gaúcha a adaga vai para a mão direita e o pala enrola no braço esquerdo, servindo de escudo.
   • Forma LOBISOMEM: o mesmo lobisomem da Olaria, com mais detalhes — olhos vermelhos que brilham, garras mais longas
     e uma aura de fogo vermelho saindo dos pés (como a do Krig transformado, só que em vermelho-sangue).
   A troca de forma esconde as peças do gaúcho e mostra o lobo (o modo andar continua movendo o boneco normalmente).
   ============================================================================================================ */
export const GAUDERIO_ROUPA = { id: "gauderio", nome: "Gaudério", papel: "Gaúcho", camisa: 0x9a948a, bombacha: 0x5a4636, chapeu: 0x2a2420, lenco: 0xcfc4a0, poncho: 0x8a6a48, barba: true, pele: 0xc69872 };

function texturaFogo(){
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, "rgba(255,200,170,1)"); g.addColorStop(.25, "rgba(255,40,20,.95)"); g.addColorStop(.65, "rgba(200,0,0,.5)"); g.addColorStop(1, "rgba(120,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
}
function texturaChama(){
  const c = document.createElement("canvas"); c.width = 64; c.height = 128; const x = c.getContext("2d"), g = x.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, "rgba(255,30,10,.8)"); g.addColorStop(.45, "rgba(210,0,0,.55)"); g.addColorStop(1, "rgba(120,0,0,0)"); x.fillStyle = g;
  x.beginPath(); x.moveTo(13, 128); x.bezierCurveTo(0, 95, 27, 76, 23, 58); x.bezierCurveTo(44, 75, 24, 28, 42, 0); x.bezierCurveTo(28, 48, 69, 86, 51, 128); x.closePath(); x.fill(); return new CanvasTexture(c);
}

export function constroiGauderio(H, def){
  const roupa = { ...GAUDERIO_ROUPA, ...(def && def.modelo ? def.modelo : {}) };
  const base = criarGaucho(H, roupa), r = base.rig; r.av.name = "gauderio"; r.av.userData.personagem = "gauderio";
  const mat = (color, roughness = .8, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
  const humanos = r.av.children.slice();                                                            // tudo que é do gaúcho (escondido na forma de lobo)
  const ouro = mat(0xd9b04a, .3, .9), prata = mat(0xd6d8dc, .25, .95), madeira = mat(0x5a3a22, .6), couro = mat(0x3c2a1c, .9), aco = mat(0xc8ccd0, .2, .95);

  /* ---- revólver .38 (ouro e prata): cano, tambor, cão, cabo de madeira ---- */
  function revolver(){ const g = new Group();
    const cano = new Mesh(new CylinderGeometry(.045, .045, .62, 10), prata); cano.rotation.x = Math.PI / 2; cano.position.set(0, .06, .34); g.add(cano);
    const tambor = new Mesh(new CylinderGeometry(.11, .11, .2, 12), ouro); tambor.rotation.x = Math.PI / 2; tambor.position.set(0, .02, .06); g.add(tambor);
    const corpo = new Mesh(new BoxGeometry(.1, .16, .3), prata); corpo.position.set(0, .04, .02); g.add(corpo);
    const cabo = new Mesh(new BoxGeometry(.09, .3, .12), madeira); cabo.position.set(0, -.14, -.12); cabo.rotation.x = -.35; g.add(cabo);
    const guarda = new Mesh(new TorusGeometry(.06, .015, 6, 12), ouro); guarda.position.set(0, -.06, .04); guarda.rotation.y = Math.PI / 2; g.add(guarda);
    const cao = new Mesh(new BoxGeometry(.03, .07, .05), ouro); cao.position.set(0, .14, -.12); g.add(cao); return g; }
  const armaMao = revolver(); armaMao.position.set(0, -.55, .12); armaMao.rotation.x = -Math.PI / 2; armaMao.scale.setScalar(1.35); r.bD.mao.add(armaMao); armaMao.visible = false;
  const coldre = new Group(); const bolsa = new Mesh(new BoxGeometry(.2, .55, .3), couro); bolsa.position.y = -.1; coldre.add(bolsa); const armaColdre = revolver(); armaColdre.rotation.x = Math.PI; armaColdre.position.set(0, .12, 0); armaColdre.scale.setScalar(1.1); coldre.add(armaColdre);
  coldre.position.set(-.86, 2.25, .1); coldre.rotation.z = .12; r.av.add(coldre);
  /* ---- adaga gaúcha (lâmina longa, guarda em S de prata) ---- */
  function adaga(){ const g = new Group(); const lam = new Mesh(new BoxGeometry(.05, .02, .9), aco); lam.position.z = .5; g.add(lam); const ponta = new Mesh(new ConeGeometry(.035, .16, 4), aco); ponta.rotation.x = Math.PI / 2; ponta.position.z = 1.02; g.add(ponta);
    const guarda = new Mesh(new TorusGeometry(.09, .018, 6, 14, Math.PI * 1.4), prata); guarda.position.z = .04; g.add(guarda); const cabo = new Mesh(new CylinderGeometry(.04, .045, .32, 8), prata); cabo.rotation.x = Math.PI / 2; cabo.position.z = -.14; g.add(cabo); return g; }
  const adagaMao = adaga(); adagaMao.position.set(0, -.55, .1); adagaMao.rotation.x = -Math.PI / 2 + .2; adagaMao.scale.setScalar(1.3); r.bD.mao.add(adagaMao); adagaMao.visible = false;
  const adagaCinta = adaga(); adagaCinta.rotation.set(.2, 0, 0); adagaCinta.position.set(.35, 2.45, -.72); adagaCinta.rotation.y = Math.PI / 2 + .3; r.av.add(adagaCinta);
  /* ---- pala enrolado no braço esquerdo (escudo da esgrima gaúcha) ---- */
  const escudo = new Group(); const panos = [0x8a6a48, 0xcebea0, 0x8a6a48, 0x6a4a30];
  panos.forEach((c, i) => { const t = new Mesh(new TorusGeometry(.32 - i * .015, .1, 8, 18), mat(c, 1)); t.rotation.x = Math.PI / 2; t.position.y = -.25 - i * .14; escudo.add(t); });
  const aba = new Mesh(new PlaneGeometry(.9, 1.1), new MeshStandardMaterial({ color: 0x8a6a48, roughness: 1, side: DoubleSide })); aba.position.set(.0, -.95, .18); aba.rotation.x = .2; escudo.add(aba);
  r.bE.co.add(escudo); escudo.visible = false;
  const pala = r.tronco.getObjectByName("pala-gaucho");

  /* ---- LOBISOMEM (modelo da Olaria + detalhes) ---- */
  const lobo = criarVisualLobisomem(), LG = lobo.g; LG.name = "gauderio-lobisomem"; LG.scale.setScalar(2.45); LG.visible = false; r.av.add(LG);
  const olhoV = new MeshBasicMaterial({ color: 0xff1a10 }), brilhoOlho = new MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: .55, blending: AdditiveBlending, depthWrite: false });
  let cabeca = null; LG.traverse(o => { if(o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.color.getHex() === 0xffdf71){ o.material = olhoV; o.scale.multiplyScalar(1.25); const b = new Mesh(new SphereGeometry(1, 10, 8), brilhoOlho); b.scale.set(.11, .08, .05); b.position.copy(o.position); o.parent.add(b); cabeca = o.parent; } });
  // Gaudério conserva o poncho e pelagem marrom-acinzentada; o selvagem continua preto.
  LG.traverse(o=>{if(o.material?.color){const c=o.material.color.getHex();if(c===0x242b32)o.material.color.setHex(0x635d55);if(c===0x111820)o.material.color.setHex(0x474440);}});
  const palaRasgado=new Mesh(new ConeGeometry(.65,.4,7,1,true),new MeshStandardMaterial({color:0x8a6a48,side:DoubleSide}));palaRasgado.position.set(0,2.45,0);LG.add(palaRasgado);
  lobo.arms.forEach(a => { a.traverse(o => { if(o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0xd8c9a6) o.scale.multiplyScalar(1.35); }); });   // garras maiores
  const pernasLobo = LG.children.filter(o => o.isGroup && o !== LG.children[0]);
  /* aura de fogo vermelho nos pés (partículas que sobem + lâminas de chama) */
  const fogoTx = texturaFogo(), chamaTx = texturaChama(), N = 70, aura = [];
  for(const s of [-1, 1]){ const pos = new Float32Array(N * 3), geo = new BufferGeometry(); geo.setAttribute("position", new BufferAttribute(pos, 3));
    const pts = new Points(geo, new PointsMaterial({ color: 0xff2410, map: fogoTx, size: .24, transparent: true, opacity: .85, blending: AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; pts.position.set(s * .31, .05, .12); LG.add(pts);
    const lam = []; for(let i = 0; i < 5; i++){ const a = i * 1.257, m = new Mesh(new PlaneGeometry(.38, .8), new MeshBasicMaterial({ map: chamaTx, color: 0xff2a14, transparent: true, opacity: .6, depthWrite: false, side: DoubleSide, blending: AdditiveBlending })); m.position.set(s * .31 + Math.sin(a) * .2, .38, .12 + Math.cos(a) * .2); m.rotation.y = a; LG.add(m); lam.push(m); }
    aura.push({ pos, geo, pts, lam }); }

  let forma = "humano", t = 0, snap = null, pose = null, poseT = 0;
  function mostraHumano(on){ humanos.forEach(o => { if(on){ if(snap && snap.has(o)) o.visible = snap.get(o); } else o.visible = false; }); }
  function lobisomem(on){
    if(on === (forma === "lobo")) return; forma = on ? "lobo" : "humano";
    if(on){ snap = new Map(humanos.map(o => [o, o.visible])); mostraHumano(false); LG.visible = true; armaMao.visible = adagaMao.visible = escudo.visible = false; }
    else { LG.visible = false; mostraHumano(true); snap = null; }
  }
  /* poses rápidas por cima do modo andar (este tick roda depois da pose de caminhada) */
  function golpe(nome, dur = .45){ pose = nome; poseT = dur; }
  function tick(dt){
    t += dt; poseT = Math.max(0, poseT - dt); const k = poseT > 0 ? Math.sin((1 - poseT / .45) * Math.PI) : 0;
    if(forma === "lobo"){
      mostraHumano(false);
      const p = r.av.position, mov = pose ? false : (r.av.userData._gx !== undefined && Math.hypot(p.x - r.av.userData._gx, p.z - r.av.userData._gz) > .01); r.av.userData._gx = p.x; r.av.userData._gz = p.z;
      const lado = poseT > 0 ? (pose === "garraE" ? 0 : pose === "garraD" ? 1 : pose === "dupla" ? (poseT > .25 ? 0 : 1) : -1) : -1;
      lobo.tick(t, lado, poseT > 0 ? (pose === "dupla" ? ((.5 - poseT) % .25) / .25 : 1 - poseT / .45) : 0, mov);
      lobo.arms.forEach((a, i) => { const longa = (pose === "garraE" && i === 0) || (pose === "garraD" && i === 1); a.scale.y = longa ? 1 + .9 * k : 1; if(longa){ a.rotation.x = -1.55 * Math.min(1, k * 1.6); } });
      if(pose === "uivo" && poseT > 0 && cabeca){ cabeca.rotation.x = -.7 * Math.min(1, k * 2); } else if(cabeca) cabeca.rotation.x = .12;
      aura.forEach(({ pos, geo, lam }, s) => { for(let i = 0; i < N; i++){ const f = (t * (.6 + (i % 7) * .05) + i / N) % 1, a = i * 2.399 + t * .8, R = .12 + (i % 5) * .045 + f * .08; pos[i * 3] = Math.sin(a) * R; pos[i * 3 + 1] = f * 1.25; pos[i * 3 + 2] = Math.cos(a) * R; } geo.attributes.position.needsUpdate = true;
        lam.forEach((m, i) => { m.scale.y = .7 + .35 * Math.sin(t * 9 + i + s); m.material.opacity = .35 + .25 * Math.sin(t * 13 + i * 1.7 + s); }); });
      void pernasLobo; return;
    }
    /* humano: revólver na mão ao atirar, adaga + pala no braço esquerdo na esgrima */
    const atira = pose === "tiro" && poseT > 0, esgrima = pose === "adaga" && poseT > 0;
    armaMao.visible = atira; armaColdre.visible = !atira; adagaMao.visible = esgrima; adagaCinta.visible = !esgrima; escudo.visible = esgrima; if(pala) pala.visible = !esgrima;
    if(atira){ r.bD.pv.rotation.set(-1.5 + k * .35, 0, -.05); r.bD.co.rotation.set(-.05, 0, 0); }
    if(esgrima){ const e = 1 - poseT / (r.av.userData._durAdaga || 1.2); r.bD.pv.rotation.set(-1.2 + Math.sin(e * Math.PI * 4) * .7, 0, -.4 + Math.cos(e * Math.PI * 4) * .5); r.bD.co.rotation.set(-.4, 0, 0); r.bE.pv.rotation.set(-1.3, 0, .55); r.bE.co.rotation.set(-1.2, 0, 0); }
    if(r.av.userData._montado){ for(const [i, q] of r.pernasA.quadril.entries()){ q.rotation.z = (i ? 1 : -1) * .55; q.rotation.x = -1.05; } for(const j of r.pernasA.joelho) j.rotation.x = 1.25; r.bE.pv.rotation.set(-.9, 0, .1); r.bE.co.rotation.set(-.6, 0, 0); }
    else for(const q of r.pernasA.quadril) q.rotation.z = 0;
  }
  const v = { lobisomem, golpe, get forma(){ return forma; }, lobo, armaMao, adagaMao, escudo, olhoV, aura, montado: (on) => { r.av.userData._montado = !!on; } };
  r.gauderioVisual = v;
  return { id: "gauderio", nome: def ? def.nome : "Gaudério", p: r, tick, visual: v };
}
