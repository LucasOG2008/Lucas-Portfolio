// Formulário de contato.
// Uso: <script src="lib/contato.js" defer></script> com um <form id="contactForm"> que tenha
// from_name, from_email, subject, message, um #formError (role="alert"), um #submitBtn e um #formOk (role="status").
// Em localhost (prévia) NADA é enviado. Publicado, usa o mesmo EmailJS do portfólio atual.
(() => {
  'use strict';
  const KEY = '70IaSjvJ23bu5kCo8', SERVICE = 'service_9j4kmz6', TEMPLATE = 'template_rmpijsu';
  const PREVIA = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  const form = document.getElementById('contactForm');
  const erro = document.getElementById('formError');
  const ok = document.getElementById('formOk');
  const btn = document.getElementById('submitBtn');

  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const original = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copiado'; }
    catch { b.textContent = 'Selecione e copie'; }
    setTimeout(() => { b.textContent = original; }, 1800);
  }));
  const ano = document.getElementById('year');
  if (ano) ano.textContent = String(new Date().getFullYear());
  if (!form || !btn) return;

  const carregar = () => window.emailjs ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4.4.1/dist/email.min.js';
    s.onload = res; s.onerror = rej; document.head.append(s);
  });
  const campos = ['from_name', 'from_email', 'subject', 'message'].map((n) => form.elements[n]);
  campos.forEach((c) => c.addEventListener('input', () => { if (c.value.trim()) c.removeAttribute('aria-invalid'); }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.getAttribute('aria-busy') === 'true') return;
    erro.textContent = ''; if (ok) ok.textContent = '';
    const vazios = campos.filter((c) => !c.value.trim());
    campos.forEach((c) => vazios.includes(c) ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid'));
    if (vazios.length) { erro.textContent = 'Preencha todos os campos.'; vazios[0].focus(); return; }
    const mail = form.elements.from_email;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) {
      mail.setAttribute('aria-invalid', 'true'); erro.textContent = 'Esse e-mail parece incompleto.'; mail.focus(); return;
    }
    if (PREVIA) { if (ok) ok.textContent = 'Prévia local: o formulário está certo, mas nada foi enviado.'; return; }
    btn.setAttribute('aria-busy', 'true');
    try {
      await carregar();
      window.emailjs.init({ publicKey: KEY });
      await window.emailjs.sendForm(SERVICE, TEMPLATE, form);
      form.reset(); if (ok) ok.textContent = 'Mensagem enviada. Respondo em até 24 horas.';
    } catch (err) {
      console.error('EmailJS:', err);
      erro.textContent = 'Não foi possível enviar agora. Tente de novo ou use o e-mail desta página.';
    } finally { btn.removeAttribute('aria-busy'); }
  });
})();
