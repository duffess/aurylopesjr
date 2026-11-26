// O título fica em duas metades, uma de cada lado do advogado. Com o advogado no centro exato, qualquer diferença
// entre os lados aparece: as duas palavras precisam ter a mesma largura de TINTA (não de caixa) e encostar no miolo
// pela tinta. Aqui as duas são medidas na fonte de verdade e igualadas pelo espaço entre as letras, meio a meio.
// Tudo sai em em, então vale para qualquer tamanho de tela. Trocou as palavras? Ele se acerta sozinho (até o limite:
// palavras de tamanhos muito diferentes pedem outro par).
const LIMITE = [-0.045, 0.075]; // o quanto o espaço entre letras pode apertar e abrir, em em

export function igualaTitulo(titulo) {
  const palavras = [...titulo.querySelectorAll('[data-palavra]')];
  if (palavras.length !== 2) return null;
  const cs = getComputedStyle(palavras[0]);
  const ctx = document.createElement('canvas').getContext('2d');
  const TAM = 200;
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${TAM}px ${cs.fontFamily}`;
  const med = palavras.map((el) => {
    const bruto = el.textContent.trim();
    const txt = cs.textTransform === 'uppercase' ? bruto.toLocaleUpperCase('pt-BR') : bruto;
    const t = ctx.measureText(txt);
    return {
      el,
      vaos: Math.max(1, [...txt].length - 1),
      tinta: (t.actualBoundingBoxLeft + t.actualBoundingBoxRight) / TAM, // largura da tinta
      esq: -t.actualBoundingBoxLeft / TAM, // respiro antes da primeira letra
      dir: (t.width - t.actualBoundingBoxRight) / TAM, // respiro depois da última
    };
  });
  const alvo = (med[0].tinta + med[1].tinta) / 2;
  for (const p of med) {
    const ls = Math.min(LIMITE[1], Math.max(LIMITE[0], (alvo - p.tinta) / p.vaos));
    p.ls = ls;
    p.el.style.setProperty('--ls', `${ls.toFixed(4)}em`);
    p.el.style.setProperty('--esq', `${p.esq.toFixed(4)}em`);
    p.el.style.setProperty('--dir', `${p.dir.toFixed(4)}em`);
  }
  return med.map((p) => ({ tinta: +(p.tinta + p.ls * p.vaos).toFixed(4), ls: +p.ls.toFixed(4) }));
}
