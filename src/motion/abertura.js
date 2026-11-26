// A ABERTURA, desenhada para esta cena (por tempo, ~2,7 s):
// 1. do escuro nasce uma mancha fosca: a estátua inteira fora de foco;
// 2. o foco desce do alto: a cabeça vendada, a espada e a balança ficam nítidas, e a geada para onde mora;
// 3. o advogado sobe de dentro da forma, saindo do fosco de cima para baixo;
// 4. as duas metades do título saem de trás dele, do miolo para fora, com a borda fosca;
// 5. o nome, o apoio, o botão e o topo assentam.
// Qualquer gesto (roda, toque, tecla) leva a abertura ao fim em um instante: ela é coreografia, não carregamento.
import { gsap } from './ease.js';

export function abertura({ geada, hero, aoTerminar }) {
  const q = (s) => [...document.querySelectorAll(s)];
  const figura = hero.querySelector('.hero__figura');
  const titulo = hero.querySelector('.hero__titulo');
  const [palE, palD] = hero.querySelectorAll('.hero__palavra');
  const textos = q('.hero [data-parte="texto"]');
  const topo = document.querySelector('.topo');
  const celular = matchMedia('(max-width: 899px)').matches;
  const u = hero.querySelector('.hero__palco').getBoundingClientRect().width / (celular ? 390 : 1440);
  const g = geada?.estado;
  const pinta = () => geada?.desenha();

  // o estado de partida (x e y zerados: o GSAP não soma nada que venha do CSS)
  // o foco parte logo acima do topo da estátua (tudo no desfoque máximo) e desce até onde mora
  if (g) Object.assign(g, { alfa: 0, base: 46, foco: -(geada.medidas.cfg.foco1 + 10), escala: 1.05 });
  // xPercent: o CSS centra a figura com translate -50%; o GSAP troca o translate pelo transform dele e o centro iria junto
  gsap.set(figura, { autoAlpha: 0, xPercent: -50, x: 0, y: 54 * u, '--foco': -0.5, '--b': 18 });
  // no computador as palavras saem de trás dele, para os lados; no celular (empilhadas) sobem do fosco
  if (celular) gsap.set([palE, palD], { autoAlpha: 0, x: 0, y: 26 * u, filter: `blur(${10 * u}px)` });
  else {
    gsap.set([palE, palD], { '--r': 0, x: (i) => (i ? -1 : 1) * 64 * u, y: 0, filter: `blur(${14 * u}px)` });
    [palE, palD].forEach((p) => p.classList.add('abre'));
  }
  gsap.set(titulo, { autoAlpha: 1 }); // as palavras já estão escondidas
  gsap.set(textos, { autoAlpha: 0, x: 0, y: 16 * u, filter: `blur(${6 * u}px)` });
  gsap.set(topo, { autoAlpha: 0, x: 0, y: -12 * u });

  const tl = gsap.timeline({
    paused: true,
    onComplete() {
      // o que foi só da abertura sai: máscara e filtro não ficam pesando na página parada
      [palE, palD].forEach((p) => p.classList.remove('abre'));
      gsap.set([palE, palD, ...textos], { clearProps: 'filter' });
      // o GSAP deixa "translate: none" escrito em cada peça que moveu, e isso anula o translate do CSS: o topo não
      // sumiria mais ao descer a página e o advogado não andaria com o ponteiro. A posição volta a ser a do CSS.
      gsap.set([figura, topo, palE, palD, ...textos], { clearProps: 'transform' });
      figura.style.removeProperty('--foco');
      figura.style.removeProperty('--b');
      pinta();
      aoTerminar?.();
    },
  });

  if (g) {
    tl.to(g, { alfa: 1, duration: 0.7, ease: 'power2.out', onUpdate: pinta }, 0.05)
      .to(g, { base: 0, duration: 1.3, ease: 'power3.out', onUpdate: pinta }, 0.05)
      .to(g, { foco: 0, duration: 1.7, ease: 'power2.out', onUpdate: pinta }, 0.1)
      .to(g, { escala: 1, duration: 2.4, ease: 'power2.out', onUpdate: pinta }, 0.05);
  }
  tl.to(figura, { autoAlpha: 1, duration: 0.7, ease: 'power1.out' }, 0.5)
    .to(figura, { y: 0, duration: 1.7, ease: 'chega' }, 0.5)
    .to(figura, { '--foco': gsap.getProperty(hero, '--f-foco') || 0.69, '--b': 9, duration: 1.45, ease: 'foco' }, 0.6)
    .to([palE, palD], { x: 0, y: 0, duration: 1.35, ease: 'chega', stagger: celular ? 0.1 : 0.07 }, 1.05)
    .to([palE, palD], celular ? { autoAlpha: 1, duration: 0.6, ease: 'power1.out', stagger: 0.1 } : { '--r': 1, duration: 1.05, ease: 'power2.out', stagger: 0.07 }, 1.05)
    .to([palE, palD], { filter: 'blur(0px)', duration: 0.95, ease: 'power2.out', stagger: 0.07 }, 1.05)
    .to(textos, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.95, ease: 'chega', stagger: 0.07 }, 1.45)
    .to(topo, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'chega' }, 1.3);

  // qualquer gesto adianta a abertura até o fim
  const adianta = () => { if (tl.isActive()) tl.timeScale(7); solta(); };
  const gestos = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
  const solta = () => gestos.forEach((e) => removeEventListener(e, adianta));
  gestos.forEach((e) => addEventListener(e, adianta, { passive: true }));
  tl.eventCallback('onStart', pinta);
  return tl;
}

/** sem abertura: tudo no lugar. Em movimento reduzido, a cena inteira só acende (um fade curto); com ?pronto, nem isso */
export function semAbertura({ geada, fade = false }) {
  const g = geada?.estado;
  if (g) Object.assign(g, { alfa: fade ? 0 : 1, base: 0, foco: 0, escala: 1 });
  geada?.desenha();
  if (!fade) { gsap.set('[data-parte]', { autoAlpha: 1 }); return; }
  if (g) gsap.to(g, { alfa: 1, duration: 0.5, ease: 'power1.out', onUpdate: () => geada.desenha() });
  gsap.fromTo('[data-parte]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' });
}
