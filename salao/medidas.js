// Medidas do salão, em metros. A nave corre em -z a partir do portão (z = 0).
export const BAIA = 12, NB = 13, FIM = -BAIA * NB;
export const XC = 9, XP = 16.5;            // eixo das colunas, parede externa
export const IMP = 16.2, NASC = 20, ALT = 10; // imposta, nascença e flecha da abóbada
export const JAN = { w: 5.4, h: 14, y0: 4, nasc: 9.3 };
export const SOL = [0.795, 0.545, -0.265]; // direção até o sol
export const DEGRAU0 = FIM + 15, PLAT = 2.2, ESP = 0.5; // escadaria do trono
export const COR = { esm: '#0b5a3c', prof: '#063726', jade: '#2f8f68', prata: '#c9d1d1', ouro: '#c79a3b', nevoa: '#dfe9e4' };
export const estX = (k) => (k % 2 ? -1 : 1) * 5;
export const estZ = (k) => -18 - 12 * k;
// Ogiva normalizada: 1 no ápice, 0 na nascença
const C = 0.45;
export const P = (t) => { const a = Math.min(1, Math.abs(t)); return Math.sqrt(Math.max(0, (1 + C) ** 2 - (a + C) ** 2)) / Math.sqrt(1 + 2 * C); };
export const ogiva = (w, h, n = 24) => {
  const p = []; for (let i = 0; i <= n; i++) { const t = -Math.cos((i / n) * Math.PI); p.push([t * w, P(t) * h]); }
  return p;
};
