// O nome gigante no pé da página, na mesma geada do hero: nítido em cima, fosco para baixo, cortado pela base.
// Quando o rodapé entra na tela, o nome sai do fosco uma vez (o foco desce nele), como a estátua na abertura.
import { gsap } from './ease.js';
import { criaGeada } from '../gl/geada.js';
import { pintaTexto, proporcao } from '../gl/letras.js';

export function fecho(rodape, { reduzido }) {
  const nome = rodape?.querySelector('.rodape__nome');
  if (!nome) return null;
  const TEXTO = nome.dataset.texto?.trim() || (rodape.querySelector('.topo__nome')?.textContent || 'Nóbrega').trim().toLocaleUpperCase('pt-BR');
  nome.style.setProperty('--prop', proporcao(TEXTO).toFixed(4));
  const geada = criaGeada(nome.querySelector('.rodape__geada'), { dono: rodape, caixa: nome.querySelector('.rodape__caixa'), pinta: pintaTexto(TEXTO) });
  if (!geada) return null;
  const g = geada.estado;
  const pinta = () => geada.desenha();
  let entrou = false;
  new IntersectionObserver((vistos, olho) => {
    if (!vistos.some((v) => v.isIntersecting) || entrou) return;
    entrou = true;
    olho.disconnect();
    geada.mede();
    if (reduzido) { g.alfa = 1; pinta(); return; }
    Object.assign(g, { alfa: 0, base: 10, foco: -(geada.medidas.cfg.foco1 + 6) });
    gsap.to(g, { alfa: 1, duration: 0.5, ease: 'power1.out', onUpdate: pinta });
    gsap.to(g, { base: 0, foco: 0, duration: 1.5, ease: 'power2.out', onUpdate: pinta });
  }, { threshold: 0.2 }).observe(nome);
  return { mede() { geada.mede(); pinta(); } };
}
