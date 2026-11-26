// O topo: solto e transparente com a página no alto; some assim que ela desce (para não escrever por cima do
// título do hero e dos títulos das seções) e volta quando ela sobe, como uma faixa de vidro fosco. Com o foco do
// teclado dentro dele, fica à vista.
export function topo(el, { aoRolar }) {
  if (!el) return;
  const PERTO = 24; // px: aqui em cima o topo fica solto, sem fundo
  let antes = scrollY, some = false, vidro = false;
  const poe = (s, v) => {
    if (s !== some) { some = s; el.classList.toggle('some', s); }
    if (v !== vidro) { vidro = v; el.classList.toggle('vidro', v); }
  };
  aoRolar((y) => {
    if (y <= PERTO) poe(false, false);
    else if (y > antes + 3) poe(true, vidro);
    else if (y < antes - 3) poe(false, true);
    antes = y;
  });
  el.addEventListener('focusin', () => poe(false, scrollY > PERTO));
}
