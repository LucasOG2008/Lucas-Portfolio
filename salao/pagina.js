// Página: menu, seção atual, planta e medidas das placas. Sem three.js, para funcionar antes da cena e também sem ela.
const raiz = document.documentElement, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];

// ---------- menu ----------
const bt = $('.abre-menu'), fundo = ['main', 'footer', '.planta', '.salto'].map($), estreita = matchMedia('(max-width: 819px)');
function menuAberto(a, foco) {
  raiz.classList.toggle('menu-aberto', a); bt.setAttribute('aria-expanded', a); bt.textContent = a ? 'Fechar' : 'Menu';
  for (const e of fundo) e.inert = a; if (foco) bt.focus();
}
bt.addEventListener('click', () => menuAberto(!raiz.classList.contains('menu-aberto')));
$$('.topo a').forEach((a) => a.addEventListener('click', () => { if (raiz.classList.contains('menu-aberto')) menuAberto(false); }));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && raiz.classList.contains('menu-aberto')) menuAberto(false, true); });
estreita.addEventListener('change', () => { if (raiz.classList.contains('menu-aberto')) menuAberto(false); });

// ---------- placas: ficam paradas só quando cabem inteiras abaixo do cabeçalho ----------
const placas = $$('.parada > .placa'), topo = $('.topo');
function medir() {
  const v = innerHeight, c = topo.offsetHeight, livre = v - c - 24;
  for (const p of placas) { const h = p.offsetHeight, alta = h > livre; p.classList.toggle('alta', alta); if (!alta) p.style.setProperty('--topo', Math.round(c + 6 + (v - c - 6 - h) / 2) + 'px'); }
}
addEventListener('resize', medir); medir(); const ro = new ResizeObserver(medir); placas.forEach((p) => ro.observe(p));

// ---------- seção atual ----------
const paradas = $$('[data-parada]'), planta = $$('.planta a'), menu = $$('.topo nav a'), projetos = new Set($$('article[data-parada]').map((a) => a.id));
let atual = null;
function marcar() {
  const y = innerHeight * 0.5; let id = 'topo'; for (const p of paradas) if (p.getBoundingClientRect().top <= y) id = p.dataset.parada;
  if (id === atual) return; atual = id; const grupo = projetos.has(id) ? 'projetos' : id; raiz.dataset.em = id;
  for (const [l, alvo] of [[planta, id], [menu, grupo]]) for (const a of l) a.hash === '#' + alvo ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}
addEventListener('scroll', marcar, { passive: true }); addEventListener('resize', marcar); marcar();
new IntersectionObserver(([e]) => raiz.classList.toggle('no-rodape', e.isIntersecting)).observe($('footer'));

// ---------- a cena entra depois; se falhar, a página fica inteira sem ela ----------
export function com3d(tem) {
  if (raiz.classList.contains('com3d') === tem) return; const s = atual !== 'topo' && document.getElementById(atual);
  raiz.classList.toggle('com3d', tem); raiz.classList.toggle('sem3d', !tem); raiz.classList.remove('abrindo'); if (!tem) raiz.classList.remove('cena');
  medir(); if (s) s.scrollIntoView({ behavior: 'instant' });
}
requestAnimationFrame(() => setTimeout(() => import('./cena.js').then((m) => m.iniciar(com3d)).catch((e) => { console.info('Salão em 3D indisponível:', e.message); com3d(false); }), 60));
