// Rolando: o hover descansa enquanto a página rola e só volta quando o mouse se mexe. Com o cursor parado no meio da
// tela, a rolagem passa linhas e botões por baixo dele, e o hover acenderia sozinho. A classe .is-scrolling entra no
// <html> com o primeiro evento de rolagem e sai no primeiro movimento de mouse depois de a rolagem parar; o CSS só
// aplica o hover sem ela. O clique, o foco e o toque continuam valendo.
const html = document.documentElement;
let on = false, parado = true, timer = 0, px = NaN, py = NaN, mexeuRolando = false;

const liga = (v) => { if (v !== on) { on = v; html.classList.toggle('is-scrolling', v); } };

addEventListener('scroll', () => {
  liga(true);
  parado = false;
  clearTimeout(timer);
  // a rolagem parou: se o mouse já se mexeu durante ela, o hover volta na hora (sem esperar outro movimento)
  timer = setTimeout(() => { parado = true; if (mexeuRolando) { mexeuRolando = false; liga(false); } }, 90);
}, { passive: true });

// o mouse mexeu de verdade: a posição na tela mudou (o Safari deixa movementX/Y em zero fora do pointer lock)
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const mexeu = e.clientX !== px || e.clientY !== py;
  px = e.clientX; py = e.clientY;
  if (on && mexeu) { if (parado) liga(false); else mexeuRolando = true; }
}, { passive: true });
