// Dúvidas em sanfona: uma aberta por vez. A altura abre pelo CSS (grid 0fr → 1fr); aqui só troca o estado.
export function duvidas(raiz) {
  if (!raiz) return;
  const itens = [...raiz.querySelectorAll('.duvida')];
  const poe = (item, aberta) => {
    item.classList.toggle('is-aberta', aberta);
    item.querySelector('.duvida__botao').setAttribute('aria-expanded', String(aberta));
  };
  itens.forEach((item) => {
    item.querySelector('.duvida__botao').addEventListener('click', () => {
      const abre = !item.classList.contains('is-aberta');
      itens.forEach((o) => poe(o, o === item && abre));
    });
  });
}
