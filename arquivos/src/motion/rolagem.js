// Rolagem suave: o Lenis em modo de duração (cada gesto da roda vira uma corrida de 1,1 s com saída exponencial), no
// relógio do GSAP. No toque a rolagem é a nativa do aparelho. Sem Lenis com movimento reduzido.
// Quem depende da posição da página se inscreve em aoRolar: a função roda no quadro em que a posição mudou.
import Lenis from 'lenis';
import { gsap } from './ease.js';

export const REDUZIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null;
const ouvintes = new Set();
let ultimo = -1, forca = true;

export function criaRolagem() {
  if (!REDUZIDO) {
    lenis = new Lenis({ duration: 1.1, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // um passo por quadro, só quando a página andou (ou alguém pediu, depois de medir)
  gsap.ticker.add(() => {
    const y = window.scrollY;
    if (y === ultimo && !forca) return;
    ultimo = y; forca = false;
    ouvintes.forEach((f) => f(y));
  });
  return lenis;
}

/** f(y) roda no quadro em que a posição da página mudou */
export const aoRolar = (f) => { ouvintes.add(f); };
/** pede uma passada mesmo com a página parada (depois de medir a tela) */
export const refaz = () => { forca = true; };

/** leva a página até uma posição (px), com a curva da casa; sem Lenis, salta */
export function irPara(y, { dur = 1.5 } = {}) {
  const alvo = Math.max(0, Math.round(y));
  if (lenis) lenis.scrollTo(alvo, { duration: dur, easing: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2), force: true });
  else scrollTo({ top: alvo, behavior: 'instant' });
}

/** os links de âncora (#secao) usam a rolagem da casa */
export function ancoras() {
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a || ev.defaultPrevented || ev.metaKey || ev.ctrlKey) return;
    const alvo = document.getElementById(a.getAttribute('href').slice(1));
    if (!alvo) return;
    ev.preventDefault();
    const y = alvo.id === 'topo' ? 0 : alvo.getBoundingClientRect().top + scrollY;
    irPara(y);
    history.replaceState(null, '', alvo.id === 'topo' ? location.pathname + location.search : `#${alvo.id}`);
    // o foco acompanha (quem navega por teclado continua dali)
    alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
  });
}
