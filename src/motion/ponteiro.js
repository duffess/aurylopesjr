// O ponteiro dá profundidade à cena: o advogado anda um pouco contra o cursor, o título menos, a estátua para o
// outro lado; e o foco da geada acompanha a altura do cursor (descendo o mouse, a estátua fica nítida mais para
// baixo). Tudo numa mola pouco amortecida: a cena continua se mexendo um instante depois de a mão parar.
// Só em aparelho com mouse; em movimento reduzido, nada.
export function ponteiro({ hero, geada }) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const palco = hero.querySelector('.hero__palco');
  const alvo = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 };
  const K = 46, C = 9.5; // rigidez e amortecimento da mola
  let quadro = 0, antes = 0;

  function passo(agora) {
    const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016);
    antes = agora;
    for (const e of ['x', 'y']) {
      vel[e] += ((alvo[e] - pos[e]) * K - vel[e] * C) * dt;
      pos[e] += vel[e] * dt;
    }
    palco.style.setProperty('--px', pos.x.toFixed(4));
    palco.style.setProperty('--py', pos.y.toFixed(4));
    if (geada) {
      geada.estado.x = pos.x * 5;
      geada.estado.y = pos.y * 3;
      geada.estado.focoPonteiro = pos.y * 40;
      geada.desenha();
    }
    const parado = Math.abs(alvo.x - pos.x) + Math.abs(alvo.y - pos.y) < 0.0008 && Math.abs(vel.x) + Math.abs(vel.y) < 0.0008;
    quadro = parado ? 0 : requestAnimationFrame(passo);
  }
  const acorda = () => { if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(passo); } };

  hero.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    alvo.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    alvo.y = ((ev.clientY - r.top) / r.height) * 2 - 1;
    acorda();
  });
  document.documentElement.addEventListener('pointerleave', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    alvo.x = 0; alvo.y = 0;
    acorda();
  });
  return { alvo };
}
