import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { BAIA, NB, FIM, XC, XP, IMP, NASC, ALT, JAN, P, ogiva, DEGRAU0, PLAT, ESP, SOL } from './medidas.js';
import { banhar, U, GLSL_LUZ } from './luz.js';
import { gravacao, semente } from './texturas.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y);
export const so = (g) => { let n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); n.clearGroups(); n.morphAttributes = {}; return n; };
export const junta = (l) => mergeGeometries(l.map(so));
export const caixa = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const torno = (p, n = 32) => toCreasedNormals(new THREE.LatheGeometry(p.map(([x, y]) => V2(x, y)), n), 0.7);
// varre um perfil [dentro, lado] por um caminho contido num plano de normal B
export function varre(pts, B, perfil, fecha = false) {
  const m = perfil.length, pos = [], ix = [], N = V(), Tn = V();
  pts.forEach((p, i) => {
    const a = pts[fecha ? (i - 1 + pts.length) % pts.length : Math.max(0, i - 1)], b = pts[fecha ? (i + 1) % pts.length : Math.min(pts.length - 1, i + 1)];
    Tn.subVectors(b, a).normalize(); N.crossVectors(B, Tn).normalize();
    for (const [d, l] of perfil) pos.push(p.x + N.x * d + B.x * l, p.y + N.y * d + B.y * l, p.z + N.z * d + B.z * l);
  });
  const L = pts.length; for (let i = 0; i < (fecha ? L : L - 1); i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % L) * m + j; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
  return toCreasedNormals(g, 0.75);
}
const nervura = (l, d) => [[0.12, -l], [-d * 0.35, -l], [-d * 0.42, -l * 0.7], [-d * 0.62, -l * 0.62], [-d * 0.8, -l * 0.42], [-d * 0.95, -l * 0.2], [-d, 0], [-d * 0.95, l * 0.2], [-d * 0.8, l * 0.42], [-d * 0.62, l * 0.62], [-d * 0.42, l * 0.7], [-d * 0.35, l], [0.12, l]];
const mold = (e, d) => [[0, -d], [0, -e], [-0.1, -e], [-0.16, -e * 0.7], [-0.1, -e * 0.4], [-0.2, -e * 0.2], [-0.24, 0], [-0.2, e * 0.2], [-0.1, e * 0.4], [-0.16, e * 0.7], [-0.1, e], [0, e], [0, d]];
export const formaOgiva = (w, yb, yn, h, Tipo = THREE.Shape, cx = 0, n = 22) => { const s = new Tipo(); s.moveTo(cx - w, yb); for (const [x, y] of ogiva(w, h, n)) s.lineTo(cx + x, yn + y); s.lineTo(cx + w, yb); s.closePath(); return s; };
const ret = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
export const extr = (s, depth, bisel = 0, seg = 1) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: seg, curveSegments: 20 });

// ---------- coluna ----------
function fuste(y0, y1, r0, r1, cel) {
  const nr = cel ? 72 : 120, fl = 20, ys = [0, 0.012, 0.03, 0.05, 0.25, 0.5, 0.75, 0.95, 0.97, 0.988, 1], pos = [], ix = [];
  ys.forEach((t) => { const r = r0 + (r1 - r0) * t + 0.035 * Math.sin(t * Math.PI), f = THREE.MathUtils.smoothstep(Math.min(t, 1 - t), 0.008, 0.05);
    for (let i = 0; i <= nr; i++) { const a = i / nr * Math.PI * 2, c = Math.abs(Math.sin(a * fl / 2)), q = r - 0.085 * f * Math.pow(c, 0.7); pos.push(Math.cos(a) * q, y0 + (y1 - y0) * t, Math.sin(a) * q); } });
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nr; i++) { const a = j * (nr + 1) + i, b = a + nr + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); return toCreasedNormals(g, 0.9);
}
function acanto(h, larg, proj, cel) { // folha de acanto que abraça o sino e enrola na ponta
  const nu = cel ? 6 : 8, nv = cel ? 8 : 12, c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(proj * 0.12, h * 0.35, 0), V(proj * 0.25, h * 0.7, 0), V(proj * 0.62, h * 0.97, 0), V(proj * 0.98, h * 0.95, 0), V(proj, h * 0.78, 0)]);
  const pos = [], ix = [];
  for (let j = 0; j <= nv; j++) { const t = j / nv, p = c.getPoint(t), w = larg * (0.62 + 0.5 * Math.sin(t * Math.PI * 0.85)) * (t > 0.7 ? Math.sqrt(Math.max(0.02, 1 - ((t - 0.7) / 0.32) ** 2)) : 1) * (1 + 0.2 * Math.abs(Math.sin(t * Math.PI * 4.5)));
    for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, d = 0.09 * (1 - u * u) + 0.03 * Math.cos(u * 9.4) - 0.05 * Math.abs(u) * Math.abs(Math.sin(t * Math.PI * 4.5)); pos.push(p.x + d, p.y - Math.abs(u) * 0.05, u * w); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function coluna(cel) {
  const base = torno([[1.62, 0.42], [1.62, 0.5], [1.66, 0.56], [1.7, 0.66], [1.68, 0.78], [1.6, 0.86], [1.48, 0.88], [1.4, 0.94], [1.36, 1.04], [1.38, 1.12], [1.44, 1.14], [1.48, 1.2], [1.46, 1.3], [1.36, 1.36], [1.22, 1.38], [1.2, 1.46], [1.16, 1.5]], cel ? 28 : 48);
  const sino = torno([[0.98, 13], [0.99, 13.4], [1.02, 14], [1.12, 14.6], [1.34, 15.1], [1.42, 15.2]], 32);
  const fol = [];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; fol.push(acanto(1.05, 0.36, 0.42, cel).translate(1.0, 13.12, 0).rotateY(a)); fol.push(acanto(1.75, 0.34, 0.52, cel).translate(1.0, 13.12, 0).rotateY(a + Math.PI / 8)); }
  const ab = new THREE.Shape(), q = 1.62, k = 1.24; ab.moveTo(-q, -q + 0.14); ab.lineTo(-q + 0.14, -q); ab.quadraticCurveTo(0, -k + 0.02, q - 0.14, -q); ab.lineTo(q, -q + 0.14); ab.quadraticCurveTo(k - 0.02, 0, q, q - 0.14); ab.lineTo(q - 0.14, q); ab.quadraticCurveTo(0, k - 0.02, -q + 0.14, q); ab.lineTo(-q, q - 0.14); ab.quadraticCurveTo(-k + 0.02, 0, -q, -q + 0.14);
  const abaco = extr(ab, 0.24, 0.06, 2).rotateX(-Math.PI / 2).translate(0, 15.26, 0);
  const vol = []; for (let i = 0; i < 4; i++) { const pts = []; for (let j = 0; j <= 34; j++) { const t = j / 34, a = -Math.PI * 0.5 + t * Math.PI * 3.6, r = 0.4 * Math.pow(1 - t, 0.8) + 0.05; pts.push(V(1.62 + Math.cos(a) * r * 0.9 - 0.1, 14.86 - Math.sin(a) * r * 0.95, 0)); } pts.unshift(V(1.05, 14.1, 0)); vol.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), cel ? 24 : 40, 0.085, 5).rotateY(Math.PI / 4 + i * Math.PI / 2)); }
  const mar = junta([caixa(3.5, 0.42, 3.5, 0, 0.21, 0), base, fuste(1.5, 12.8, 1.13, 0.98, cel), sino, ...fol, ...vol, abaco, caixa(2.5, 0.56, 2.5, 0, 15.82, 0), caixa(2.75, 0.16, 2.75, 0, 16.14, 0)]);
  const anel = junta([torno([[0.98, 12.76], [1.08, 12.8], [1.13, 12.9], [1.08, 13], [0.98, 13.04]], 36), ...[0, 1, 2, 3].map((i) => new THREE.SphereGeometry(0.13, 12, 8).translate(1.52, 14.86, 0).rotateY(Math.PI / 4 + i * Math.PI / 2)), ...[0, 1, 2, 3].map((i) => new THREE.SphereGeometry(0.16, 12, 8).scale(0.5, 1, 1).translate(1.36, 15.4, 0).rotateY(i * Math.PI / 2))]);
  return { mar, anel };
}
// ---------- abóbada ----------
function teia() { // quatro panos da abóbada de arestas, em meia-largura 9 × meia-baia 6
  const ns = 12, nt = 20, gs = [];
  for (let w = 0; w < 4; w++) { const pos = [], ix = [];
    for (let j = 0; j <= ns; j++) { const s = Math.sin(j / ns * Math.PI / 2); for (let i = 0; i <= nt; i++) { const t = -Math.cos(i / nt * Math.PI), a = s, b = s * t, y = NASC + ALT * P(b); const [u, v] = w === 0 ? [a, b] : w === 1 ? [-a, -b] : w === 2 ? [-b, a] : [b, -a]; pos.push(u * XC, y, v * 6); } }
    for (let j = 0; j < ns; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); gs.push(g); }
  return junta(gs);
}
const arcoP = (fx, n = 40) => { const p = []; for (let i = 0; i <= n; i++) { const t = -Math.cos(i / n * Math.PI); p.push(fx(t)); } return p; };
function costelas() {
  const d = V(XC, 0, 6).normalize(), B1 = V().crossVectors(V(0, 1, 0), d), d2 = V(XC, 0, -6).normalize(), B2 = V().crossVectors(V(0, 1, 0), d2), pf = nervura(0.24, 0.46);
  const chave = torno([[0, NASC + ALT - 0.85], [0.2, NASC + ALT - 0.84], [0.32, NASC + ALT - 0.74], [0.5, NASC + ALT - 0.66], [0.66, NASC + ALT - 0.5], [0.7, NASC + ALT - 0.2], [0.7, NASC + ALT]], 20);
  return junta([varre(arcoP((t) => V(XC * t, NASC + ALT * P(t), 6 * t)), B1, pf), varre(arcoP((t) => V(XC * t, NASC + ALT * P(t), -6 * t)), B2, pf), varre(arcoP((t) => V(XC * t, NASC + ALT * P(t), 6)), V(0, 0, -1), nervura(0.42, 0.62)), chave]);
}
function paredeNave() { // arcada + clerestório, um lado (x = +9), centrada em z = 0
  const s = ret(-6, IMP, 6, 30.4); const f = new THREE.Shape(); f.moveTo(-6, IMP); f.lineTo(-4.8, IMP); for (const [x, y] of ogiva(4.8, 6, 24)) f.lineTo(x, IMP + y); f.lineTo(6, IMP); f.lineTo(6, 30.4); f.lineTo(-6, 30.4); f.closePath();
  f.holes.push(formaOgiva(1.9, 24, 26, 2.3, THREE.Path));
  const par = extr(f, 1.2).translate(0, 0, -0.6).rotateY(Math.PI / 2).translate(XC, 0, 0);
  const lado = (x, dir, w, yn, h, e, yb = null) => { const p = ogiva(w, h, 34).map(([z, y]) => V(x, yn + y, z)); if (yb !== null) { p.unshift(V(x, yb, -w)); p.push(V(x, yb, w)); } return varre(p, V(dir, 0, 0), mold(e, e + 0.02)); };
  const l = [par];
  // molduras da arcada em dois degraus, frisos e formalete
  const arq = (w, h, dx) => varre(ogiva(w, h, 34).map(([z, y]) => V(XC - dx, IMP + y, z)), V(-1, 0, 0), mold(0.2, 0.22));
  l.push(arq(4.72, 5.9, 0.62), arq(5.05, 6.28, 0.66), lado(XC - 0.62, -1, 1.98, 26, 2.4, 0.14, 24));
  l.push(varre(arcoP((t) => V(XC - 0.6, NASC + ALT * P(t), 6 * t)), V(-1, 0, 0), nervura(0.2, 0.34)));
  for (const [y, h, d] of [[23.15, 0.2, 0.34], [23.35, 0.16, 0.5], [16.32, 0.18, 0.2]]) if (y > 20) l.push(caixa(d, h, 12, XC - 0.6 - d / 2, y, 0));
  // colunelos que sobem até a nascença
  for (const z of [-6, 6]) for (const [dx, dz, r] of [[-0.85, 0, 0.3], [-0.62, z > 0 ? -0.45 : 0.45, 0.18]]) l.push(new THREE.CylinderGeometry(r, r, 3.4, 14).translate(XC + dx, IMP + 1.7, z + dz), torno([[r, 19.4], [r * 1.25, 19.45], [r * 1.05, 19.55], [r * 1.5, 19.95], [r * 1.7, 20.02], [r * 1.7, 20.16], [0, 20.16]], 14).translate(XC + dx, 0, z + dz));
  // quadrifólios no tímpano
  for (const z of [-4.9, 4.9]) { const q = new THREE.TorusGeometry(0.42, 0.07, 8, 28).rotateY(Math.PI / 2).translate(XC - 0.64, 21.6, z); l.push(q); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; l.push(new THREE.TorusGeometry(0.17, 0.045, 6, 16).rotateY(Math.PI / 2).translate(XC - 0.64, 21.6 + Math.sin(a) * 0.19, z + Math.cos(a) * 0.19)); } }
  return junta(l);
}
function paredeLateral() { // x = +XP, janela alta
  const s = ret(-6, 0, 6, 23); s.holes.push(formaOgiva(JAN.w / 2, JAN.y0, JAN.y0 + JAN.nasc, JAN.h - JAN.nasc, THREE.Path));
  const l = [extr(s, 0.9).rotateY(Math.PI / 2).translate(XP, 0, 0)];
  for (const [w, x, e] of [[JAN.w / 2 + 0.1, XP, 0.16], [JAN.w / 2 + 0.42, XP - 0.02, 0.14]]) { const p = ogiva(w, JAN.h - JAN.nasc + (w - JAN.w / 2) * 1.4, 34).map(([z, y]) => V(x, JAN.y0 + JAN.nasc + y, z)); p.unshift(V(x, JAN.y0, -w)); p.push(V(x, JAN.y0, w)); l.push(varre(p, V(-1, 0, 0), mold(e, e + 0.02))); }
  l.push(caixa(0.5, 0.24, 6.6, XP - 0.2, JAN.y0 - 0.12, 0), caixa(0.34, 0.5, 12, XP - 0.17, 0.25, 0), caixa(0.24, 0.16, 12, XP - 0.12, 3.1, 0));
  for (let i = -4; i <= 4; i++) if (Math.abs(i) < 5) { const f = formaOgiva(0.5, 0.75, 2.1, 0.62), fr = formaOgiva(0.4, 0.85, 2.1, 0.5, THREE.Path); f.holes.push(fr); l.push(extr(f, 0.08, 0.02).rotateY(-Math.PI / 2).translate(XP, 0, i * 1.28)); }
  for (const z of [-6, 6]) l.push(new THREE.CylinderGeometry(0.42, 0.42, 14, 16).translate(XP - 0.15, 7.6, z), torno([[0.42, 14.4], [0.5, 14.5], [0.44, 14.6], [0.7, 15.1], [0.8, 15.2], [0.8, 15.45], [0, 15.45]], 16).translate(XP - 0.15, 0, z), torno([[0.75, 0], [0.75, 0.4], [0.6, 0.5], [0.62, 0.62], [0.42, 0.75]], 16).translate(XP - 0.15, 0, z));
  return junta(l);
}
function rendilha(w, yb, yn, h) { // pedra da janela: dois lancetes e rosácea
  const s = formaOgiva(w, yb, yn, h), q = w / 2.7, H = (y) => yb + (y / 14) * (yn + h - yb);
  for (const d of [-1, 1]) s.holes.push(formaOgiva(1.1 * q, H(0.25), H(7.3), H(9.3) - H(7.3), THREE.Path, d * 1.28 * q, 16));
  const c = new THREE.Path(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = (1.08 + 0.17 * Math.abs(Math.cos(a * 3))) * q; i ? c.lineTo(Math.cos(a) * r, H(11.15) + Math.sin(a) * r) : c.moveTo(r, H(11.15)); } s.holes.push(c);
  return extr(s, 0.2, 0.05).translate(0, 0, -0.1);
}
const vidro = (w, yb, yn, h) => { const g = new THREE.ShapeGeometry(formaOgiva(w, yb, yn, h), 20), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / (2 * w) + 0.5, (p.getY(i) - yb) / (yn + h - yb)); return g; };

export class Baias { // instâncias por baia; some o que ficou para trás
  constructor(cena) { this.cena = cena; this.l = []; this.ult = null; }
  poe(geo, mat, mats, { sombra = false, recebe = true, camada = 0, grupo = this.cena } = {}) {
    const m = new THREE.InstancedMesh(geo, mat, mats.length); m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = recebe; if (camada) m.layers.set(camada);
    const o = mats.map((x) => ({ x, z: x.elements[14] })).sort((a, b) => b.z - a.z); this.l.push([m, o]); grupo.add(m); return m;
  }
  atualiza(z, tras = 16) { const k = Math.round(z / 4) + tras * 1000; if (k === this.ult) return; this.ult = k; for (const [m, o] of this.l) { let n = 0; for (const { x, z: q } of o) if (q < z + tras) m.setMatrixAt(n++, x); m.count = n; m.instanceMatrix.needsUpdate = true; } }
}
export const M = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(sx, sy, sz));

export async function construir(cena, { cel, tex, passo }) {
  const B = new Baias(cena), mats = {};
  const aoCol = 'diffuseColor.rgb *= mix(0.68, 1.0, smoothstep(0.0, 2.6, vMundo.y));';
  mats.marmore = banhar(new THREE.MeshStandardMaterial({ color: 0xf3f5f2, roughness: 0.42, side: THREE.DoubleSide }), { marm: 0.13, extra: aoCol });
  mats.parede = banhar(new THREE.MeshStandardMaterial({ color: 0xf4f6f4, roughness: 0.55 }), { marm: 0.1, extra: aoCol });
  mats.teto = banhar(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide }), { marm: 0.12, extra: /* glsl */`
    vec2 eg = vMundo.xz / 1.5; vec2 ci = floor(eg); eg = fract(eg) - 0.5; float ea = atan(eg.y, eg.x), er = length(eg);
    float est = smoothstep(0.012, -0.012, er - 0.15 * (0.55 + 0.45 * cos(ea * 8.0)) );
    vec3 vd = vec3(0.045, 0.235, 0.15);
    diffuseColor.rgb = mix(diffuseColor.rgb * vd * 1.15, mod(ci.x + ci.y, 2.0) < 0.5 ? vec3(0.8,0.58,0.2) : vec3(0.82,0.88,0.86), est);` });
  mats.tetoB = banhar(new THREE.MeshStandardMaterial({ color: 0xeef3f0, roughness: 0.7, side: THREE.DoubleSide }), { marm: 0.12 });
  mats.ouro = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.27 });
  mats.prata = new THREE.MeshStandardMaterial({ color: 0xd4dcdc, metalness: 1, roughness: 0.3 });
  mats.prataEsc = banhar(new THREE.MeshStandardMaterial({ color: 0xaebbb9, metalness: 0.9, roughness: 0.38 }));
  mats.vidro = new THREE.MeshBasicMaterial({ map: tex.vitral, color: new THREE.Color(1.35, 1.45, 1.4), side: THREE.DoubleSide });
  mats.vidroE = new THREE.MeshBasicMaterial({ map: tex.vitral, color: new THREE.Color(0.8, 0.88, 0.84), side: THREE.DoubleSide });
  // colunas
  const C = coluna(cel), mc = []; for (let j = 0; j <= NB; j++) for (const s of [-1, 1]) mc.push(M(s * XC, 0, -BAIA * j));
  B.poe(C.mar, mats.marmore, mc, { sombra: true }); B.poe(C.anel, mats.ouro, mc);
  await passo();
  // baias
  const cent = [...Array(NB).keys()].map((j) => -BAIA * j - 6), dir = cent.map((z) => M(0, 0, z)), dois = cent.flatMap((z) => [M(0, 0, z), M(0, 0, z, Math.PI)]);
  const cost = costelas(), web = teia(), nave = cent.map((z) => M(0, 0, z)), esc = 0.62, lat = cent.flatMap((z) => [-1, 1].map((s) => M(s * 12.75, 15.4 - NASC * esc, z, 0, 3.75 / 9, esc, 1)));
  B.poe(cost, mats.marmore, nave); B.poe(cost, mats.marmore, lat); B.poe(web, mats.teto, nave, { recebe: false }); B.poe(web, mats.tetoB, lat, { recebe: false });
  await passo();
  B.poe(paredeNave(), mats.parede, dois); await passo(); B.poe(paredeLateral(), mats.parede, dois);
  B.poe(new THREE.SphereGeometry(0.2, 14, 10).translate(0, NASC + ALT - 0.86, 0), mats.ouro, nave);
  await passo();
  // janelas
  const jr = rendilha(JAN.w / 2, 0, JAN.nasc, JAN.h - JAN.nasc), jv = vidro(JAN.w / 2, 0, JAN.nasc, JAN.h - JAN.nasc), giro = (s) => -s * Math.PI / 2;
  B.poe(jr, mats.marmore, cent.flatMap((z) => [-1, 1].map((s) => M(s * (XP + 0.25), JAN.y0, z, giro(s)))));
  B.poe(jv, mats.vidro, cent.map((z) => M(XP + 0.4, JAN.y0, z, giro(1)))); B.poe(jv, mats.vidroE, cent.map((z) => M(-XP - 0.4, JAN.y0, z, giro(-1))));
  B.poe(jv, mats.vidro, cent.map((z) => M(XC + 0.2, 24, z, giro(1), 1.9 / 2.7, 4.3 / 14, 1))); B.poe(jv, mats.vidroE, cent.map((z) => M(-XC - 0.2, 24, z, giro(-1), 1.9 / 2.7, 4.3 / 14, 1)));
  await passo();
  // ---------- piso ----------
  mats.piso = banhar(new THREE.MeshStandardMaterial({ color: 0xf0f3f0, roughness: 0.22 }), {
    marm: 0.09, luz: 1.25, decl: 'uniform sampler2D tReflexo; uniform mat4 uMatReflexo; uniform float uTemReflexo;',
    extra: /* glsl */`
      vec2 pp = vMundo.xz / 3.0; vec2 pf = abs(fract(pp) - 0.5); float aa = fwidth(pp.x) + fwidth(pp.y);
      float los = smoothstep(aa, -aa, pf.x + pf.y - 0.19), bor = smoothstep(aa, -aa, abs(pf.x + pf.y - 0.235) - 0.012), jun = smoothstep(aa, -aa, abs(max(pf.x, pf.y) - 0.5) - 0.006);
      float some = smoothstep(0.55, 0.12, aa);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05,0.26,0.17) * (0.7 + 0.5 * diffuseColor.g), los * mix(0.25, 1.0, some));
      diffuseColor.rgb *= 1.0 - 0.38 * bor * some - 0.35 * jun * some;
      float fx = abs(abs(vMundo.x) - 6.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05,0.26,0.17), smoothstep(aa*3.0, -aa*3.0, fx - 0.28));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62,0.68,0.67), smoothstep(aa*3.0, -aa*3.0, abs(fx - 0.38) - 0.05));
      vec2 cd = vec2(abs(vMundo.x) - 9.0, abs(mod(vMundo.z + 6.0, 12.0) - 6.0)); diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(1.3, 3.6, length(max(abs(cd) - 0.4, 0.0)) + 0.9));
      diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(0.0, 2.2, 16.5 - abs(vMundo.x)));`,
    fim: /* glsl */`if (uTemReflexo > 0.5) { vec4 rp = uMatReflexo * vec4(vMundo, 1.0); vec2 ru = rp.xy / rp.w; ru += (marmore(vMundo, vec3(0,1,0), 0.4).rg - 0.9) * 0.012;
        vec3 vd = normalize(cameraPosition - vMundo); float fr = 0.09 + 0.62 * pow(1.0 - clamp(vd.y, 0.0, 1.0), 3.2);
        vec3 rc = textureLod(tReflexo, ru, 1.2).rgb * 0.7 + textureLod(tReflexo, ru, 3.0).rgb * 0.3; outgoingLight = mix(outgoingLight, rc, fr); }`
  });
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 240).rotateX(-Math.PI / 2).translate(0, 0, -90), mats.piso); piso.receiveShadow = true; cena.add(piso);
  // ---------- tapete, que sobe a escadaria ----------
  const tp = [[34, 0.035], [DEGRAU0 + 0.02, 0.035]]; for (let i = 0; i < 5; i++) { const z = DEGRAU0 - i * PLAT, y = i * ESP; tp.push([z + 0.6, y + 0.04], [z + 0.6, y + ESP / 2 + 0.04], [z + 0.13, y + ESP / 2 + 0.04], [z + 0.13, y + ESP + 0.04]); } tp.push([FIM - 0.6, 5 * ESP + 0.035]);
  tp.splice(1, 1);
  const tpos = [], tuv = [], tix = []; let ac = 0; tp.forEach(([z, y], i) => { if (i) ac += Math.hypot(z - tp[i - 1][0], y - tp[i - 1][1]); tpos.push(-2.1, y, z, 2.1, y, z); tuv.push(0, ac, 1, ac); if (i) { const a = i * 2; tix.push(a - 2, a - 1, a, a - 1, a + 1, a); } });
  const tg0 = new THREE.BufferGeometry(); tg0.setAttribute('position', new THREE.Float32BufferAttribute(tpos, 3)); tg0.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); tg0.setIndex(tix); const tg = tg0.toNonIndexed(); tg.computeVertexNormals();
  mats.tapete = banhar(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, defines: { USE_UV: '' } }), { luz: 1.1, extra: /* glsl */`
    float tx = abs(vUv.x - 0.5) * 4.2, ty = vUv.y, ta = fwidth(vUv.x) * 4.2 + 0.004; vec3 tc = vec3(0.028, 0.17, 0.1);
    vec2 dm = vec2(tx, abs(fract(ty / 1.8) - 0.5) * 1.8); float dl = dm.x * 0.9 + dm.y; tc = mix(tc, vec3(0.045, 0.24, 0.145), smoothstep(ta, -ta, abs(dl - 0.62) - 0.05) + smoothstep(ta, -ta, dl - 0.34));
    float ou = smoothstep(ta, -ta, abs(tx - 1.86) - 0.09) + smoothstep(ta, -ta, abs(tx - 1.62) - 0.022); float gr = smoothstep(ta, -ta, abs(tx - 1.44 + 0.07 * abs(fract(ty / 0.36) * 2.0 - 1.0)) - 0.02);
    tc = mix(tc, vec3(0.62, 0.42, 0.11), clamp(ou, 0.0, 1.0)); tc = mix(tc, vec3(0.6, 0.68, 0.65), gr * 0.8);
    tc *= 0.86 + 0.14 * sin(ty * 160.0) * sin(vUv.x * 900.0) * smoothstep(0.05, 0.004, fwidth(ty)); diffuseColor.rgb = tc;` });
  const tap = new THREE.Mesh(tg, mats.tapete); tap.receiveShadow = true; cena.add(tap);
  await passo();
  // ---------- escadaria ----------
  const eg = []; for (let i = 0; i < 5; i++) { const z = DEGRAU0 - i * PLAT, w = 7.5 - i * 0.35, prof = 26 - i * PLAT; eg.push(extr(ret(-w, i * ESP, w, (i + 1) * ESP - 0.09), prof - 0.06).translate(0, 0, z - prof), caixa(2 * w + 0.18, 0.09, prof + 0.09, 0, (i + 1) * ESP - 0.045, z - prof / 2 + 0.03)); eg.push(caixa(4.7, ESP / 2, 0.6, 0, i * ESP + ESP / 4, z + 0.25)); }
  mats.pedra = banhar(new THREE.MeshStandardMaterial({ color: 0xf1f4f1, roughness: 0.3 }), { marm: 0.17 });
  const esc5 = new THREE.Mesh(junta(eg), mats.pedra); esc5.receiveShadow = esc5.castShadow = true; cena.add(esc5);
  const friso = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.035, 0.05), mats.ouro, 5); for (let i = 0; i < 5; i++) friso.setMatrixAt(i, M(0, (i + 1) * ESP - 0.12, DEGRAU0 - i * PLAT + 0.03, 0, 15 - i * 0.7, 1, 1)); friso.computeBoundingSphere(); cena.add(friso);
  const nomes = [['PROMOFARMA', 'BRADESCO'], ['STUDIOMC', 'SENAC'], ['ENIAC, ESTÁGIO', 'E.E. FREDERICO BROTERO'], ['JF, ESTÁGIO', 'ENIAC'], ['JF CONSULTORIA', '']];
  nomes.forEach((par, i) => par.forEach((t, l) => { if (!t) return; const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.32), new THREE.MeshStandardMaterial({ map: gravacao(t, 1024, 82, 58, { cor: '#0b5a3c' }), transparent: true, roughness: 0.5 })); p.position.set((l ? 1 : -1) * 4.7, i * ESP + 0.2, DEGRAU0 - i * PLAT + 0.012); cena.add(p); }));
  await passo();
  // ---------- abside: cinco faces com janela ----------
  const R = XC, face = 2 * R * Math.tan(Math.PI / 10), ab = []; const fs = ret(-face / 2 - 0.1, 0, face / 2 + 0.1, 31); fs.holes.push(formaOgiva(1.75, 5, 14, 4, THREE.Path)); const fg = [extr(fs, 0.8).translate(0, 0, -0.8)];
  { const p = ogiva(1.85, 4.15, 30).map(([x, y]) => V(x, 14 + y, 0.02)); p.unshift(V(-1.85, 5, 0.02)); p.push(V(1.85, 5, 0.02)); fg.push(varre(p, V(0, 0, 1), mold(0.16, 0.18)), caixa(face, 0.3, 0.3, 0, 4.8, 0.1), caixa(face, 0.3, 0.4, 0, 19.6, 0.1)); }
  const fj = junta(fg), jr2 = rendilha(1.75, 0, 9, 4), jv2 = vidro(1.75, 0, 9, 4), ma = [], mj = [];
  for (let i = 0; i < 5; i++) { const a = Math.PI / 10 + i * Math.PI / 5; ma.push(new THREE.Matrix4().makeTranslation(0, 0, FIM).multiply(new THREE.Matrix4().makeRotationY(a - Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -R))); }
  const poeA = (g, m, dz = 0, dy = 0) => { const q = new THREE.InstancedMesh(g, m, 5); ma.forEach((x, i) => q.setMatrixAt(i, x.clone().multiply(new THREE.Matrix4().makeTranslation(0, dy, dz)))); q.frustumCulled = false; q.receiveShadow = true; cena.add(q); };
  poeA(fj, mats.parede); poeA(jr2, mats.marmore, -0.3, 5); poeA(jv2, mats.vidro, -0.45, 5);
  const cg = [], wb = []; for (let i = 0; i <= 5; i++) { const a = i * Math.PI / 5, c = Math.cos(a), s = -Math.sin(a), rr = R / Math.cos(Math.PI / 10) * 0.985, pts = []; for (let k = 0; k <= 26; k++) { const t = 1 - k / 26 * 1; pts.push(V(c * rr * t, NASC + ALT * P(t), FIM + s * rr * t)); } cg.push(varre(pts, V(s, 0, -c), nervura(0.22, 0.42)), new THREE.CylinderGeometry(0.26, 0.26, NASC, 14).translate(c * (rr - 0.15), NASC / 2, FIM + s * (rr - 0.15)), torno([[0.26, 19.2], [0.34, 19.3], [0.28, 19.4], [0.5, 19.95], [0.56, 20.1], [0, 20.1]], 14).translate(c * (rr - 0.15), 0, FIM + s * (rr - 0.15))); }
  { const pos = [], ix = [], na = 40, nr = 16; for (let j = 0; j <= nr; j++) { const t = Math.sin(j / nr * Math.PI / 2); for (let i = 0; i <= na; i++) { const a = i / na * Math.PI; pos.push(Math.cos(a) * 9.5 * t, NASC + 0.35 + ALT * P(t), FIM - Math.sin(a) * 9.5 * t); } } for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); cena.add(new THREE.Mesh(g, mats.teto)); }
  const cga = new THREE.Mesh(junta(cg), mats.marmore); cena.add(cga);
  // fecha as laterais no fim da nave
  for (const s of [-1, 1]) { const m = new THREE.Mesh(so(caixa(8, 31, 1, s * 13, 15.5, FIM)), mats.parede); cena.add(m); }
  await passo();
  // ---------- portal ----------
  const ps = ret(-46, 0, 46, 40); ps.holes.push(formaOgiva(5.5, 0, 11.6, 5.8, THREE.Path)); const pg = [extr(ps, 2)];
  for (let i = 0; i < 4; i++) { const w = 5.6 + i * 0.52, h = 5.9 + i * 0.62, z = 2 + i * 0.4, p = ogiva(w, h, 40).map(([x, y]) => V(x, 11.6 + y, z)); p.unshift(V(-w, 0, z)); p.push(V(w, 0, z)); pg.push(varre(p, V(0, 0, 1), mold(0.26, 0.42))); }
  pg.push(caixa(18, 0.4, 1.2, 0, 21, 2.4), caixa(19, 0.5, 1.7, 0, 24.3, 2.6), caixa(17.4, 3, 0.7, 0, 22.6, 2.2));
  // fachada: pilastras, nichos cegos e frisos
  for (const s of [-1, 1]) for (const x of [13.4, 20.6, 27.8, 35]) { pg.push(caixa(1.3, 33, 0.7, s * x, 16.5, 2.2), caixa(1.8, 1.5, 1.1, s * x, 0.75, 2.4), caixa(1.7, 0.7, 1, s * x, 20.4, 2.4)); if (x < 34) for (const [y0, yn, h] of [[2.6, 13, 3.6], [25.6, 30, 2.6]]) { const cx = s * (x + 3.6), p = ogiva(2.2, h, 24).map(([a, b]) => V(cx + a, yn + b, 2)); p.unshift(V(cx - 2.2, y0, 2)); p.push(V(cx + 2.2, y0, 2)); pg.push(varre(p, V(0, 0, 1), mold(0.2, 0.24)), caixa(5, 0.3, 0.6, cx, y0 - 0.15, 2.2)); } }
  for (const s of [-1, 1]) pg.push(caixa(36, 0.4, 0.9, s * 27.4, 21, 2.3), caixa(36, 0.5, 1.4, s * 27.4, 24.3, 2.4));
  const por = new THREE.Mesh(junta(pg), mats.parede); por.receiveShadow = true; cena.add(por);
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 1.9), new THREE.MeshStandardMaterial({ map: gravacao('LUCAS OLIVEIRA GOMES', 2048, 236, 168, { cor: '#0b5a3c' }), transparent: true, roughness: 0.6 })); fr.position.set(0, 22.62, 2.57); cena.add(fr);
  const co2 = new THREE.InstancedMesh(C.mar, mats.marmore, 2), co3 = new THREE.InstancedMesh(C.anel, mats.ouro, 2); [-1, 1].forEach((s, i) => { const m = M(s * 9.6, 0, 5.2, 0, 1, 1.28, 1); co2.setMatrixAt(i, m); co3.setMatrixAt(i, m); }); co2.castShadow = true; cena.add(co2, co3);
  const portal = [por, fr, co2, co3];
  return { B, mats, piso, tap, portal, colunaGeo: C };
}
// ---------- feixes de luz ----------
export function feixes(cena, cel) {
  const n = cel ? 1 : 3, g = new THREE.BufferGeometry(), x1 = XP - 0.3, y0 = JAN.y0, y1 = JAN.y0 + JAN.h * 0.94, m = SOL[1] / SOL[0], mz = SOL[2] / SOL[0];
  const c0 = x1 - y0 / m, c1 = x1 - y1 / m; // onde tocam o chão
  g.setAttribute('position', new THREE.Float32BufferAttribute([x1, y0, 0, x1, y1, 0, c0, 0.05, -(x1 - c0) * mz, c1, 0.05, -(x1 - c1) * mz], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 1, 3, 2]);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTempo: U.uTempo, uF: { value: cel ? 0.1 : 0.05 } },
    vertexShader: 'varying vec2 vUv; varying vec3 w; void main(){ vUv = uv; vec4 p = modelMatrix * instanceMatrix * vec4(position,1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 w; uniform float uTempo, uF;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ float d = distance(cameraPosition, w); float b = smoothstep(0.0,0.16,vUv.x) * smoothstep(1.0,0.8,vUv.x) * smoothstep(1.05,0.55,vUv.y);
        float f = n(vec2(vUv.x*7.0 + w.z, vUv.y*3.0 - uTempo*0.05)) * 0.5 + n(vec2(vUv.x*19.0 - w.z, vUv.y*2.0 + uTempo*0.03)) * 0.5;
        float a = uF * b * (0.35 + 0.95*f) * smoothstep(3.0, 11.0, d) * smoothstep(85.0, 25.0, d);
        gl_FragColor = vec4(mix(vec3(0.8,0.97,0.88), vec3(1.0), f), a);
 #include <colorspace_fragment>
      }` });
  const im = new THREE.InstancedMesh(g, mat, NB * n); let k = 0; for (let j = 0; j < NB; j++) for (let i = 0; i < n; i++) im.setMatrixAt(k++, M(0, 0, -BAIA * j - 6 + (n > 1 ? (i - 1) * 1.7 : 0)));
  im.frustumCulled = false; im.layers.set(1); im.renderOrder = 5; cena.add(im); return im;
}
export function poeira(cena, cel) {
  const n = cel ? 220 : 700, R = semente(3), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = R(); p[i * 3 + 1] = R(); p[i * 3 + 2] = R(); s[i] = R(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx: { value: 1 } },
    vertexShader: `attribute float s; uniform float uTempo, uPx; varying float a; varying vec3 cor; ${GLSL_LUZ}
      void main(){ vec3 c = vec3(20.0, 13.0, 34.0); vec3 o = position * c + vec3(sin(uTempo*0.13 + s*40.0)*0.8, uTempo*0.09*(s-0.35), uTempo*0.12);
        vec3 b = cameraPosition - vec3(10.0, 3.0, 32.0); vec3 w = b + mod(o - b, c); w.y = max(w.y, 0.1);
        vec3 l = luzVitral(w, SOL); float k = min(1.0, dot(l, vec3(0.4))); cor = mix(vec3(0.85,0.68,0.34), vec3(1.0), step(0.3, s)); vec4 v = viewMatrix * vec4(w,1.0); a = (0.12 + 0.85*k) * smoothstep(1.0, 3.5, -v.z) * smoothstep(33.0, 20.0, -v.z);
        gl_Position = projectionMatrix * v; gl_PointSize = uPx * (0.02 + 0.035*s) / -v.z * 1000.0; }`,
    fragmentShader: `varying float a; varying vec3 cor; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(cor, a * smoothstep(0.5, 0.05, d));
 #include <colorspace_fragment>
      }` });
  const q = new THREE.Points(g, m); q.frustumCulled = false; q.layers.set(1); q.renderOrder = 6; cena.add(q); return m;
}
