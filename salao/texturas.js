import * as THREE from 'three';
import { JAN, COR, ogiva } from './medidas.js';
export function semente(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function texCanvas(c, cor = true, aniso = 8) {
  const t = new THREE.CanvasTexture(c); if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
// Mármore gerado na placa de vídeo, repetível
export function marmore(renderer, n = 1024) {
  const rt = new THREE.WebGLRenderTarget(n, n, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false });
  const m = new THREE.ShaderMaterial({
    toneMapped: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
      return mix(mix(h(mod(i,per)), h(mod(i+vec2(1,0),per)), f.x), mix(h(mod(i+vec2(0,1),per)), h(mod(i+vec2(1,1),per)), f.x), f.y); }
    float fbm(vec2 p, float per){ float s = 0., a = .5; for(int i=0;i<6;i++){ s += a*n(p,per); p *= 2.; per *= 2.; a *= .5; } return s; }
    void main(){
      vec2 p = v * 4.;
      vec2 q = vec2(fbm(p, 4.), fbm(p + 9., 4.));
      float nuv = fbm(p + 2.2*q, 4.);
      float a = 1. - abs(2.*fbm(p*1. + 1.7*q + 3., 4.) - 1.);
      float b = 1. - abs(2.*fbm(p*2. + 1.3*q + 5., 8.) - 1.);
      float veio = pow(a, 16.) * .85 + pow(b, 22.) * .4;
      veio *= smoothstep(.3, .62, nuv);
      vec3 c = mix(vec3(.965,.972,.965), vec3(.83,.86,.85), smoothstep(.35,.75,nuv)*.55);
      c = mix(c, vec3(.43,.51,.48), clamp(veio, 0., 1.) * .62);
      gl_FragColor = vec4(c, 1.);
    }`
  });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
  renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null);
  m.dispose(); return rt.texture;
}
export function caminhoOgiva(ctx, cx, w, yb, yn, h) { // y para cima
  ctx.beginPath(); ctx.moveTo(cx - w, yb); for (const [x, y] of ogiva(w, h)) ctx.lineTo(cx + x, yn + y); ctx.lineTo(cx + w, yb); ctx.closePath();
}
export function vitral() {
  const W = 640, H = 1660, [c, g] = tela(W, H), R = semente(7), e = W / JAN.w;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.setTransform(e, 0, 0, -H / JAN.h, 0, H);
  const cx = JAN.w / 2;
  g.save(); caminhoOgiva(g, cx, cx, 0, JAN.nasc, JAN.h - JAN.nasc); g.clip();
  const vd = ['#0c7a4c', '#14935d', '#0a6640', '#35ab78', '#6cc79c', '#b9e6cf', '#eefaf3', '#0d8453', '#8fd8b4'];
  const lw = 0.045; g.lineWidth = lw; g.strokeStyle = '#04150e';
  // losangos
  const dx = 0.45, dy = 0.62;
  for (let j = -1; j < 26; j++) for (let i = -1; i < 14; i++) {
    const x = i * dx + (j % 2 ? dx / 2 : 0), y = j * dy; const claro = R() < 0.42;
    g.fillStyle = claro ? vd[4 + (R() * 3 | 0)] : vd[R() * 9 | 0];
    g.beginPath(); g.moveTo(x, y - dy); g.lineTo(x + dx / 2, y); g.lineTo(x, y + dy); g.lineTo(x - dx / 2, y); g.closePath(); g.fill(); g.stroke();
  }
  // dois lancetes com barra e medalhões
  for (const s of [-1, 1]) {
    const x0 = cx + s * 1.28;
    for (let k = 0; k < 16; k++) for (const l of [-1, 1]) {
      g.fillStyle = k % 4 === 1 ? '#f0c862' : k % 2 ? '#f4fbf7' : '#075033';
      g.beginPath(); g.rect(x0 + l * 0.98 - 0.13, 0.3 + k * 0.5, 0.26, 0.5); g.fill(); g.stroke();
    }
    for (const y of [1.6, 3.9, 6.2]) {
      const an = [[0.82, '#075033'], [0.7, '#f4fbf7'], [0.56, '#0f8a56']];
      for (const [r, cor] of an) { g.fillStyle = cor; g.beginPath(); g.arc(x0, y, r, 0, 7); g.fill(); g.stroke(); }
      for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4; g.fillStyle = q % 2 ? '#d9f2e5' : '#ffffff'; g.beginPath(); g.ellipse(x0 + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, 0.24, 0.1, a, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = '#f0c862'; g.beginPath(); g.arc(x0, y, 0.12, 0, 7); g.fill(); g.stroke();
    }
  }
  // rosácea
  const ry = 11.15; for (const [r, cor] of [[1.35, '#075033'], [1.12, '#e9f8f0'], [0.98, '#0f8a56']]) { g.fillStyle = cor; g.beginPath(); g.arc(cx, ry, r, 0, 7); g.fill(); g.stroke(); }
  for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6; g.fillStyle = q % 2 ? '#8fd8b4' : '#ffffff'; g.beginPath(); g.ellipse(cx + Math.cos(a) * 0.6, ry + Math.sin(a) * 0.6, 0.36, 0.13, a, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#f0c862'; g.beginPath(); g.arc(cx, ry, 0.22, 0, 7); g.fill(); g.stroke();
  g.restore();
  const t = texCanvas(c); t.generateMipmaps = true; return t;
}
// ---------- brasões (desenhados numa caixa de -1 a 1, y para baixo) ----------
const T = Math.PI * 2;
const pol = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const disco = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, T); };
const cheio = (g, f, s, lw = 0.035) => { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke(); } };
function ramo(g, cor, lado, r = 0.86) { // louro
  g.save(); g.scale(lado, 1); g.strokeStyle = cor; g.fillStyle = cor; g.lineWidth = 0.03;
  g.beginPath(); g.arc(0, 0, r, Math.PI * 0.5, -Math.PI * 0.32, true); g.stroke();
  for (let i = 0; i < 11; i++) { const a = Math.PI * 0.46 - i * 0.215; for (const l of [-1, 1]) { g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(a - Math.PI / 2 + l * 0.6); g.beginPath(); g.ellipse(0.1, 0, 0.115, 0.036, 0, 0, T); g.fill(); g.restore(); } }
  g.restore();
}
export function coroa(g, c1, c2) {
  pol(g, [[-0.5, 0.25], [-0.62, -0.25], [-0.32, 0.02], [-0.18, -0.36], [0, -0.02], [0.18, -0.36], [0.32, 0.02], [0.62, -0.25], [0.5, 0.25]]); cheio(g, c1, c2, 0.02);
  for (const [x, y] of [[-0.62, -0.3], [-0.18, -0.42], [0.18, -0.42], [0.62, -0.3]]) { disco(g, x, y, 0.055); cheio(g, c1); }
  g.fillStyle = c2; for (const x of [-0.32, 0, 0.32]) { disco(g, x, 0.17, 0.045); g.fill(); }
}
export const BRASAO = {
  jfcentral(g, p) { // fortaleza central e sete raios, um por setor
    for (let i = 0; i < 7; i++) { g.save(); g.rotate((i - 3) * 0.42); pol(g, [[-0.05, -0.5], [0, -1], [0.05, -0.5]]); cheio(g, i % 2 ? p.pr : p.ou); g.restore(); }
    pol(g, [[-0.62, 0.8], [-0.62, -0.02], [-0.5, -0.02], [-0.5, 0.1], [-0.4, 0.1], [-0.4, -0.02], [-0.28, -0.02], [-0.28, 0.2], [-0.2, 0.2], [-0.2, -0.38], [-0.12, -0.38], [-0.12, -0.27], [-0.04, -0.27], [-0.04, -0.38], [0.04, -0.38], [0.04, -0.27], [0.12, -0.27], [0.12, -0.38], [0.2, -0.38], [0.2, 0.2], [0.28, 0.2], [0.28, -0.02], [0.4, -0.02], [0.4, 0.1], [0.5, 0.1], [0.5, -0.02], [0.62, -0.02], [0.62, 0.8]]); cheio(g, p.pr, p.ou, 0.03);
    g.beginPath(); g.moveTo(-0.15, 0.8); g.lineTo(-0.15, 0.5); g.arc(0, 0.5, 0.15, Math.PI, 0); g.lineTo(0.15, 0.8); g.closePath(); cheio(g, p.fu, p.ou, 0.025);
    for (const x of [-0.45, 0, 0.45]) { g.beginPath(); g.rect(x - 0.035, x ? 0.28 : 0, 0.07, 0.2); cheio(g, p.fu); }
  },
  contacta(g, p) { // três escudos ligados
    const esc = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.moveTo(-0.8, -0.9); g.lineTo(0.8, -0.9); g.lineTo(0.8, 0); g.quadraticCurveTo(0.75, 0.7, 0, 1.05); g.quadraticCurveTo(-0.75, 0.7, -0.8, 0); g.closePath(); cheio(g, p.pr, p.ou, 0.09); f(); g.restore(); };
    g.beginPath(); g.arc(0, 0.02, 0.6, 0, T); cheio(g, null, p.ou, 0.05);
    esc(0, -0.52, 0.4, () => { g.beginPath(); g.rect(-0.42, -0.55, 0.84, 1.0); cheio(g, p.fu); g.fillStyle = p.pr; for (let i = 0; i < 4; i++) g.fillRect(-0.28, -0.38 + i * 0.2, i === 3 ? 0.3 : 0.56, 0.08); });
    esc(-0.55, 0.42, 0.4, () => { disco(g, 0, -0.32, 0.26); cheio(g, p.fu); g.beginPath(); g.arc(0, 0.5, 0.5, Math.PI, 0); g.closePath(); cheio(g, p.fu); });
    esc(0.55, 0.42, 0.4, () => { g.fillStyle = p.fu; g.fillRect(-0.13, -0.6, 0.26, 1.1); g.fillRect(-0.55, -0.18, 1.1, 0.26); });
  },
  yggdrasil(g, p) { // a árvore do mundo: as raízes descem do tronco e fecham um anel em volta da copa
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1);
      // raiz mestra: sai do tronco, vira anel e afina até o topo
      const eixo = []; for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; eixo.push([u * u * 0.05 + 2 * u * t * 0.06 + t * t * 0.4, u * u * 0.42 + 2 * u * t * 0.82 + t * t * 0.843]); }
      for (let i = 1; i <= 60; i++) { const a = 1.128 - i / 60 * 2.55; eixo.push([Math.cos(a) * 0.933, Math.sin(a) * 0.933]); }
      const la = [], lb = []; eixo.forEach(([x, y], i) => { const a = eixo[Math.max(0, i - 1)], b = eixo[Math.min(eixo.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy), e = 0.06 * (1 - i / eixo.length) + 0.012; la.push([x - dy / m * e, y + dx / m * e]); lb.unshift([x + dy / m * e, y - dx / m * e]); });
      pol(g, [...la, ...lb]); cheio(g, p.ou);
      // raízes finas
      g.strokeStyle = p.pr; for (const [x, y, cx, cy, lw] of [[0.62, 0.62, 0.2, 0.62, 0.05], [0.76, 0.42, 0.3, 0.56, 0.036], [0.2, 0.86, 0.06, 0.7, 0.04]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(0.05, 0.44); g.quadraticCurveTo(cx, cy, x, y); g.stroke(); }
      g.restore(); }
    // tronco
    g.beginPath(); g.moveTo(-0.24, 0.62); g.quadraticCurveTo(-0.09, 0.45, -0.085, 0.05); g.lineTo(0.085, 0.05); g.quadraticCurveTo(0.09, 0.45, 0.24, 0.62); g.quadraticCurveTo(0.08, 0.56, 0, 0.7); g.quadraticCurveTo(-0.08, 0.56, -0.24, 0.62); g.closePath(); cheio(g, p.pr, p.ou, 0.025);
    // copa em nuvens: contorno primeiro, miolo depois
    const copa = [[-0.5, 0], [0.5, 0], [-0.52, -0.27], [0.52, -0.27], [-0.3, -0.5], [0.3, -0.5], [0, -0.6], [-0.24, 0.02], [0.24, 0.02], [0, -0.22]];
    for (const [q, c] of [[0.25, p.ou], [0.222, p.pr]]) for (const [x, y] of copa) { disco(g, x, y, q); cheio(g, c); }
    // galhos e folhas dentro da copa
    g.strokeStyle = p.fu; for (const s of [-1, 1]) for (const [x, y, cx, cy, lw] of [[0.5, -0.04, 0.2, 0.06, 0.04], [0.5, -0.32, 0.1, -0.08, 0.04], [0.24, -0.56, 0.04, -0.2, 0.036]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0.2); g.quadraticCurveTo(s * cx, cy, s * x, y); g.stroke(); }
    g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0.22); g.lineTo(0, -0.62); g.stroke();
    for (const [x, y, a] of [[0.62, -0.1, 0.5], [0.36, 0.09, 0.2], [0.62, -0.36, -0.3], [0.34, -0.36, 0.6], [0.3, -0.66, -0.7], [0.12, -0.44, -0.4], [0.3, -0.13, 0.2]]) for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 0.082, 0.04, 0, 0, T); cheio(g, p.ou, p.fu, 0.014); g.restore(); }
    disco(g, 0, -0.7, 0.055); cheio(g, p.ou, p.fu, 0.014);
    g.restore();
  },
  vigia(g, p) {
    for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * T / 16); pol(g, [[-0.045, -0.62], [0, i % 2 ? -0.82 : -1], [0.045, -0.62]]); cheio(g, i % 2 ? p.pr : p.ou); g.restore(); }
    g.beginPath(); g.moveTo(-0.72, 0); g.quadraticCurveTo(0, -0.72, 0.72, 0); g.quadraticCurveTo(0, 0.72, -0.72, 0); cheio(g, p.pr, p.ou, 0.045);
    disco(g, 0, 0, 0.29); cheio(g, p.fu, p.ou, 0.03); pol(g, [[-0.09, 0.2], [-0.07, -0.04], [-0.12, -0.04], [-0.12, -0.16], [0.12, -0.16], [0.12, -0.04], [0.07, -0.04], [0.09, 0.2]]); cheio(g, p.pr);
  },
  evolua(g, p) { // broto que cresce, com o sinal de mais
    ramo(g, p.pr, 1); ramo(g, p.pr, -1);
    g.strokeStyle = p.ou; g.lineWidth = 0.055; g.beginPath(); g.moveTo(0, 0.7); g.quadraticCurveTo(0.03, 0.2, 0, -0.1); g.stroke();
    for (const [y, k, s] of [[0.42, 0.42, 1], [0.3, 0.42, -1], [0.1, 0.34, 1], [0, 0.34, -1]]) { g.save(); g.translate(0, y); g.scale(s * k, k); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.25, -0.75, 1.1, -0.7); g.quadraticCurveTo(1, 0.05, 0, 0); cheio(g, p.pr, p.ou, 0.06); g.restore(); }
    g.fillStyle = p.ou; g.fillRect(-0.055, -0.62, 0.11, 0.42); g.fillRect(-0.21, -0.465, 0.42, 0.11);
  },
  jb(g, p) { // roda de carga com asas
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); for (let i = 0; i < 5; i++) { g.save(); g.translate(0.36, -0.12 + i * 0.1); g.rotate(-0.55 + i * 0.2); g.beginPath(); g.moveTo(0, -0.05); g.quadraticCurveTo(0.4, -0.16, 0.68 - i * 0.06, -0.02); g.quadraticCurveTo(0.4, 0.1, 0, 0.06); cheio(g, p.pr, p.fu, 0.015); g.restore(); } g.restore(); }
    disco(g, 0, 0.1, 0.52); cheio(g, p.fu, p.ou, 0.12); g.strokeStyle = p.pr; g.lineWidth = 0.06;
    for (let i = 0; i < 8; i++) { const a = i * T / 8; g.beginPath(); g.moveTo(Math.cos(a) * 0.1, 0.1 + Math.sin(a) * 0.1); g.lineTo(Math.cos(a) * 0.46, 0.1 + Math.sin(a) * 0.46); g.stroke(); }
    disco(g, 0, 0.1, 0.15); cheio(g, p.ou, p.fu, 0.03);
  },
  jf(g, p) { // rosa dos ventos: direção
    disco(g, 0, 0, 0.78); cheio(g, null, p.pr, 0.05); disco(g, 0, 0, 0.66); cheio(g, null, p.ou, 0.02);
    for (const [k, l, o] of [[0.5, 0.6, Math.PI / 4], [0.62, 1, 0]]) for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + o); pol(g, [[0, 0], [-0.17 * k * 1.5, -0.24 * k * 1.3], [0, -l]]); cheio(g, p.pr); pol(g, [[0, 0], [0.17 * k * 1.5, -0.24 * k * 1.3], [0, -l]]); cheio(g, p.ou); g.restore(); }
    disco(g, 0, 0, 0.09); cheio(g, p.fu, p.pr, 0.03);
  },
  cartao(g, p) { // três medalhas
    const med = (x, y, r, c) => { pol(g, [[x - r * 0.62, y - r * 2.6], [x + r * 0.62, y - r * 2.6], [x + r * 0.62, y - r * 1.3], [x, y - r * 0.85], [x - r * 0.62, y - r * 1.3]]); cheio(g, p.pr, p.ou, 0.02); g.fillStyle = p.fu; g.fillRect(x - r * 0.12, y - r * 2.6, r * 0.24, r * 1.4);
      g.beginPath(); for (let i = 0; i < 48; i++) { const a = i * T / 48, q = r * (i % 2 ? 1 : 0.92); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); cheio(g, c, p.fu, 0.02); disco(g, x, y, r * 0.72); cheio(g, null, p.fu, 0.018);
      g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * T / 10, q = r * (i % 2 ? 0.22 : 0.55); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); cheio(g, p.fu); };
    med(-0.58, 0.3, 0.3, p.pr); med(0.58, 0.3, 0.3, p.pr); med(0, 0.42, 0.4, p.ou);
  },
  lg(g, p) { // monograma do trono
    ramo(g, p.ou, 1, 0.9); ramo(g, p.ou, -1, 0.9);
    g.save(); g.translate(0, -0.62); g.scale(0.42, 0.42); coroa(g, p.ou, p.fu); g.restore();
    g.fillStyle = p.pr; g.font = '700 0.78px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LG', 0, 0.14);
  }
};
// Estandarte: cor + mapa de fio metálico
export function estandarte(id, titulo, W, L, branco) {
  const w = 640, h = Math.round(w * L / W), pinta = (metal) => {
    const [c, g] = tela(w, h);
    const p = metal ? { pr: '#e0e0e0', ou: '#fff', fu: '#000', ca: '#000', in: '#000' }
      : branco ? { ca: '#eef3ef', in: '#e2ebe5', pr: '#0b5a3c', ou: '#c08f2c', fu: '#eef3ef' }
        : { ca: '#0a5438', in: '#0d6242', pr: '#e3e9e7', ou: '#d4a640', fu: '#07422b' };
    if (metal && branco) p.pr = '#000';
    g.fillStyle = p.ca; g.fillRect(0, 0, w, h);
    // adamascado discreto
    if (!metal) { g.save(); g.globalAlpha = branco ? 0.8 : 0.5; g.strokeStyle = p.in; g.fillStyle = p.in; g.lineWidth = 3; for (let y = 0; y < h + 80; y += 92) for (let x = (y / 92 % 2) * 46; x < w + 46; x += 92) { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(30, -6, 0, 40); g.quadraticCurveTo(-30, -6, 0, -40); g.stroke(); g.beginPath(); g.ellipse(0, 4, 7, 18, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 26, 20, 5, 16, -s * 0.8, 0, 7); g.fill(); } g.restore(); } g.restore(); }
    // barra bordada
    const bico = 118, linha = (d, cor, lw) => { g.strokeStyle = cor; g.lineWidth = lw; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(d, -20); g.lineTo(d, h - bico - d * 0.55); g.lineTo(w / 2, h - d * 1.5); g.lineTo(w - d, h - bico - d * 0.55); g.lineTo(w - d, -20); g.stroke(); };
    linha(14, p.ou, 20); linha(50, branco ? p.pr : p.pr, 5); linha(64, p.ou, 5);
    g.fillStyle = p.ou; for (let y = 40; y < h - bico - 40; y += 46) for (const x of [32, w - 32]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); }
    // brasão
    const r = 205, cy = L > 7.5 ? h * 0.43 : h * 0.45; g.save(); g.translate(w / 2, cy); g.scale(r, r); BRASAO[id](g, p); g.restore();
    // nome
    g.fillStyle = p.pr; g.textAlign = 'center'; g.textBaseline = 'middle'; const pal = titulo.split('|'); let fs = 70;
    g.font = `700 ${fs}px Cinzel, serif`; const mx = Math.max(...pal.map((t) => g.measureText(t).width)); fs = Math.min(72, fs * (w - 170) / mx); g.font = `700 ${fs}px Cinzel, serif`;
    pal.forEach((t, i) => g.fillText(t, w / 2, cy + r + (L > 7.5 ? 120 : 70) + i * fs * 1.12));
    g.strokeStyle = p.ou; g.lineWidth = 4; if (L > 7.5) { g.beginPath(); g.moveTo(w / 2 - 90, cy - r - 70); g.lineTo(w / 2 + 90, cy - r - 70); g.stroke(); }
    return c;
  };
  return { mapa: texCanvas(pinta(false)), metal: texCanvas(pinta(true), false) };
}
export function flamula() {
  const w = 256, h = 1024, f = (m) => { const [c, g] = tela(w, h); g.fillStyle = m ? '#000' : COR.esm; g.fillRect(0, 0, w, h); const o = m ? '#fff' : '#d4a640', s = m ? '#ddd' : '#dfe7e4';
    g.strokeStyle = o; g.lineWidth = 14; g.beginPath(); g.moveTo(10, 0); g.lineTo(10, h - 8); g.lineTo(w / 2, h - 134); g.lineTo(w - 10, h - 8); g.lineTo(w - 10, 0); g.stroke();
    g.strokeStyle = s; g.lineWidth = 4; g.strokeRect(34, -10, w - 68, h - 170);
    for (const y of [230, 480, 720]) { g.save(); g.translate(w / 2, y); g.scale(66, 66); BRASAO.jf(g, { pr: s, ou: o, fu: m ? '#000' : COR.prof }); g.restore(); } return c; };
  return { mapa: texCanvas(f(0)), metal: texCanvas(f(1), false) };
}
export function gravacao(txt, w, h, fs, { cor = '#2e4a3f', fundo = null, esp = 0.12, peso = 600 } = {}) {
  const [c, g] = tela(w, h); if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, w, h); }
  g.font = `${peso} ${fs}px Cinzel, serif`; try { g.letterSpacing = esp * fs + 'px'; } catch { }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(txt).width; if (m > w * 0.95) g.setTransform(w * 0.95 / m, 0, 0, w * 0.95 / m, w / 2 * (1 - w * 0.95 / m), h / 2 * (1 - w * 0.95 / m));
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(txt, w / 2, h / 2 + fs * 0.03); g.fillStyle = cor; g.fillText(txt, w / 2, h / 2); return texCanvas(c);
}
