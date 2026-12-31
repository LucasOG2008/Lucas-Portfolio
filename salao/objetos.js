import * as THREE from 'three';
import { FIM, DEGRAU0, PLAT, ESP, estX, estZ, ogiva, NB, BAIA } from './medidas.js';
import { banhar, U } from './luz.js';
import { junta, so, caixa, torno, varre, formaOgiva, extr, M } from './arquitetura.js';
import { estandarte, flamula, tela, texCanvas } from './texturas.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mudo = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

// ---------- pano: enrola, desenrola, ondula ----------
const GLSL_PANO = (larg) => /* glsl */`
uniform float uTempo, uAb, uL, uF, uVento, uQueda;
vec3 pPano(vec2 q){
  float s = (1.0 - q.y) * uL, x = (q.x - 0.5) * ${larg.toFixed(3)}, U = uL * uAb, t = uTempo;
  float r = sqrt(0.0036 + max(0.0, uL - U) * 0.011); vec3 p = vec3(x, -s, 0.0);
  float solto = smoothstep(0.0, 1.6, s) * smoothstep(0.0, 0.5, U - s + 0.45);
  if (s > U) { float th = (s - U) / r; p.y = -U - r * sin(th); p.z = r - r * cos(th); }
  float k = s / uL, an = 1.0 + uQueda * 1.6;
  float d = 0.17 * sin(x * 4.1 + uF + 0.7 * sin(s * 0.42 - t * 0.55)) + 0.075 * sin(x * 8.7 - uF * 2.0 + 0.9 * sin(s * 0.6 + t * 0.4)) + 0.02 * sin(x * 17.0 + s * 0.8 + uF);
  p.z += solto * (0.4 + 0.75 * k) * d;
  p.z += solto * k * (0.13 * sin(s * 0.75 - t * 1.05 + uF) * an + uVento * 0.55 * k + 0.05 * sin(x * 1.7 + t * 0.8));
  p.x *= 1.0 - 0.035 * solto * (0.5 + 0.5 * sin(s * 0.9 + uF)) * k; p.x += solto * k * k * uVento * 0.12;
  // cai em barriga entre as argolas da vara
  p.y -= 0.07 * (0.5 - 0.5 * cos(q.x * 6.2831853 * 6.0)) * smoothstep(0.7, 0.0, s);
  return p;
}
vec3 nPano(vec2 q){ float e = 0.006; vec3 a = pPano(q + vec2(e, 0.0)) - pPano(q - vec2(e, 0.0)); vec3 b = pPano(q + vec2(0.0, e * 0.5)) - pPano(q - vec2(0.0, e * 0.5)); return normalize(cross(a, b)); }
varying float vFundo;`;
export function pano(W, L, tx, fase, segs = [44, 90], emissivo = 0.1) {
  const unif = { uAb: { value: 0.02 }, uL: { value: L }, uF: { value: fase }, uVento: { value: 0 }, uQueda: { value: 0 } };
  const mat = banhar(new THREE.MeshStandardMaterial({ map: tx.mapa, metalnessMap: tx.metal, metalness: 0.9, roughness: 0.88, bumpMap: tx.metal, bumpScale: 2.4, side: THREE.DoubleSide, alphaTest: 0.5 }), {
    unif, tecido: true, luz: 0.85, decl: 'varying float vFundo;',
    vert: { decl: GLSL_PANO(W), normal: 'vec3 objectNormal = nPano(uv);', pos: 'vec3 transformed = pPano(uv); vFundo = transformed.z;' },
    // ponta em bico, trama e sombra no fundo das dobras
    extra: /* glsl */`{ float bx = abs(vMapUv.x - 0.5) * 2.0; float by = vMapUv.y * ${L.toFixed(2)}; if (by < bx * ${(L * 118 / (640 * L / W)).toFixed(3)}) discard;
      vec2 tr = vMapUv * vec2(${(W * 46).toFixed(1)}, ${(L * 46).toFixed(1)}); float tf = smoothstep(0.7, 0.2, fwidth(tr.x)); diffuseColor.rgb *= 1.0 + tf * 0.09 * (sin(tr.x * 6.283) * sin(tr.y * 6.283));
      diffuseColor.rgb *= clamp(0.82 + vFundo * 1.7, 0.42, 1.2); }`,
    fim: `{ float rz = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5); outgoingLight += diffuseColor.rgb * (rz * 0.55 + ${emissivo.toFixed(2)}); }`
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, L, ...segs), mat); m.frustumCulled = false; m.receiveShadow = true; m.userData = unif; return m;
}
export const PROJ = [
  ['jfcentral', 'JF|CENTRAL', 0], ['contacta', 'SISTEMAS|CONTACTA', 0], ['yggdrasil', 'YGGDRASIL', 'yggdrasil-mundo.jpg'], ['vigia', 'VIGIA', 0],
  ['evolua', 'EVOLUA+', 'evolua-site.jpg'], ['jb', 'JB CARGO', 'jb-cargo.jpg'], ['jf', 'JF CONSULTORIA', 'jf-site.jpg'], ['cartao', 'TEMPO DE CASA', 'cartao-medalhas.jpg']];
const vara = (W) => { const l = [new THREE.CylinderGeometry(0.075, 0.075, W + 0.5, 16).rotateZ(Math.PI / 2)]; for (const s of [-1, 1]) l.push(torno([[0, 0.62], [0.05, 0.52], [0.03, 0.46], [0.15, 0.34], [0.19, 0.22], [0.13, 0.1], [0.07, 0.06], [0.13, 0.02], [0.13, -0.04], [0.07, -0.08]], 16).rotateZ(-s * Math.PI / 2).translate(s * (W / 2 + 0.25), 0, 0)); return junta(l); };
const pontal = (W) => { const l = []; for (let i = 0; i < 7; i++) l.push(new THREE.TorusGeometry(0.105, 0.022, 8, 18).rotateY(Math.PI / 2).translate((i / 6 - 0.5) * (W - 0.1), 0, 0)); return junta(l); };
export async function estandartes(cena, mats, cel, passo) {
  const W = 4.4, G = vara(W), A = pontal(W), corr = [], lst = [],
    N = PROJ.length;
  for (let k = 0; k < N; k++) { const [id, tit, img] = PROJ[k]; await passo();
    const L = img && !cel ? 6.7 : 8.6, g = new THREE.Group(), x = estX(k); g.position.set(x, 12.7, estZ(k)); g.rotation.y = -Math.sign(x) * 0.2;
    const p = pano(W, L, estandarte(id, tit, W, L, k % 3 === 1), k * 1.7, cel ? [26, 50] : [44, 90]); p.position.y = -0.06; g.add(p);
    g.add(new THREE.Mesh(G, mats.prata), new THREE.Mesh(A, mats.ouro));
    for (const s of [-1, 1]) corr.push(new THREE.CylinderGeometry(0.02, 0.02, 16, 6).translate(x + s * (W / 2 - 0.3) * Math.cos(0.2), 20.7, estZ(k) + s * Math.sign(x) * (W / 2 - 0.3) * Math.sin(0.2)));
    cena.add(g); lst.push({ id, g, pano: p, z: estZ(k), aberto: false });
  }
  const c = new THREE.Mesh(junta(corr), mats.prataEsc); cena.add(c);
  return lst;
}
// quadro na proporção de cada imagem; as medalhas têm recorte próprio [x, y, largura, altura] em fração, a partir de baixo
const QUADRO = { yggdrasil: [1360 / 720], evolua: [1400 / 668], jb: [1200 / 650], jf: [1200 / 700], cartao: [1.7, [0.14, 0.16, 0.72, 0.565]] };
export function cavaletesProj(cena, mats) {
  const load = new THREE.TextureLoader(), l = [];
  PROJ.forEach(([id, , img], k) => { if (!img) return; const x = estX(k), [q, corte] = QUADRO[id], w = q > 2 ? 4.7 : 4.5; l.push(cavalete(cena, mats, load, 'media/' + img, x * 0.86, estZ(k) + 2.4, -Math.sign(x) * 0.26, w, w / q, 2.25, corte)); if (id === 'jf') versoes(l.at(-1), load, ['jf-esteira.jpg', 'jf-placas.jpg'], w, w / q); });
  return l;
}
// outras versões do mesmo site, em camadas sobre a primeira; mostra(i) passa de uma a outra
function versoes(g, load, arq, w, h) {
  const cam = arq.map((a, i) => { const t = load.load('media/' + a); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false, transparent: true, opacity: 0, depthWrite: false })); m.position.z = 0.05 + i * 0.02; m.renderOrder = 1 + i; m.visible = false; g.add(m); return m; });
  let at = 0; const poe = (m, v) => { window.gsap?.killTweensOf(m.material); m.material.opacity = v; m.visible = v > 0; };
  g.userData.mostra = (i, dura) => { if (i === at) return; const de = cam[at - 1], para = cam[i - 1]; cam.forEach((m) => { if (m !== de && m !== para) poe(m, 0); });
    if (i > at) { if (de) poe(de, 1); poe(para, dura ? 0.001 : 1); if (dura) gsap.to(para.material, { opacity: 1, duration: dura, ease: 'sine.inOut' }); }
    else { if (para) poe(para, 1); poe(de, dura ? 1 : 0); if (dura) gsap.to(de.material, { opacity: 0, duration: dura, ease: 'sine.inOut', onComplete: () => { de.visible = false; } }); }
    at = i; };
}
const quadro = (w, h) => { const s = new THREE.Shape(), b = 0.3; s.moveTo(-w / 2 - b, -h / 2 - b); s.lineTo(w / 2 + b, -h / 2 - b); s.lineTo(w / 2 + b, h / 2 + b); s.lineTo(-w / 2 - b, h / 2 + b); s.closePath(); const f = new THREE.Path(); f.moveTo(-w / 2, -h / 2); f.lineTo(w / 2, -h / 2); f.lineTo(w / 2, h / 2); f.lineTo(-w / 2, h / 2); f.closePath(); s.holes.push(f); return extr(s, 0.12, 0.07, 4); };
export function cavalete(cena, mats, load, src, x, z, ry, w = 4.5, h = 2.45, y = 2.25, corte = null) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(-0.05, ry, 0, 'YXZ');
  const t = load.load(src, (tx) => { const a = tx.image.width / tx.image.height, q = w / h; if (corte) { tx.offset.set(corte[0], corte[1]); tx.repeat.set(corte[2], corte[3]); } else if (a > q) { tx.repeat.set(q / a, 1); tx.offset.set((1 - q / a) / 2, 0); } else { tx.repeat.set(1, a / q); tx.offset.set(0, 1 - a / q); } }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const im = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); im.position.z = 0.03;
  const q = mudo(new THREE.Mesh(quadro(w, h), mats.prata)); const fi = new THREE.Mesh(quadroFio(w, h), mats.ouro);
  const pes = junta([caixa(0.12, y + h / 2 + 0.7, 0.12, -w * 0.3, -(y - h / 2 - 0.7) / 2 - 0.1 - h / 2 + h / 2 - 0.0, -0.18), caixa(0.12, y + h / 2 + 0.7, 0.12, w * 0.3, -(y - h / 2 - 0.7) / 2 - 0.1, -0.18), caixa(w * 0.9, 0.1, 0.34, 0, -h / 2 - 0.36, 0.05), torno([[0, 0.3], [0.05, 0.2], [0.12, 0.08], [0.05, 0]], 12).translate(-w * 0.3, h / 2 + 0.55, -0.18), torno([[0, 0.3], [0.05, 0.2], [0.12, 0.08], [0.05, 0]], 12).translate(w * 0.3, h / 2 + 0.55, -0.18)]);
  g.add(im, q, fi, mudo(new THREE.Mesh(pes, mats.prataEsc))); cena.add(g); return g;
}
const quadroFio = (w, h) => { const l = []; for (const [W, H, e] of [[w + 0.05, h + 0.05, 0.035]]) l.push(caixa(W + e, e, e, 0, H / 2, 0.17), caixa(W + e, e, e, 0, -H / 2, 0.17), caixa(e, H, e, W / 2, 0, 0.17), caixa(e, H, e, -W / 2, 0, 0.17)); for (const x of [-1, 1]) for (const y of [-1, 1]) l.push(new THREE.OctahedronGeometry(0.15).scale(1, 1, 0.5).translate(x * (w / 2 + 0.16), y * (h / 2 + 0.16), 0.2)); return junta(l); };
// flâmulas verdes nas colunas, face para quem entra
export function flamulas(cena, mats, cel) {
  const W = 1.5, L = 5.6, p = pano(W, L, flamula(), 0.6, cel ? [10, 24] : [16, 40], 0.06); p.userData.uAb.value = 1.0;
  const mt = []; for (let j = 1; j <= NB; j++) for (const s of [-1, 1]) if (j !== NB - 2 || s > 0) mt.push(M(s * 7.1, 12.1, -BAIA * j + 0.35));
  for (const s of [-1, 1]) mt.push(M(s * 17, 15.8, 2.7, 0, 2, 2, 1));
  const im = new THREE.InstancedMesh(p.geometry, p.material, mt.length); mt.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; im.receiveShadow = true; cena.add(im);
  const v = new THREE.InstancedMesh(junta([new THREE.CylinderGeometry(0.05, 0.05, 2.5, 10).rotateZ(Math.PI / 2), torno([[0, 0.3], [0.05, 0.22], [0.11, 0.1], [0.04, 0]], 12).rotateZ(Math.PI / 2).translate(-1.25, 0, 0), torno([[0, 0.3], [0.05, 0.22], [0.11, 0.1], [0.04, 0]], 12).rotateZ(-Math.PI / 2).translate(1.25, 0, 0)]), mats.ouro, mt.length); const q = new THREE.Matrix4(); mt.forEach((m, i) => v.setMatrixAt(i, q.copy(m).setPosition(m.elements[12] + (m.elements[0] > 1 ? 0 : Math.sign(m.elements[12]) * 0.3), m.elements[13] + 0.04, m.elements[14]))); v.frustumCulled = false; cena.add(v);
}
// ---------- portões ----------
export function portoes(cena, mats) {
  const w = 5.45, H = 17.3, forma = (d) => { const s = new THREE.Shape(); s.moveTo(d, d); s.lineTo(w - d, d); s.lineTo(w - d, H - d * 1.5); const og = ogiva(5.45, 5.75, 40).filter(([x]) => x < 0); for (const [x, y] of og.reverse()) { const X = 5.45 + x; if (X > d) s.lineTo(X, 11.55 + y - d * 1.2); } s.lineTo(d, 11.5); s.closePath(); return s; };
  const esm = banhar(new THREE.MeshPhysicalMaterial({ color: 0x0a5c3d, roughness: 0.3, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.15 }));
  const raios = [], alma = extr(forma(0.06), 0.16).translate(0, 0, -0.08), q = forma(0); const furos = [], pir = [], cr = [], lin = 6, larg = 2.1, alt = 1.62;
  for (let j = 0; j < lin; j++) for (let i = 0; i < 2; i++) { const x = 0.42 + i * (larg + 0.4), y = 0.55 + j * (alt + 0.32), f = new THREE.Path(); f.moveTo(x, y); f.lineTo(x + larg, y); f.lineTo(x + larg, y + alt); f.lineTo(x, y + alt); f.closePath(); q.holes.push(f); furos.push([x + larg / 2, y + alt / 2]);
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.5, 0.98, 0.14, 4, 1).rotateY(Math.PI / 4).rotateX(s * Math.PI / 2).scale(larg / 1.62, alt / 1.62, 1).translate(x + larg / 2, y + alt / 2, s * 0.14); pir.push(g);
      const rs = new THREE.Shape(); for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2, r = 0.2 + 0.2 * Math.abs(Math.cos(a * 2)) ** 1.4; k ? rs.lineTo(Math.cos(a) * r, Math.sin(a) * r) : rs.moveTo(r, 0); } cr.push(extr(rs, 0.05, 0.03, 2).translate(x + larg / 2, y + alt / 2, s > 0 ? 0.21 : -0.26)); } }
  { // tímpano: campo verde com raios dourados que nascem da junção das folhas
    const f = new THREE.Path(), yb = 12.3; f.moveTo(w - 0.3, yb); f.lineTo(w - 0.3, H - 1.25); for (const [x, y] of ogiva(4.75, 4.45, 30).filter(([a]) => a < -0.35).reverse()) if (12.0 + y > yb) f.lineTo(5.45 + x, 12.0 + y); f.lineTo(0.98, yb); f.closePath(); q.holes.push(f);
    for (let i = 0; i < 6; i++) { const a = 0.13 + i * 0.27, L = 3.55 - 0.45 * Math.abs(i - 5) * 0.35 - (i === 0 ? 0.25 : 0), s = new THREE.Shape(); s.moveTo(-0.1, 1.15); s.lineTo(0, L); s.lineTo(0.1, 1.15); s.closePath(); for (const l of [0.1, -0.16]) raios.push(extr(s, 0.06, 0.02).rotateZ(Math.PI / 2 - a).translate(w - 0.02, yb + 0.1, l)); }
    for (const l of [0.14, -0.14]) raios.push(new THREE.TorusGeometry(0.85, 0.07, 10, 30, Math.PI / 2).rotateZ(Math.PI / 2).translate(w - 0.02, yb + 0.1, l)); }
  const moldura = extr(q, 0.26, 0.05, 2).translate(0, 0, -0.13); const cravos = [];
  for (let j = 0; j <= lin; j++) for (const x of [0.2, 0.42 + larg + 0.2, w - 0.22]) for (const s of [-1, 1]) cravos.push(new THREE.SphereGeometry(0.095, 12, 6, 0, 7, 0, Math.PI / 2).rotateX(s * Math.PI / 2).translate(x, 0.4 + j * (alt + 0.32), s * 0.18));
  const argola = junta([new THREE.TorusGeometry(0.36, 0.055, 10, 32).translate(w - 0.5, 5.2, 0.32), new THREE.TorusGeometry(0.36, 0.055, 10, 32).translate(w - 0.5, 5.2, -0.32), new THREE.SphereGeometry(0.16, 16, 12).translate(w - 0.5, 5.58, 0.28), new THREE.SphereGeometry(0.16, 16, 12).translate(w - 0.5, 5.58, -0.28)]);
  const gs = [[junta([alma, ...pir]), esm], [junta([moldura, ...cr]), mats.prata], [junta([...cravos, argola, ...raios]), mats.ouro]], lados = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 5.5, 0, 0.7); g.scale.x = -s; for (const [a, m] of gs) { const n = s > 0 ? a.clone() : a; const h = new THREE.Mesh(n, m); g.add(mudo(h)); } cena.add(g); lados.push([g, s]); }
  return { abre(a) { for (const [g, s] of lados) g.rotation.y = -s * a; }, lados };
}
// ---------- trono ----------
export function trono(cena, mats) {
  const g = new THREE.Group(); g.position.set(0, 5 * ESP, FIM - 3.2);
  const costas = formaOgiva(1.55, 0.6, 4.9, 2.3), furo = formaOgiva(1.08, 2.0, 4.7, 1.7, THREE.Path); costas.holes.push(furo);
  const pin = torno([[0, 1.25], [0.05, 1.05], [0.03, 0.95], [0.16, 0.72], [0.2, 0.55], [0.12, 0.36], [0.06, 0.32], [0.17, 0.24], [0.17, 0.14], [0.24, 0.08], [0.24, 0]], 20);
  const marm = [caixa(4.6, 0.34, 3.8, 0, 0.17, 0.5), caixa(4.1, 0.26, 3.3, 0, 0.47, 0.5), caixa(3.3, 1.0, 2.3, 0, 1.1, 0.45), caixa(3.5, 0.14, 2.5, 0, 1.66, 0.45), extr(costas, 0.4, 0.06, 3).translate(0, 0, -1.05), caixa(2.6, 4.6, 0.12, 0, 3.4, -1.0)];
  const prata = [], ouro = [];
  for (const s of [-1, 1]) { marm.push(caixa(0.56, 1.0, 2.2, s * 1.52, 2.2, 0.35)); prata.push(caixa(0.7, 0.16, 2.5, s * 1.52, 2.78, 0.4), new THREE.CylinderGeometry(0.34, 0.34, 0.72, 24).rotateZ(Math.PI / 2).translate(s * 1.52, 2.66, 1.6)); ouro.push(new THREE.SphereGeometry(0.15, 16, 12).scale(0.5, 1, 1).translate(s * 1.9, 2.66, 1.6), new THREE.SphereGeometry(0.2, 16, 12).scale(1, 1, 0.5).translate(s * 1.52, 2.1, 1.47));
    prata.push(torno([[0.24, 0.6], [0.24, 0.9], [0.17, 1.0], [0.17, 5.4], [0.22, 5.5], [0.3, 5.75], [0.3, 5.9], [0, 5.9]], 20).translate(s * 1.78, 0, -0.85)); ouro.push(pin.clone().translate(s * 1.78, 5.9, -0.85), new THREE.TorusGeometry(0.19, 0.035, 8, 24).rotateX(Math.PI / 2).translate(s * 1.78, 3, -0.85)); }
  ouro.push(pin.clone().scale(1.35, 1.25, 1.35).translate(0, 7.2, -0.85));
  { const p = ogiva(1.13, 1.78, 30).map(([x, y]) => V(x, 4.7 + y, -0.58)); p.unshift(V(-1.13, 2, -0.58)); p.push(V(1.13, 2, -0.58)); ouro.push(varre(p, V(0, 0, 1), [[0.05, -0.05], [-0.05, -0.05], [-0.09, 0], [-0.05, 0.05], [0.05, 0.05]]));
    for (let i = 3; i < 28; i += 3) { const [x, y] = ogiva(1.62, 2.42, 30)[i]; prata.push(torno([[0, 0.36], [0.07, 0.24], [0.11, 0.14], [0.05, 0.04], [0.08, 0]], 10).rotateZ(-x * 0.62).translate(x, 4.9 + y, -0.85)); } }
  // sol atrás do espaldar
  for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20, L = i % 2 ? 2.55 : 3.3, s = new THREE.Shape(); s.moveTo(-0.075, 1.5); s.lineTo(0, L); s.lineTo(0.075, 1.5); s.closePath(); const r = extr(s, 0.04, 0.02).rotateZ(a).translate(0, 5.4, -1.55); (i % 2 ? prata : ouro).push(r); }
  prata.push(new THREE.TorusGeometry(1.75, 0.07, 10, 72).translate(0, 5.4, -1.5));
  // veludo capitonê
  const vel = (w, h) => { const q = new THREE.PlaneGeometry(w, h, 44, 60), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.46, y = p.getY(i) / 0.6, a = Math.abs(Math.sin((x + y) * Math.PI / 2) * Math.sin((x - y) * Math.PI / 2)); p.setZ(i, 0.17 * Math.pow(a, 0.45)); } q.computeVertexNormals(); return q; };
  const veludo = banhar(new THREE.MeshStandardMaterial({ color: 0x0b5f3e, roughness: 0.8 }), { fim: '{ float rz = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); outgoingLight += diffuseColor.rgb * (rz * 0.9 + 0.06); }' });
  const almof = new THREE.BoxGeometry(2.4, 0.42, 2.1, 20, 6, 20); { const p = almof.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 1.2, z = p.getZ(i) / 1.05, e = (1 - x ** 6) * (1 - z ** 6); p.setY(i, p.getY(i) * (0.55 + 0.6 * e)); } almof.computeVertexNormals(); }
  const vs = junta([vel(2.2, 4.6).translate(0, 4.2, -0.93), almof.translate(0, 1.95, 0.55)]);
  const vm = mudo(new THREE.Mesh(vs, veludo)); g.add(vm);
  g.add(mudo(new THREE.Mesh(junta(marm), mats.pedra)), mudo(new THREE.Mesh(junta(prata), mats.prata)), mudo(new THREE.Mesh(junta(ouro), mats.ouro))); cena.add(g);
  const f = pano(4.4, 9, estandarte('lg', 'LUCAS|OLIVEIRA GOMES', 4.4, 9, false), 2.2); f.position.set(0, 20.4, FIM - 6.9); f.userData.uAb.value = 0.02; cena.add(f);
  const v = new THREE.Mesh(vara(4.4), mats.ouro); v.position.set(0, 20.46, FIM - 6.9); cena.add(v);
  // castiçais que ladeiam a escada
  const cas = torno([[0.55, 0], [0.55, 0.1], [0.3, 0.24], [0.14, 0.4], [0.1, 0.7], [0.18, 0.86], [0.1, 1.0], [0.07, 1.8], [0.16, 2.0], [0.07, 2.2], [0.06, 3.0], [0.2, 3.2], [0.5, 3.36], [0.56, 3.5], [0.5, 3.52], [0, 3.4]], 28);
  const chama = new THREE.Mesh(junta([-1, 1].flatMap((s) => [0, 1, 2].map((i) => torno([[0, 0.62], [0.05, 0.45], [0.11, 0.2], [0.09, 0.06], [0, 0]], 12).translate(s * (5.7 - i * 0.7), i * 2 * ESP + 3.52, DEGRAU0 - i * 2 * PLAT - 1.1)))), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.0, 0.36), fog: false }));
  const c = mudo(new THREE.Mesh(junta([-1, 1].flatMap((s) => [0, 1, 2].map((i) => cas.clone().translate(s * (5.7 - i * 0.7), i * 2 * ESP, DEGRAU0 - i * 2 * PLAT - 1.1)))), mats.prata)); cena.add(c, chama);
  return { g, final: f, chama };
}
// ---------- galeria: esfera armilar ----------
export function armilar(cena, mats) {
  const g = new THREE.Group(); g.position.set(11.6, 5.15, FIM + 42); const faixa = (R, l, e) => torno([[R - e, -l], [R, -l], [R, l], [R - e, l], [R - e, -l]], 96);
  const an = []; const add = (geo, m, rx, rz, v) => { const o = new THREE.Group(), q = mudo(new THREE.Mesh(geo, m)); q.rotation.set(rx, 0, rz); o.add(q); g.add(o); an.push([o, v]); return o; };
  add(faixa(2.15, 0.12, 0.07), mats.prata, Math.PI / 2, 0, 0); add(faixa(1.98, 0.07, 0.06), mats.prata, 0.41, 0, 0.12); add(junta([faixa(1.82, 0.2, 0.05), new THREE.TorusGeometry(1.83, 0.025, 8, 90).rotateX(Math.PI / 2).translate(0, 0.2, 0), new THREE.TorusGeometry(1.83, 0.025, 8, 90).rotateX(Math.PI / 2).translate(0, -0.2, 0)]), mats.ouro, 0, 0.42, 0.2);
  add(faixa(1.66, 0.05, 0.05), mats.prata, Math.PI / 2, 0.5, -0.16); add(faixa(1.5, 0.05, 0.05), mats.prata, 1.0, 0.9, 0.24);
  const ax = junta([new THREE.CylinderGeometry(0.03, 0.03, 4.7, 10), new THREE.ConeGeometry(0.1, 0.34, 14).translate(0, 2.45, 0), new THREE.SphereGeometry(0.1, 14, 10).translate(0, -2.4, 0)]); const e = new THREE.Mesh(ax, mats.ouro); e.rotation.z = 0.41; g.add(e);
  const glo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 4), new THREE.MeshPhysicalMaterial({ color: 0x0c7a4c, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 })); g.add(glo); an.push([glo, 0.3]);
  const ped = mudo(new THREE.Mesh(junta([caixa(2.6, 0.3, 2.6, 0, 0.15, 0), caixa(2.3, 0.2, 2.3, 0, 0.4, 0), torno([[1.0, 0.5], [1.05, 0.62], [0.9, 0.8], [0.72, 0.95], [0.66, 1.5], [0.68, 1.9], [0.82, 2.08], [1.0, 2.18], [1.05, 2.3], [1.05, 2.42], [0, 2.42]], 40)]), mats.pedra)); ped.position.set(11.6, 0, FIM + 42); cena.add(ped);
  const sup = mudo(new THREE.Mesh(junta([torno([[0.5, 2.42], [0.46, 2.52], [0.14, 2.62], [0.1, 2.8], [0.16, 2.92], [0.08, 3.02]], 24)]), mats.ouro)); sup.position.copy(ped.position); cena.add(sup); cena.add(g);
  return (t) => { for (const [o, v] of an) if (v) o.rotation.y = t * v; };
}
// ---------- parede de escudos ----------
export const FERR = [['JavaScript', 'Python', 'PHP', 'TypeScript', 'SQL', 'HTML e CSS', 'C#'], ['Node.js', 'FastAPI', 'PostgreSQL', 'MySQL', 'Supabase', 'SQLAlchemy', 'pytest', 'Vitest'], ['React', 'Tailwind', 'Vite', 'Electron', 'three.js'], ['Ollama', 'Claude Code', 'Git', 'Excel']]; // mesma ordem dos data-escudo em index.html
export function escudos(cena, mats) {
  const X = -7.3, zc = FIM + 30, W = 15.4, H = 12, pil = [], base = [caixa(0.9, H, W, X - 0.45, H / 2, zc), caixa(1.3, 0.5, W + 0.6, X - 0.45, 0.25, zc), caixa(1.2, 0.3, W + 0.4, X - 0.45, 0.62, zc), caixa(1.3, 0.24, W + 0.4, X - 0.45, H, zc), caixa(1.7, 0.4, W + 0.9, X - 0.45, H + 0.3, zc), caixa(1.4, 0.2, W + 0.5, X - 0.45, H + 0.6, zc)];
  for (let i = 0; i < 22; i++) base.push(caixa(0.22, 0.2, 0.3, X + 0.12, H - 0.22, zc - W / 2 + 0.5 + i * (W - 1) / 21)); // dentículos
  for (const s of [-1, 1]) { base.push(caixa(0.3, H - 1.4, 0.9, X + 0.1, H / 2 + 0.1, zc + s * (W / 2 - 0.55)), caixa(0.44, 0.4, 1.1, X + 0.1, H - 0.7, zc + s * (W / 2 - 0.55)), caixa(0.44, 0.4, 1.1, X + 0.1, 1.0, zc + s * (W / 2 - 0.55))); }
  const par = mudo(new THREE.Mesh(junta(base), mats.pedra)); cena.add(par);
  const campo = new THREE.Mesh(so(caixa(0.06, H - 1.6, W - 2.4, X + 0.01, H / 2 + 0.12, zc)), banhar(new THREE.MeshStandardMaterial({ color: 0x0d5b3d, roughness: 0.55 }), { marm: 0.2 })); campo.receiveShadow = true; cena.add(campo);
  const esc = (k) => { const s = new THREE.Shape(); s.moveTo(-0.8 * k, 0.92 * k); s.quadraticCurveTo(-0.4 * k, 0.8 * k, 0, 0.98 * k); s.quadraticCurveTo(0.4 * k, 0.8 * k, 0.8 * k, 0.92 * k); s.lineTo(0.8 * k, 0.05 * k); s.quadraticCurveTo(0.74 * k, -0.62 * k, 0, -1.02 * k); s.quadraticCurveTo(-0.74 * k, -0.62 * k, -0.8 * k, 0.05 * k); s.closePath(); return s; };
  const aro = esc(1); aro.holes.push(new THREE.Path(esc(0.86).getPoints(16))); const gA = so(extr(aro, 0.14, 0.05, 3)), gC = new THREE.ShapeGeometry(esc(0.9), 18);
  { const p = gC.attributes.position, u = gC.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); u.setXY(i, x / 1.6 + 0.5, (y + 1) / 2); p.setZ(i, 0.1); } gC.computeVertexNormals(); }
  const n = FERR.flat().length, [c, x] = tela(6 * 340, 4 * 425);
  const pos = []; let k = 0; FERR.forEach((l, j) => l.forEach((t, i) => {
    const cx = k % 6, cy = k / 6 | 0; x.save(); x.translate(cx * 340 + 170, cy * 425 + 212); const cl = j % 2 === 0;
    x.fillStyle = cl ? '#f2f6f3' : '#0b6a45'; x.fillRect(-170, -213, 340, 426); x.fillStyle = cl ? '#0b6a45' : '#eaf1ee';
    if (j === 0) { x.fillRect(-170, -213, 340, 112); } else if (j === 1) { x.beginPath(); x.moveTo(-170, 60); x.lineTo(0, 165); x.lineTo(170, 60); x.lineTo(170, 100); x.lineTo(0, 208); x.lineTo(-170, 100); x.fill(); } else if (j === 2) { x.fillRect(-170, 72, 340, 200); } else { x.beginPath(); x.moveTo(-170, -213); x.lineTo(0, -110); x.lineTo(170, -213); x.fill(); }
    x.fillStyle = '#c9983a'; for (const q of j === 0 ? [-60, 0, 60] : j === 2 ? [0] : [0]) { x.save(); x.translate(q, j === 0 ? -150 : j === 1 ? -120 : j === 2 ? 122 : 108); x.rotate(Math.PI / 4); x.fillRect(-15, -15, 30, 30); x.restore(); }
    x.fillStyle = cl ? '#07422b' : '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 62; x.font = `700 ${f}px "Alegreya Sans", sans-serif`; const pal = t === 'Claude Code' ? ['Claude', 'Code'] : t === 'HTML e CSS' ? ['HTML', 'e CSS'] : [t]; f = Math.min(66, f * 246 / Math.max(...pal.map((q) => x.measureText(q).width))); x.font = `700 ${f}px "Alegreya Sans", sans-serif`; pal.forEach((q, a) => x.fillText(q, 0, (a - (pal.length - 1) / 2) * f - (j === 2 ? 30 : 5))); x.restore();
    pos.push([X + 0.16, 10.0 - j * 2.55, zc - (i - (l.length - 1) / 2) * 1.53]); k++;
  }));
  const tx = texCanvas(c), uvo = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uvo[i * 2] = i % 6; uvo[i * 2 + 1] = 3 - (i / 6 | 0); } gC.setAttribute('cel', new THREE.InstancedBufferAttribute(uvo, 2));
  const mC = new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 }); mC.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cel;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = (cel + clamp(uv, 0.01, 0.99)) / vec2(6.0, 4.0);'); };
  const iA = new THREE.InstancedMesh(gA, mats.prata, n), iC = new THREE.InstancedMesh(gC, mC, n); iA.castShadow = true; iA.frustumCulled = iC.frustumCulled = false; cena.add(iA, iC);
  const est = pos.map(() => ({ v: 0, a: 0 })), m = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler();
  return { alvo(i) { est.forEach((e, k) => e.a = k === i ? 1 : 0); }, atualiza(dt, t, ent) { pos.forEach(([a, b, c0], i) => { const e = est[i]; e.v += (e.a - e.v) * Math.min(1, dt * 8); const d = Math.min(1, Math.max(0, ent * 2.4 - i * 0.06)), s = d <= 0 ? 0.0001 : 0.85 + 0.12 * e.v; const o = 1 - Math.pow(1 - d, 3); E.set(0, Math.PI / 2 + Math.sin(t * 0.7 + i) * 0.025 + e.v * 0.25, 0); m.compose(V(a + e.v * 0.6 + (1 - o) * 2.4, b, c0), q.setFromEuler(E), V(s * o + 0.0001, s * o + 0.0001, s)); iA.setMatrixAt(i, m); iC.setMatrixAt(i, m); }); iA.instanceMatrix.needsUpdate = iC.instanceMatrix.needsUpdate = true; } };
}
