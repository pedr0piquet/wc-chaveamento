// Tema claro/escuro. Carregado no <head> (sem defer) para aplicar o tema
// salvo antes da página aparecer, evitando "piscar" no tema errado.
// Sem escolha salva, o CSS segue o tema do sistema.

const KEY = 'chaveamento:theme';

function saved() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

function current() {
  return document.documentElement.dataset.theme
    || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
}

function apply(theme) {
  if (theme) document.documentElement.dataset.theme = theme;
}

apply(saved());

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btnTheme');
  const paint = () => {
    const light = current() === 'light';
    btn.textContent = light ? '☀️' : '🌙'; // mostra o tema atual
    btn.title = light ? 'Mudar para o tema escuro' : 'Mudar para o tema claro';
  };
  btn.onclick = () => {
    const next = current() === 'light' ? 'dark' : 'light';
    apply(next);
    try { localStorage.setItem(KEY, next); } catch {}
    paint();
  };
  paint();
});
