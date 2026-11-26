// Nóbrega: monta a rolagem, o hero (a estátua em geada, a abertura, o ponteiro) e as seções.
// Não há tela de carregamento: até a abertura começar, a tela é o fundo escuro. A abertura espera só o que a
// primeira tela precisa (as fontes e a foto do advogado decodificada). A outra geada (o nome do rodapé) nasce
// depois dela, no tempo livre, para não roubar quadros da abertura.
import './motion/ease.js';
import './motion/rolando.js';
import { criaGeada, pintaJustica } from './gl/geada.js';
import { JUSTICA } from './gl/justica.js';
import { criaRolagem, aoRolar, refaz, ancoras, REDUZIDO } from './motion/rolagem.js';
import { igualaTitulo } from './motion/titulo.js';
import { abertura, semAbertura } from './motion/abertura.js';
import { ponteiro } from './motion/ponteiro.js';
import { revelacoes } from './motion/revela.js';
import { manifesto } from './motion/manifesto.js';
import { topo } from './motion/topo.js';
import { duvidas } from './motion/duvidas.js';
import { contato } from './motion/contato.js';
import { fecho } from './motion/fecho.js';
import { grao } from './motion/grao.js';

const html = document.documentElement;
window.__nobregaVivo = true;

// sem transição no primeiro quadro (a trava sai depois de dois quadros)
requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('assentou')));

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const noTempoLivre = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 600 }) : setTimeout(f, 60));
const FONTES = ['900 1em "Sofia Sans Extra Condensed Variable"', '500 1em "Sofia Sans Variable"', '400 1em "Libre Caslon Text"', 'italic 400 1em "Libre Caslon Text"'];

async function iniciar() {
  const hero = document.querySelector('.hero');
  const caixa = hero.querySelector('.hero__justica');
  const cena = hero.querySelector('.hero__cena');
  const retrato = hero.querySelector('.hero__retrato');

  // a vaga da estátua toma a proporção e o eixo do desenho
  caixa.style.setProperty('--j-prop', `${JUSTICA.w} / ${JUSTICA.h}`);
  caixa.style.setProperty('--j-eixo', (JUSTICA.eixo / JUSTICA.h).toFixed(5));

  // no celular a cena (estátua + advogado) ocupa a sobra da tela acima dos textos: --c sai da altura que sobrou
  const celular = matchMedia('(max-width: 899px)');
  function ajustaCena() {
    if (!celular.matches) { hero.style.removeProperty('--c'); return; }
    const u = innerWidth / 390;
    hero.style.setProperty('--c', `${Math.min(u, Math.max(0.6 * u, cena.clientHeight / 360)).toFixed(4)}px`);
  }
  ajustaCena();

  // o contexto WebGL do hero nasce antes de esperar a foto
  const geada = criaGeada(hero.querySelector('.hero__geada'), { dono: hero, caixa, pinta: pintaJustica() });
  if (!geada) html.classList.add('sem-geada');

  // a rolagem e o que é leve já ficam prontos (nada disso mexe na primeira tela)
  criaRolagem();
  ancoras();
  grao();
  topo(document.querySelector('.topo'), { aoRolar });
  revelacoes();
  duvidas(document.querySelector('.duvidas'));
  contato(document.querySelector('.ficha'));
  const man = manifesto(document.querySelector('.manifesto'), { aoRolar, reduzido: REDUZIDO });

  // saindo do hero, a geada sobe: a estátua vai ficando fosca de baixo para cima enquanto a página rola
  let heroAlt = hero.offsetHeight;
  if (geada && !REDUZIDO) {
    aoRolar((y) => {
      if (y > heroAlt) return;
      geada.estado.focoRola = -(y / heroAlt) * geada.medidas.cfg.foco1 * 0.62;
      geada.desenha();
    });
  }

  await Promise.race([Promise.all(FONTES.map((f) => document.fonts.load(f).catch(() => {}))), espera(2500)]);
  igualaTitulo(hero.querySelector('.hero__titulo'));
  await Promise.race([
    (retrato.complete ? Promise.resolve() : new Promise((ok) => { retrato.addEventListener('load', ok, { once: true }); retrato.addEventListener('error', ok, { once: true }); })).then(() => retrato.decode?.().catch(() => {})),
    espera(6000),
  ]);
  ajustaCena();
  geada?.mede();

  // chegando por um link de seção (#contato), a página já abre nela
  if (location.hash.length > 1) {
    const alvo = document.getElementById(location.hash.slice(1));
    if (alvo) scrollTo({ top: alvo.getBoundingClientRect().top + scrollY, behavior: 'instant' });
  }

  let nomeFecho = null;
  const pronto = () => {
    html.classList.add('aberta');
    ponteiro({ hero, geada });
    // a geada do nome do rodapé, no tempo livre
    noTempoLivre(() => { nomeFecho = fecho(document.querySelector('.rodape'), { reduzido: REDUZIDO }); refaz(); });
  };
  if (html.classList.contains('sem-entrada')) { semAbertura({ geada, fade: !new URLSearchParams(location.search).has('pronto') }); pronto(); }
  else abertura({ geada, hero, aoTerminar: pronto }).play();

  // a tela mudou: tudo mede de novo (as geadas repintam as formas no tamanho novo)
  let tempo = 0, largura = innerWidth, altura = innerHeight;
  const remede = () => {
    clearTimeout(tempo);
    tempo = setTimeout(() => {
      ajustaCena();
      heroAlt = hero.offsetHeight;
      geada?.mede(); geada?.desenha();
      man?.mede();
      nomeFecho?.mede();
      refaz();
    }, 80);
  };
  addEventListener('resize', () => {
    // no celular a barra do navegador sobe e desce: mudança só de altura, pequena, não refaz nada
    if (innerWidth === largura && Math.abs(innerHeight - altura) < 120) return;
    largura = innerWidth; altura = innerHeight;
    remede();
  });
  new ResizeObserver(remede).observe(document.body);
  document.fonts.ready.then(remede);

  // para comparar paletas sem recarregar, no console: __tema('marfim'). As geadas leem as cores de novo.
  window.__tema = (t) => { html.dataset.tema = t; remede(); };
  window.__geada = geada; // as auditorias (medição de quadros, prints com outras medidas) usam
}

iniciar();
