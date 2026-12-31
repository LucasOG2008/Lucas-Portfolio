import * as THREE from 'three';
import { FIM, SOL, estX, estZ, NASC } from './medidas.js';
import { U } from './luz.js';
import { marmore, vitral } from './texturas.js';
import { construir, feixes, poeira } from './arquitetura.js';
import { estandartes, cavaletesProj, flamulas, portoes, trono, armilar, escudos, PROJ, FERR, cavalete } from './objetos.js';
const raiz = document.documentElement, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

const mPilha = matchMedia('(max-width: 560px), (max-width: 819px) and (min-height: 501px)'); // placa abaixo da cena, igual ao CSS
const mCav = matchMedia('(min-width: 1100px) and (min-aspect-ratio: 5/4)'); // print no cavalete, igual ao CSS
let cel = innerWidth < 820 || (matchMedia('(pointer: coarse)').matches && innerHeight < 501), pilha = mPilha.matches;
const marcas = $$('[data-parada]');

export async function iniciar(com3d) {
  const tela = $('#salao'), renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  window.__renderer = renderer;
  const passo = async () => { if (performance.now() - passo.t > 14) { await new Promise((r) => setTimeout(r)); passo.t = performance.now(); } }; passo.t = 0; // devolve a vez ao navegador entre etapas
  await Promise.all(['700 60px Cinzel', '600 60px Cinzel', '700 60px "Alegreya Sans"'].map((f) => document.fonts.load(f, 'LUCAS Ç').catch(() => { })));
  let pr = Math.min(devicePixelRatio, cel ? 1.25 : 1.75); renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.info.autoReset = false;
  const sombra = !cel; renderer.shadowMap.enabled = sombra;
  const cena = new THREE.Scene(), nev = new THREE.Color(0xf0f4f2); cena.background = nev; cena.fog = new THREE.FogExp2(nev, 0.0024);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.25, 260); cam.rotation.order = 'YXZ'; cam.layers.enable(1);
  U.tVitral.value = vitral(); await passo();
  // ambiente próprio para o metal: paredes claras, janelas verdes, chão
  const ambiente = () => { U.tMarmore.value = marmore(renderer, cel ? 512 : 1024); const e = new THREE.Scene(), cx = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 40), new THREE.MeshBasicMaterial({ color: 0x949896, side: THREE.BackSide })); e.add(cx);
    const f = (w, h, x, y, z, ry, rx, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); e.add(m); };
    for (let i = -3; i <= 3; i++) { f(2.6, 9, 9.8, 1, i * 5.5, Math.PI / 2, 0, 0xf6fbf8, 6); f(2.6, 9, -9.8, 1, i * 5.5, Math.PI / 2, 0, 0xd2e6dc, 2.4); } f(14, 34, 0, 6.8, 0, 0, Math.PI / 2, 0x66746d, 1); f(6, 30, 0, 6.6, 0, 0, Math.PI / 2, 0xffffff, 1.6); f(20, 40, 0, -6.8, 0, 0, Math.PI / 2, 0xc6cac8, 0.7); f(9, 12, 0, 0, 19.5, 0, 0, 0xffffff, 3.2); f(9, 12, 0, 0, -19.5, 0, 0, 0xf4fff9, 3);
    const pm = new THREE.PMREMGenerator(renderer); cena.environment = pm.fromScene(e, 0.02).texture; cena.environmentIntensity = 0.42; pm.dispose(); };
  ambiente(); await passo();
  cena.add(new THREE.HemisphereLight(0xf6fbf8, 0xa9aeab, 0.56));
  const chave = new THREE.DirectionalLight(0xfffaf0, 1.75); chave.castShadow = sombra; chave.shadow.mapSize.set(2048, 2048); Object.assign(chave.shadow.camera, { left: -18, right: 18, top: 24, bottom: -24, near: 1, far: 80 }); chave.shadow.bias = -0.0006; chave.shadow.normalBias = 0.05; chave.shadow.radius = 4; cena.add(chave, chave.target);

  const S = await construir(cena, { cel, tex: { vitral: U.tVitral.value }, passo }); const portao = portoes(cena, S.mats); await passo(); const est = await estandartes(cena, S.mats, cel, passo); let cav = null;
  const cavaletes = () => { if (mCav.matches && !cav) cav = cavaletesProj(cena, S.mats); if (cav) cav.forEach((g) => g.visible = mCav.matches); }; cavaletes(); await passo();
  flamulas(cena, S.mats, cel); await passo(); const tr = trono(cena, S.mats); await passo(); const giraArmilar = armilar(cena, S.mats); await passo(); const esc = escudos(cena, S.mats); await passo();
  cavalete(cena, S.mats, new THREE.TextureLoader(), 'media/ponte-guarulhos.jpg', 13.2, FIM + 38.3, -Math.PI / 2 + 0.25, 3.3, 2.5, 2.5);
  const fx = feixes(cena, cel), po = poeira(cena, cel);

  // ---------- reflexo do piso ----------
  let rt = null; const vc = new THREE.PerspectiveCamera(); vc.layers.set(0);
  if (!cel) { rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.tReflexo.value = rt.texture; U.uTemReflexo.value = 1; }
  const rot = new THREE.Matrix4(), alvoV = new THREE.Vector3();
  function refletir() {
    rot.extractRotation(cam.matrixWorld); alvoV.set(0, 0, -1).applyMatrix4(rot).add(cam.position);
    vc.position.set(cam.position.x, -cam.position.y, cam.position.z); vc.up.set(0, 1, 0).applyMatrix4(rot); vc.up.y *= -1; vc.lookAt(alvoV.x, -alvoV.y, alvoV.z);
    vc.near = cam.near; vc.far = 170; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix); vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uMatReflexo.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    S.piso.visible = false; const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; U.uTemReflexo.value = 0;
    renderer.setRenderTarget(rt); renderer.render(cena, vc); renderer.setRenderTarget(null); U.uTemReflexo.value = 1; S.piso.visible = true; renderer.shadowMap.autoUpdate = au;
  }

  // ---------- roteiro da câmera ----------
  // x, y, z, guinada (graus, + esquerda), inclinação, desvio lateral e vertical do quadro
  const Q = (x, y, z, g, i, dx = 0, dy = 0) => ({ x, y, z, g: g * Math.PI / 180, i: i * Math.PI / 180, dx, dy });
  const paradas = {};
  function roteiro() {
    const a = pilha;
    paradas.topo = [a ? Q(0, 3.4, 9, 0, 11, 0, 0.12) : Q(0, 3.1, 9.6, 0, 9.5, 0, 0.06), a ? Q(0, 3.2, 5, 0, 9, 0, 0.12) : Q(0, 3.0, 5, 0, 8, 0, 0.05)];
    paradas.projetos = a ? [Q(0, 3, -1, 0, 9, 0, 0.18), Q(0, 3, -3, 0, 9, 0, 0.18)] : [Q(0.4, 3, 0.5, 0, 8.5, 0.19), Q(0.2, 3, -2.2, 0, 8.5, 0.19)];
    PROJ.forEach(([id, , img], k) => { const s = Math.sign(estX(k)), z = estZ(k); paradas[id] = a ? [Q(s * 3.6, 3.4, z + 14.5, -s * 5, 16, 0, 0.14), Q(s * 3.7, 3.4, z + 12.8, -s * 5, 17, 0, 0.14)] : [Q(-s * 0.9, 3.3, z + 13.4, -s * 3, 10.5), Q(-s * 0.7, 3.2, z + 12.0, -s * 3.5, 11)]; });
    paradas.sobre = a ? [Q(-2, 3.6, FIM + 42.4, -90, 5, 0, 0.16), Q(-1.4, 3.6, FIM + 41.6, -90, 5, 0, 0.16)] : [Q(-4.6, 3.6, FIM + 41.4, -86, 5, -0.2), Q(-3.6, 3.6, FIM + 40.6, -88, 5, -0.2)];
    paradas.ferramentas = a ? [Q(15.9, 5.8, FIM + 30, 90, 1, 0, 0.2), Q(15.8, 5.8, FIM + 30, 90, 1, 0, 0.2)] : [Q(11.9, 5.6, FIM + 30.5, 90, 1.5, 0.22), Q(11.6, 5.6, FIM + 29.6, 90, 1.5, 0.22)];
    paradas.trajetoria = a ? [Q(0, 3.2, FIM + 29, 0, 9, 0, 0.12), Q(0, 4.6, FIM + 17, 0, 10, 0, 0.14)] : [Q(0, 3.1, FIM + 29.5, 0, 8, 0.0), Q(0, 4.6, FIM + 14.4, 0, 9.5, 0.0)];
    paradas.contato = a ? [Q(0, 4.8, FIM + 16, 0, 10, 0, 0.14), Q(0, 4.8, FIM + 15, 0, 10, 0, 0.14)] : [Q(0, 5, FIM + 13.4, 0, 9.5, -0.2), Q(0, 5, FIM + 12, 0, 9.5, -0.2)];
  }
  roteiro(); let trilha = [];
  function mapear() { // cada parada segura a câmera enquanto a placa está parada; entre elas, caminha
    trilha = []; const v = innerHeight; for (const m of marcas) { const p = paradas[m.dataset.parada]; if (!p) continue; const r = m.getBoundingClientRect(), t = r.top + scrollY, b = t + r.height;
      const y0 = m.dataset.parada === 'topo' ? 0 : t - v * 0.12, y1 = Math.max(y0 + 1, b - v * 0.95); trilha.push([y0, p[0], m.dataset.parada, y1], [y1, p[1], m.dataset.parada]); } }
  const K = ['x', 'y', 'z', 'g', 'i', 'dx', 'dy'];
  function noScroll(y) { let i = 0; while (i < trilha.length - 1 && trilha[i + 1][0] <= y) i++; const a = trilha[i], b = trilha[Math.min(i + 1, trilha.length - 1)]; let t = b === a ? 0 : THREE.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1); const viagem = a[2] !== b[2]; if (viagem) t = t * t * (3 - 2 * t); const o = { id: viagem && t > 0.5 ? b[2] : a[2] }; for (const k of K) o[k] = a[1][k] + (b[1][k] - a[1][k]) * t; return o; }
  let W = 0, H = 0;
  function tamanho() { if (mPilha.matches !== pilha) { pilha = mPilha.matches; roteiro(); } cavaletes(); W = tela.clientWidth; H = tela.clientHeight; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.fov = W / H < 0.8 ? 62 : W / H < 1.35 ? 60 : 55; if (rt) rt.setSize(W * 0.5 | 0, H * 0.5 | 0); po.uniforms.uPx.value = pr * H / 900; mapear(); sujo = true; }
  let sujo = true, zSombra = null, at0 = true; chave.shadow.autoUpdate = false; const at = { ...paradas.topo[0] }, rato = { x: 0, y: 0, ax: 0, ay: 0 };
  // olhando para a frente, o que ficou para trás não aparece e não é desenhado; com a câmera virada de lado, aparece
  const deLado = (o) => Math.abs(o.g) > 0.2;
  const visiveis = (o) => { const l = deLado(o); for (const q of S.portal) q.visible = l || o.z > -8; portao.lados.forEach(([g]) => g.visible = l || o.z > -12); for (const e of est) { const d = o.z - e.z; e.g.visible = d > -1 && d < 140; } };
  function aplicar(o, bx = 0, by = 0) { cam.position.set(o.x + bx * 0.35, o.y + by * 0.18, o.z); cam.rotation.set(o.i + by * 0.012, o.g - bx * 0.03, 0); cam.setViewOffset(W, H, -o.dx * W, o.dy * H, W, H); cam.updateMatrixWorld();
    const c = Math.round(o.z / 2) * 2; chave.target.position.set(0, 0, c - 14); chave.position.set(-11, 34, c + 6); chave.target.updateMatrixWorld(); S.B.atualiza(o.z, deLado(o) ? 400 : 16); if (sombra && (c !== zSombra || at0)) { zSombra = c; chave.shadow.needsUpdate = true; } }
  function desenhar() { renderer.info.reset(); if (rt && at.z > FIM) refletir(); renderer.render(cena, cam); }
  addEventListener('resize', tamanho); new ResizeObserver(() => { mapear(); sujo = true; }).observe($('main'));

  // ---------- tempo ----------
  const abrePano = (e, agora) => { if (e.aberto) return; e.aberto = true; const u = e.pano.userData; if (agora || !window.gsap) { u.uAb.value = 1; return; } gsap.to(u.uAb, { value: 1, duration: 2.3, ease: 'power2.inOut' }); gsap.fromTo(u.uQueda, { value: 0 }, { keyframes: [{ value: 1, duration: 1.7, ease: 'power2.in' }, { value: 0, duration: 3.2, ease: 'elastic.out(1,0.35)' }] }); };
  const final = { pano: tr.final, aberto: false };
  tamanho(); const intro = { p: calmo ? 1 : 0 }; let pular = null;
  const alvoInicial = () => noScroll(scrollY);
  portao.abre(calmo ? 1.3 : 0);
  if (calmo) { est.forEach((e) => abrePano(e, 1)); abrePano(final, 1); esc.atualiza(1, 0, 9); }
  const quadroParado = () => { const o = alvoInicial(); Object.assign(at, o); const m = noScroll(scrollY); // câmera pula para a parada mais próxima
    const p = paradas[m.id]; Object.assign(at, p[0]); U.uTempo.value = 3; giraArmilar(2); visiveis(at); aplicar(at); desenhar(); };
  // site da JF: o quadro alterna as três versões com calma; escolher uma nos botões da placa interrompe a troca
  const bv = $$('.versoes button'); let versao = 0, relogioV = 0, soltaV = !calmo, pedeV = null;
  function mudaVersao(i) { const g = cav?.find((q) => q.userData.mostra); if (!g) return; versao = i; g.userData.mostra(i, calmo || !window.gsap ? 0 : 1.4); bv.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); pedeV?.(); }
  bv.forEach((b, i) => b.addEventListener('click', () => { soltaV = false; mudaVersao(i); }));
  const revela = () => raiz.classList.add('cena');
  // programas compilados em paralelo, para a tela e para o reflexo; só depois a cena aparece
  if (rt) { renderer.setRenderTarget(rt); renderer.compile(cena, cam); renderer.setRenderTarget(null); await passo(); } renderer.compile(cena, cam);
  for (let i = 0; i < 1500 && !renderer.info.programs.every((p) => p.isReady()); i++) await new Promise((r) => setTimeout(r, 16));
  { const v = new Set(); cena.traverse((o) => { for (const m of [o.material ?? []].flat()) for (const x of Object.values(m)) if (x?.isTexture && x.image?.width && !x.isRenderTargetTexture) v.add(x); }); for (const x of v) { renderer.initTexture(x); passo.t = 0; await passo(); } }
  let caido = false;
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); caido = true; com3d(false); });
  tela.addEventListener('webglcontextrestored', () => { ambiente(); zSombra = null; caido = false; com3d(true); tamanho(); revela(); if (calmo) quadroParado(); else { ult = performance.now(); requestAnimationFrame(quadro); } });
  if (calmo) { let ag = 0; const pede = () => { if (!ag) ag = requestAnimationFrame(() => { ag = 0; if (!caido) quadroParado(); }); }; pedeV = pede; addEventListener('scroll', pede, { passive: true }); addEventListener('resize', pede); quadroParado(); revela(); setTimeout(pede, 600); setTimeout(pede, 2000); return; }

  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; rato.ax = e.clientX / innerWidth * 2 - 1; rato.ay = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });
  const linhas = $$('[data-escudo]'); linhas.forEach((l) => { l.addEventListener('pointerenter', () => esc.alvo(+l.dataset.escudo)); l.addEventListener('pointerleave', () => esc.alvo(-1)); });
  const DE = pilha ? Q(0, 3.4, 33, 0, 15, 0, 0) : Q(0, 3.2, 31, 0, 16, 0, 0);
  const fim = () => { raiz.classList.remove('abrindo'); };
  // primeiro quadro completo antes de mostrar a cena e de soltar o relógio da abertura
  esc.atualiza(0.01, 0, 0); aplicar(scrollY > innerHeight * 0.5 ? noScroll(scrollY) : DE); desenhar(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); revela();
  if (scrollY > innerHeight * 0.5) { intro.p = 1; fim(); } else {
    raiz.classList.add('abrindo');
    const tl = gsap.timeline({ onComplete: fim }); tl.to(intro, { p: 1, duration: 3.4, ease: 'power2.inOut' });
    pular = () => { tl.progress(1); removeEventListener('wheel', pular); removeEventListener('keydown', tecla); }; const tecla = (e) => { if (e.key === 'Escape') pular(); };
    addEventListener('wheel', pular, { passive: true, once: true }); addEventListener('touchmove', pular, { passive: true, once: true }); const rolou = () => { if (scrollY > innerHeight * 0.12) { removeEventListener('scroll', rolou); pular(); } }; addEventListener('scroll', rolou, { passive: true }); addEventListener('keydown', tecla); $('.pular').addEventListener('click', pular);
  }
  let ult = performance.now(), t = 0, visivel = true, sx = 0, soma = 0, cont = 0, nivel = 0, espEsc = 0, zAnt = 0;
  Object.assign(at, noScroll(scrollY));
  document.addEventListener('visibilitychange', () => { visivel = !document.hidden; if (visivel && !caido) { ult = performance.now(); requestAnimationFrame(quadro); } });
  function quadro(ag) {
    if (!visivel || caido) return; requestAnimationFrame(quadro); if (ag - ult < 14.5) return; const bruto = ag - ult, dt = Math.min(0.05, Math.max(0.001, bruto / 1000)); ult = ag; t += dt; U.uTempo.value = t;
    const o = noScroll(scrollY), k = 1 - Math.exp(-dt * 4.6); for (const c of K) at[c] += (o[c] - at[c]) * k;
    rato.x += (rato.ax - rato.x) * dt * 2.5; rato.y += (rato.ay - rato.y) * dt * 2.5;
    let c = at; if (intro.p < 1) { c = {}; const e = THREE.MathUtils.smoothstep(intro.p, 0.1, 1); for (const q of K) c[q] = DE[q] + (at[q] - DE[q]) * e; }
    at0 = intro.p < 1; portao.abre((1.3 + 0.26 * THREE.MathUtils.smoothstep(6 - c.z, 0, 7)) * THREE.MathUtils.smoothstep(intro.p, 0.08, 0.86));
    const vz = (c.z - zAnt) / dt; zAnt = c.z; const passo = Math.min(1, Math.abs(vz) / 6); sx += dt * passo * 5; // leve cadência de passos
    const h = Math.sin(sx) * 0.035 * passo; aplicar(c, rato.x, rato.y); cam.position.y += h; cam.updateMatrixWorld();
    for (const e of est) { const d = c.z - e.z; if (!e.aberto && d < 41 && intro.p > 0.72 + (c.z > 0 && e.z < -20 ? 0.2 : 0)) abrePano(e); const prox = Math.exp(-((d - 1) ** 2) / 14) * Math.min(1, Math.abs(vz) / 8); e.pano.userData.uVento.value += (rato.x * 0.25 - Math.sign(vz) * -prox * 0.9 - e.pano.userData.uVento.value) * dt * 2; }
    if (soltaV && raiz.dataset.em === 'jf') { relogioV += dt; if (relogioV > 5.5) { relogioV = 0; mudaVersao((versao + 1) % 3); } }
    if (!final.aberto && c.z < FIM + 36) abrePano(final); tr.chama.scale.y = 1; tr.chama.material.color.setRGB(1.5, 1.0 + Math.sin(t * 9) * 0.06, 0.36);
    if (c.z < FIM + 56) { giraArmilar(t); espEsc = Math.min(3, espEsc + (c.z < FIM + 42 ? dt * 1.1 : 0)); esc.atualiza(dt, t, espEsc); }
    visiveis(c);
    desenhar();
    // qualidade adaptável: baixa a resolução antes de perder fluidez
    if (intro.p >= 1 && bruto < 200) { soma += bruto; if (++cont === 50) { const m = soma / cont; soma = cont = 0; if (m > 21 && nivel < 3) { nivel++; if (nivel === 3 && rt) { U.uTemReflexo.value = 0; rt.dispose(); rt = null; } else pr = Math.max(cel ? 0.9 : 1, pr * 0.8); tamanho(); } } }
  }
  requestAnimationFrame((a) => { ult = a; quadro(a); });
  window.__salao = { cam, at, paradas, get nivel() { return nivel; } };
}
