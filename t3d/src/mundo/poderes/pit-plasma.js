import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide,
  DynamicDrawUsage, FramebufferTexture, Group, LinearFilter, Mesh, MeshBasicMaterial,
  Points, ShaderMaterial, SphereGeometry, Vector2, Vector3,
} from 'three';
import { U } from '../config.js';
import { visualPitDe } from '../personagens/pit-visual.js';

const frente = new Vector3(0, 0, 1);
const cima = new Vector3(0, 1, 0);
const quente = new Color(0xff621d);
const vertexCasca = `
  varying float borda;
  varying float proa;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.);
    borda = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz)));
    proa = position.z;
    gl_Position = projectionMatrix * p;
  }`;

// A refração lê apenas a vizinhança da proa no framebuffer já desenhado.
function criaOnda(geo, calor, tempo) {
  const origem = new Vector2(), tela = new Vector2(), ndc = new Vector3();
  const uniforms = { calor, tempo, origem: { value: origem }, lado: { value: 1 }, imagem: { value: null } };
  const onda = new Mesh(geo, new ShaderMaterial({
    uniforms, vertexShader: vertexCasca, side: BackSide, transparent: true, depthWrite: false,
    fragmentShader: `
      uniform sampler2D imagem;
      uniform float calor, tempo, lado;
      uniform vec2 origem;
      varying float borda;
      void main() {
        if (lado < 2.) discard;
        vec2 uv = (gl_FragCoord.xy - origem) / lado;
        vec2 margem = min(uv, 1. - uv);
        float mascara = smoothstep(.025, .09, min(margem.x, margem.y));
        vec2 desloc = vec2(sin(uv.y * 68. + tempo * 22.), cos(uv.x * 47. - tempo * 18.));
        gl_FragColor = vec4(texture2D(imagem, clamp(uv + desloc * (1.8 * calor / lado), 0., 1.)).rgb,
                            mascara * smoothstep(.1, .82, borda) * calor * .56);
      }`,
  }));
  onda.renderOrder = 4;
  onda.scale.set(1.28, 1.28, 1.15);
  onda.onBeforeRender = (renderer, scene, camera) => {
    renderer.getDrawingBufferSize(tela);
    const limite = Math.min(tela.x, tela.y, 128);
    if (limite < 2 || renderer.getRenderTarget()) { uniforms.lado.value = 0; return; }
    const lado = 2 ** Math.floor(Math.log2(limite));
    if (uniforms.imagem.value?.image.width !== lado) {
      uniforms.imagem.value?.dispose();
      const tex = new FramebufferTexture(lado, lado);
      tex.minFilter = tex.magFilter = LinearFilter;
      uniforms.imagem.value = tex;
    }
    uniforms.lado.value = lado;
    onda.getWorldPosition(ndc).project(camera);
    origem.set(Math.round((ndc.x + 1) * tela.x / 2 - lado / 2),
               Math.round((ndc.y + 1) * tela.y / 2 - lado / 2));
    origem.clampScalar(0, Infinity);
    origem.x = Math.min(origem.x, tela.x - lado);
    origem.y = Math.min(origem.y, tela.y - lado);
    renderer.copyFramebufferToTexture(uniforms.imagem.value, origem);
  };
  return onda;
}

function criaEsteira() {
  const aneis = 14, lados = 6;
  const caminho = Array.from({length: aneis}, () => new Vector3());
  const pos = new BufferAttribute(new Float32Array(aneis * lados * 3), 3).setUsage(DynamicDrawUsage);
  const cores = new BufferAttribute(new Float32Array(pos.count * 3), 3);
  const faces = [], cos = [], sin = [];
  for (let j = 0; j < lados; j++) {
    cos.push(Math.cos(j * 2 * Math.PI / lados));
    sin.push(Math.sin(j * 2 * Math.PI / lados));
  }
  for (let i = 0; i < aneis; i++) {
    const k = 1 - i / (aneis - 1);
    for (let j = 0; j < lados; j++) {
      const a = i * lados + j, b = i * lados + (j + 1) % lados;
      cores.setXYZ(a, k * .98, k ** 3 * .76, k ** 5 * .86);
      if (i + 1 < aneis) faces.push(a, b, a + lados, b, b + lados, a + lados);
    }
  }
  const geo = new BufferGeometry();
  geo.setIndex(faces); geo.setAttribute('position', pos); geo.setAttribute('color', cores);
  const mat = new MeshBasicMaterial({vertexColors: true, side: DoubleSide, transparent: true,
    blending: AdditiveBlending, depthWrite: false});
  mat.forceSinglePass = true;
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  const eixo = new Vector3(), lateral = new Vector3(), vertical = new Vector3(), ultima = new Vector3();
  let iniciado = false, sobra = 0;
  function tick(centro, dir, k) {
    if (!iniciado) { caminho.forEach(p => p.copy(centro)); ultima.copy(centro); iniciado = true; }
    const passo = 2 * U, d = ultima.distanceTo(centro);
    const saltos = Math.floor((d + sobra) / passo);
    for (let j = Math.max(1, saltos - aneis + 2); j <= saltos; j++) {
      const s = j * passo - sobra;
      for (let i = aneis - 1; i > 1; i--) caminho[i].copy(caminho[i - 1]);
      caminho[1].lerpVectors(ultima, centro, s / d);
    }
    sobra = (sobra + d) % passo;
    ultima.copy(centro); caminho[0].copy(centro);
    for (let i = 0; i < aneis; i++) {
      eixo.subVectors(caminho[Math.max(i - 1, 0)], caminho[Math.min(i + 1, aneis - 1)]);
      if (eixo.lengthSq() < .001) eixo.copy(dir);
      eixo.normalize();
      lateral.crossVectors(Math.abs(eixo.y) > .95 ? frente : cima, eixo).normalize();
      vertical.crossVectors(eixo, lateral);
      const r = (1 - i / (aneis - 1)) * (.2 + .45 * k) * U;
      for (let j = 0; j < lados; j++) {
        const a = cos[j] * r, b = sin[j] * r, p = caminho[i];
        pos.setXYZ(i * lados + j, p.x + a*lateral.x + b*vertical.x,
          p.y + a*lateral.y + b*vertical.y, p.z + a*lateral.z + b*vertical.z);
      }
    }
    pos.needsUpdate = true; mat.opacity = k * .30;
  }
  return {mesh, tick, reset() { iniciado = false; sobra = 0; }};
}

function criaAblacao() {
  const n = 48, geo = new BufferGeometry();
  const pos = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage);
  const vida = new BufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage);
  const velocidades = Array.from({length: n}, () => new Vector3());
  geo.setAttribute('position', pos); geo.setAttribute('vida', vida);
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `attribute float vida; varying float v;
      void main(){ v=vida; vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p; gl_PointSize=clamp(58./max(1.,-p.z),1.,4.); }`,
    fragmentShader: `varying float v;
      void main(){float disco=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(1.,.12+v*.8,v*v*.68,v*disco);}`,
  });
  const pontos = new Points(geo, mat); pontos.frustumCulled = false;
  const origem = new Vector3(), anterior = new Vector3();
  let cursor = 0, saldo = 0, inicial = true;
  function tick(dt, centro, dir, ms, forca) {
    if (inicial) { anterior.copy(centro); inicial = false; }
    saldo += dt * 180 * forca;
    const novos = Math.floor(saldo); saldo -= novos;
    for (let j = 0; j < novos; j++) {
      const i = cursor; cursor = (cursor + 1) % n;
      origem.lerpVectors(anterior, centro, (j + .5) / novos).addScaledVector(dir, -1.1 * U);
      pos.setXYZ(i, origem.x + (Math.random()-.5)*U, origem.y + (Math.random()-.5)*U, origem.z + (Math.random()-.5)*U);
      velocidades[i].set(Math.random()-.5, Math.random()-.5, Math.random()-.5)
        .multiplyScalar(23 * U).addScaledVector(dir, ms * U * .14);
      vida.setX(i, .6 + .4 * Math.random());
    }
    anterior.copy(centro);
    for (let i = 0; i < n; i++) {
      if (vida.getX(i) <= 0) continue;
      const v = velocidades[i];
      vida.setX(i, Math.max(0, vida.getX(i) - dt * 6));
      pos.setXYZ(i, pos.getX(i)+dt*v.x, pos.getY(i)+dt*v.y, pos.getZ(i)+dt*v.z);
    }
    pos.needsUpdate = vida.needsUpdate = true;
  }
  return {pontos, tick, reset() { vida.array.fill(0); inicial = true; saldo = 0; }};
}

export function criarPlasmaPit(pai) {
  const grupo = new Group(), corpo = new Group();
  grupo.name = 'pit-plasma-atmosferico'; grupo.visible = false;
  const calor = {value: 0}, tempo = {value: 0};
  const geo = new SphereGeometry(1, 16, 10);
  const onda = criaOnda(geo, calor, tempo);
  const casca = new Mesh(geo, new ShaderMaterial({
    uniforms: {calor}, vertexShader: vertexCasca, transparent: true, side: BackSide,
    depthWrite: false, blending: AdditiveBlending,
    fragmentShader: `uniform float calor; varying float borda; varying float proa;
      void main(){float arco=smoothstep(.24,.97,borda);
        vec3 cor=mix(vec3(.16,.61,1.),vec3(1.,.75,.34),smoothstep(-.2,.8,proa));
        gl_FragColor=vec4(cor,calor*(.025+.46*arco));}`,
  }));
  casca.renderOrder = 5;
  const esteira = criaEsteira(), faiscas = criaAblacao();
  corpo.add(onda, casca); grupo.add(corpo, esteira.mesh, faiscas.pontos); pai.add(grupo);
  const pos = new Vector3(), anterior = new Vector3(), delta = new Vector3(), dir = frente.clone();
  const cauda = new Vector3();
  let rig, temAmostra = false;
  const materiais = new Map();
  function resfria() {
    for (const [m, base] of materiais) m.emissive.copy(base);
    grupo.visible = false; calor.value = 0; esteira.reset(); faiscas.reset();
  }
  function reset() {
    resfria(); temAmostra = false; materiais.clear(); rig = null;
  }
  function tick(dt, A, J, alt, voando) {
    if (rig !== A) { reset(); rig = A; }
    pos.set(J.x, J.y + alt, J.z);
    delta.subVectors(pos, anterior); anterior.copy(pos);
    if (!temAmostra || dt <= 0 || dt > .25 || !Number.isFinite(delta.lengthSq())) {
      temAmostra = true; resfria(); return;
    }
    const ms = delta.length() / (U * dt);
    if (ms > 1350) { resfria(); return; } // Salto de mapa ou reposicionamento.
    const kmh = ms * 3.6;
    const progresso = Math.min(1, Math.max(0, (kmh - 3700) / 300));
    const alvo = voando && kmh + 1e-8 >= 3700 ? .08 + .92 * progresso**2 * (3 - 2*progresso) : 0;
    if (!alvo && !grupo.visible) return;
    calor.value += (alvo - calor.value) * -Math.expm1(-dt * (alvo > calor.value ? 7 : 3.4));
    if (!alvo && calor.value < .003) { resfria(); return; }
    if (!grupo.visible && !materiais.size) {
      const visual = A.pitVisual || visualPitDe(A.av);
      for (const g of visual?.armaduras || []) g.traverse(o => {
        const m = o.material;
        if (m?.metalness >= .5 && m.emissive && !visual.luzes.includes(m) && !materiais.has(m))
          materiais.set(m, m.emissive.clone());
      });
    }
    grupo.visible = true; tempo.value = (tempo.value + dt) % 1000;
    const k = calor.value;
    for (const [m, base] of materiais) m.emissive.copy(base).lerp(quente, .43*k);
    if (ms > .1) dir.copy(delta).normalize();
    A.av.localToWorld(corpo.position.set(0, 2.65, 0));
    pai.worldToLocal(corpo.position);
    corpo.quaternion.setFromUnitVectors(frente, dir);
    corpo.scale.set(1.6+.48*k, 1.6+.48*k, 3.5+.8*k);
    cauda.copy(corpo.position).addScaledVector(dir, -.9 * U);
    esteira.tick(cauda, dir, k);
    faiscas.tick(dt, cauda, dir, ms, alvo ? k : 0);
  }
  function dispose() {
    reset(); grupo.removeFromParent(); onda.material.uniforms.imagem.value?.dispose();
    geo.dispose(); onda.material.dispose(); casca.material.dispose();
    for (const obj of [esteira.mesh, faiscas.pontos]) { obj.geometry.dispose(); obj.material.dispose(); }
  }
  return {tick, reset, dispose, get intensidade(){ return calor.value; }};
}
