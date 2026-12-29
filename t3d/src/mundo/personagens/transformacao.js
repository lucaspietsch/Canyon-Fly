import { PointLight, Mesh, SphereGeometry, MeshBasicMaterial, AdditiveBlending, CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { sessao } from "../seguranca/senha.js";
import { U } from "../config.js";
import { PODER_SEMPRE } from "../dados/personagens.js";

/* ============================================================================================================
   TRANSFORMAÇÃO AUTOMÁTICA DO OPERADOR NO TEMPO ANTIGO
   • Ao cruzar o pórtico da Vila Santana (época "1950") com um operador LOGADO em uso: clarão da cor dele, roupa de trabalho vira a
     "roupa de poder" (dados/personagens.js → `transformacao`) e os poderes do operador ficam ativos. Ao voltar ao presente ("2026"),
     volta sozinho ao uniforme da tirolesa e os poderes desligam. Nenhuma tecla é necessária.
   • A troca de roupa recolore os tecidos do boneco (os materiais com trama de tecido): camisa/manga e calça; o capacete também.
     As cores originais ficam guardadas em userData para a volta.
   • Velocidade: `transformacao.velocidade` (ex.: 2 = 100% mais rápido) entra no modo andar por cen.extraChao.velMult().
   ============================================================================================================ */
const CAMISA0 = 0x56642d, CALCA0 = 0x4a5729;
/* texturas de roupa de poder (geradas uma vez): "camo" = camuflagem de manchas em 4 tons (sem bandeiras nem insígnias) */
const TEXTURAS = {};
function textura(nome){
  if(TEXTURAS[nome]) return TEXTURAS[nome];
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
  if(nome === "camo"){ x.fillStyle = "#6b6a45"; x.fillRect(0, 0, 256, 256); const tons = ["#3f4a2a", "#8a7d55", "#2a3020", "#5c6b3a"]; let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for(let k = 0; k < 140; k++){ x.fillStyle = tons[k % 4]; x.beginPath(); const cx = r() * 256, cy = r() * 256; x.moveTo(cx, cy); for(let q = 0; q < 7; q++){ const a = q / 7 * Math.PI * 2, rr = 14 + r() * 26; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .7); } x.closePath(); x.fill(); } }
  if(nome === "reggae"){ const cores = ["#111111", "#c8102e", "#f2c200", "#1f8a3b"]; for(let k = 0; k < 8; k++){ x.fillStyle = cores[k % 4]; x.fillRect(0, k * 32, 256, 32); } }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(nome === "reggae" ? 1 : 3, nome === "reggae" ? 1 : 3); t.colorSpace = SRGBColorSpace; TEXTURAS[nome] = t; return t;
}                                                        // uniforme da tirolesa (constroiOperador / Pit)
export function criarTransformacao(M){
  const S = { escolhaManualPit:false, ativa: false, id: null, luz: null, bolha: null, t: 0, cor: 0xffffff, alt: 0, alvoAlt: 0 };
  const def = (id) => M.personagens && M.personagens.def(id);
  const operadorLogado = () => { const id = sessao.operador(); return id && M.personagens && M.personagens.ativo === id && def(id) && def(id).operador ? id : null; };
  const avatarDe = () => { const am = M.H && M.H.andarMod; const A = am && am.avatar ? am.avatar() : (M.ctx && M.ctx.avatar ? M.ctx.avatar() : null); return A && A.av ? A.av : null; };

  function tecidos(av){ const L = []; av.traverse(o => { if(o.isMesh && o.material && o.material.map && Math.abs(o.material.roughness - .92) < .01 && !L.includes(o.material)) L.push(o.material); }); return L; }
  function capacetes(av){ const L = []; av.traverse(o => { if(o.isMesh && o.material && !o.material.map && o.material.color && o.material.color.getHex() === 0xe8731a && !L.includes(o.material)) L.push(o.material); }); return L; }
  function veste(av, T, d0){
    tecidos(av).forEach(m => { if(m.userData.cor0 === undefined) m.userData.cor0 = m.color.getHex(); const c0 = m.userData.cor0; const cor = c0 === CALCA0 ? T.calca : T.camisa; m.color.setHex(cor); const tx = T.textura || (T.texturaCamisa && c0 !== CALCA0 ? T.texturaCamisa : null); if(tx){ if(m.userData.map0 === undefined) m.userData.map0 = m.map; m.map = textura(tx); m.color.setHex(0xffffff); m.needsUpdate = true; } if(T.brilho && m.emissive){ m.emissive.setHex(cor); m.emissiveIntensity = T.brilho * .5; } });      // brilho na própria cor do tecido (o clarão é que leva a cor do operador)
    capacetes(av).forEach(m => { if(m.userData.cor0 === undefined) m.userData.cor0 = m.color.getHex(); m.color.setHex(T.capacete !== undefined ? T.capacete : T.cor); });
    if(T.cabelo !== undefined){ const d = d0 || def(S.id), c0 = (d && d.modelo && d.modelo.cabelo) || 0x1e140d;                                  // cabelo: material sem trama, roughness 1, na cor original do cabelo
      av.traverse(o => { if(o.isMesh && o.material && !o.material.map && o.material.roughness === 1 && o.material.color && (o.material.userData.cor0 === c0 || o.material.color.getHex() === c0)){ const m = o.material; if(m.userData.cor0 === undefined) m.userData.cor0 = m.color.getHex(); m.color.setHex(T.cabelo); if(T.brilhoCabelo && m.emissive){ m.emissive.setHex(T.cabelo); m.emissiveIntensity = T.brilhoCabelo; } } }); }
  }
  function despe(av){ av.traverse(o => { if(o.isMesh && o.material && o.material.userData && o.material.userData.cor0 !== undefined){ o.material.color.setHex(o.material.userData.cor0); if(o.material.userData.map0 !== undefined){ o.material.map = o.material.userData.map0; o.material.needsUpdate = true; } if(o.material.emissive) { o.material.emissive.setHex(0); o.material.emissiveIntensity = 0; } } }); }
  function clarao(av, cor){
    limpaFx(); S.luz = new PointLight(cor, 0, 40, 1.6); S.luz.position.set(0, 3, 0); S.luz.userData.efeito = true; av.add(S.luz);
    S.bolha = new Mesh(new SphereGeometry(2.2, 20, 14), new MeshBasicMaterial({ color: cor, transparent: true, opacity: .0, blending: AdditiveBlending, depthWrite: false })); S.bolha.position.set(0, 2.4, 0); S.bolha.userData.efeito = true; av.add(S.bolha); S.t = 0;
  }
  function limpaFx(){ [S.luz, S.bolha].forEach(o => { if(o && o.parent) o.parent.remove(o); }); if(S.bolha){ S.bolha.geometry.dispose(); S.bolha.material.dispose(); } S.luz = S.bolha = null; }

  function liga(id,manual=false){
    const d = def(id), T = d && d.transformacao, av = avatarDe(); if(!T || !av || (!(manual && id === "pit" && M.personagens.ativo === "pit") && !(PODER_SEMPRE && M.personagens.ativo === id) && (operadorLogado() !== id || M.lugares?.epoca?.() !== "1950"))) return false;
    S.manualPit=manual&&id==="pit";if(S.manualPit)S.escolhaManualPit=true;M.trilha?.transformou();S.ativa = true; S.id = id;if(id==='pit')M.poderes?.pit.mobilidade.eventos.emite('transformacao:robotica'); S.cor = T.cor; veste(av, T); if(!(id === "pit" && M.avatarGLB?.temArmadura?.())) clarao(av, T.cor);
    const r = M.personagens.rig(id); if(r && r.fx) r.fx.liga(T); S.alvoAlt = (T.flutuaM || 0) * U; S.velMultExtra = 1;                                 // partículas/luzes do rig e flutuação (Diully: 2 m)
    if(M.terminal) M.terminal.msg("sobrenatural", d.nome + " se transforma: " + T.nome + ". " + (T.texto || ""));
    if(M.ctx) M.ctx.mostraAviso(T.nome + " — poderes ativos");
    if(M.poderes && M.poderes.aoTransformar) M.poderes.aoTransformar(id, true);
    return true;
  }
  function desliga(){
    if(!S.ativa) return; const av = avatarDe(), d = def(S.id); if(av) despe(av); limpaFx();
    const r = M.personagens.rig(S.id); if(r && r.fx) r.fx.desliga(); S.alvoAlt = 0;
    if(M.terminal && d) M.terminal.msg("info", d.nome + " volta ao uniforme de trabalho da tirolesa. Poderes desativados.");
    if(M.poderes && M.poderes.aoTransformar) M.poderes.aoTransformar(S.id, false);
    if(S.id==='pit')M.poderes?.pit.mobilidade.eventos.emite('transformacao:humana');S.ativa = false; S.id = null; S.manualPit=false;av?.userData && delete av.userData._trajeDe;
  }
  /* chamado pelos lugares quando a época muda ("1950" / "2026") e pelos personagens quando o jogador troca de boneco */
  function aoEpoca(e){ if(PODER_SEMPRE){ sempre(); return; } if(S.manualPit){if(M.personagens.ativo!=="pit")desliga();else return;}const id = operadorLogado(); if(e === "1950" && id){ if(!S.ativa || S.id !== id){ if(S.ativa) desliga(); liga(id); } } else if(S.ativa) desliga(); }
  /* MODO DE PODER SEMPRE (teste, pedido do Lucas): todo personagem que tem forma de poder fica transformado, em qualquer época e sem login */
  function sempre(){ const id = M.personagens && M.personagens.ativo, d = id && def(id);if(id==="pit"&&S.escolhaManualPit===false){if(S.ativa)desliga();return;} if(!d || !d.transformacao){ if(S.ativa) desliga(); return; } if(S.ativa && S.id === id) return; if(S.ativa) desliga(); liga(id); }
  function tick(dt){
    S.alt += (S.alvoAlt - S.alt) * Math.min(1, dt * 2);
    if(PODER_SEMPRE){ S.tSempre = (S.tSempre || 0) + dt; if(S.tSempre > .5){ S.tSempre = 0; sempre(); } }
    if(!S.ativa) return;
    if(S.luz && !M.congelado){ S.t += dt; const k = S.t < .6 ? S.t / .6 : Math.max(0, 1 - (S.t - .6) / 1.4); S.luz.intensity = 60 * k; if(S.bolha){ S.bolha.material.opacity = .55 * k; S.bolha.scale.setScalar(1 + S.t * 1.6); } if(S.t > 2.2){ limpaFx(); } }
    const av = avatarDe(); if(av && av.userData._trajeDe !== S.id){ const d = def(S.id); if(d && d.transformacao){ veste(av, d.transformacao); av.userData._trajeDe = S.id; } }     // trocou de boneco (ou o rig foi recriado): reveste
    const ep = M.lugares && M.lugares.epoca ? M.lugares.epoca() : "2026"; if(PODER_SEMPRE) return; if((S.manualPit && M.personagens.ativo!=="pit") || (!S.manualPit && ep !== "1950")) desliga();
  }
  function alternaPit(){if(M.personagens.ativo==="pit"&&M.avatarGLB?.pulaTransformacao?.())return true;M.poderes?.pit.observacao.interrompe();if(M.personagens.ativo!=="pit"||M.H.andarMod?.emCinema?.())return false;if(S.ativa&&S.id==="pit"){S.escolhaManualPit=false;desliga();return true;}return liga("pit",true);}
  function tecla(e){if((e.code!=="KeyJ"&&e.code!=="KeyT")||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||"")||M.personagens.S?.tela||!M.andando()||M.H.andarMod?.emCinema?.())return false;if(M.personagens.ativo!=="pit")return false;e.preventDefault();return alternaPit();}
  const alturaExtra = () => S.alt;                                                                        // u acima do chão (flutuação), lido pelo modo andar
  const velMult = () => { const d = S.ativa && def(S.id); return (d && d.transformacao && d.transformacao.velocidade ? d.transformacao.velocidade : 1) * (S.ativa && S.velMultExtra ? S.velMultExtra : 1); };   // velMultExtra: voo do Krig
  const info = () => (S.ativa ? "Transformado: " + (def(S.id) || {}).nome + " (" + def(S.id).transformacao.nome + ")" : (sessao.logado() ? "Operador logado: " + sessao.operador() : ""));
  /* para retratos: veste/despe um boneco qualquer com a roupa de poder de `id`, sem mexer no estado da transformação */
  const vesteEm = (av, id) => { const d = def(id); if(d && d.transformacao && av) veste(av, d.transformacao, d); };
  return { S, liga, desliga, alternaPit, tecla, aoEpoca, tick, velMult, alturaExtra, info, ativa: () => S.ativa, desligaTudo: () => { desliga(); }, vesteEm, despeEm: (av) => av && despe(av) };
}
