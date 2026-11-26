// Texto como forma da geada: o nome do rodapé é pintado na textura com a fonte do título, e a geada desfoca como
// desfoca a estátua. A tinta ocupa a caixa inteira (com uma margem fina),
// então o tamanho na tela é o da caixa: quem posiciona é o CSS.
const DISPLAY = '"GT Sectra", Georgia, serif'; // a serifa da marca: o nome gigante do rodapé
const PESO = 400;
const BASE = 200; // tamanho de medir
const MARGEM = 0.03; // folga em volta da tinta, em fração da altura da caixa

const regua = document.createElement('canvas').getContext('2d');
function tinta(texto) {
  regua.font = `${PESO} ${BASE}px ${DISPLAY}`;
  const t = regua.measureText(texto);
  return { esq: t.actualBoundingBoxLeft, larg: t.actualBoundingBoxLeft + t.actualBoundingBoxRight, sobe: t.actualBoundingBoxAscent, alt: t.actualBoundingBoxAscent + t.actualBoundingBoxDescent };
}

/** largura ÷ altura da tinta de um texto (já com a margem): a caixa da forma usa essa proporção */
export function proporcao(texto) {
  const t = tinta(texto);
  return (t.larg + 2 * MARGEM * t.alt) / (t.alt * (1 + 2 * MARGEM));
}

/**
 * o pintor de um texto. alinha: onde a tinta encosta quando sobra largura na caixa ('esquerda' | 'centro' | 'direita')
 * A altura da tinta é a da caixa; se o texto não couber na largura, encolhe para caber.
 */
export function pintaTexto(texto, { alinha = 'centro' } = {}) {
  return (x, tw, th) => {
    const t = tinta(texto);
    const folga = MARGEM * th;
    const e = Math.min((th - 2 * folga) / t.alt, (tw - 2 * folga) / t.larg); // px de tela por px de medida
    const larg = t.larg * e, alt = t.alt * e;
    const x0 = alinha === 'esquerda' ? folga : alinha === 'direita' ? tw - folga - larg : (tw - larg) / 2;
    const y0 = (th - alt) / 2;
    x.font = `${PESO} ${BASE * e}px ${DISPLAY}`;
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#ff0'; // desenho e figura maciça são a mesma forma
    x.fillText(texto, x0 + t.esq * e, y0 + t.sobe * e);
  };
}
