// A entrada da casa: cada peça marcada com data-revela sai do fosco uma vez, por tempo, assim que aponta no pé da
// tela (rolando depressa, a peça já chega ao meio da tela assentada)
// (a transição é do CSS, em base.css). Peças dentro de um data-revela-grupo entram escalonadas, na ordem do HTML.
// Tab num bloco que ainda não entrou: o foco faz a peça entrar na hora (nada de botão invisível com foco).
export function revelacoes(raiz = document) {
  const pecas = [...raiz.querySelectorAll('[data-revela]')];
  for (const grupo of raiz.querySelectorAll('[data-revela-grupo]')) {
    [...grupo.querySelectorAll('[data-revela]')].forEach((el, i) => el.style.setProperty('--i', i));
  }
  const entra = (el) => { el.classList.add('entrou'); olho.unobserve(el); };
  const olho = new IntersectionObserver((vistos) => {
    for (const v of vistos) if (v.isIntersecting) entra(v.target);
  }, { rootMargin: '0px 0px -4% 0px', threshold: 0 });
  pecas.forEach((el) => {
    olho.observe(el);
    el.addEventListener('focusin', () => entra(el), { once: true });
  });
}
