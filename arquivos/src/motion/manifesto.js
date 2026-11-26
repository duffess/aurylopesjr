// O manifesto sai do fosco palavra por palavra, preso à rolagem: cada palavra vai de apagada e desfocada a nítida
// conforme a frase atravessa a tela. Não há máscara nem corte: parada em qualquer ponto, a frase mostra palavras
// inteiras (umas nítidas, as seguintes ainda foscas).
const JANELA = 7; // quantas palavras ficam a meio caminho ao mesmo tempo
const BORRAO = 7; // desfoque da palavra apagada, em px (na escala de site)
const lim = (v) => Math.min(1, Math.max(0, v));

export function manifesto(secao, { aoRolar, reduzido }) {
  const frase = secao?.querySelector('[data-palavras]');
  if (!frase || reduzido) return null;
  // parte o texto em palavras (os <em> ficam onde estão)
  const pals = [];
  const parte = (no) => {
    for (const filho of [...no.childNodes]) {
      if (filho.nodeType !== 3) { parte(filho); continue; }
      const frag = document.createDocumentFragment();
      for (const pedaco of filho.textContent.split(/(\s+)/)) {
        if (!pedaco) continue;
        if (/^\s+$/.test(pedaco)) { frag.append(' '); continue; }
        const s = document.createElement('span');
        s.className = 'pal';
        s.textContent = pedaco;
        frag.append(s);
        pals.push(s);
      }
      filho.replaceWith(frag);
    }
  };
  parte(frase);

  let topo = 0, alt = 1, su = 1;
  const antes = new Float32Array(pals.length).fill(-1);
  function mede() {
    const r = frase.getBoundingClientRect();
    topo = r.top + scrollY; alt = r.height;
    su = Math.min(1, innerWidth / (innerWidth < 900 ? 390 : 1280));
  }
  function pinta(y) {
    const vh = innerHeight;
    if (y + vh < topo - 80 || y > topo + alt + 80) return;
    // 0 quando o topo da frase cruza 88% da tela; 1 quando o pé dela chega a 56%
    const p = lim((y + vh * 0.88 - topo) / (alt + vh * 0.32));
    const n = pals.length;
    for (let i = 0; i < n; i++) {
      const l = lim((p * (n + JANELA) - i) / JANELA);
      const e = l * l * (3 - 2 * l);
      if (Math.abs(e - antes[i]) < 0.004) continue;
      antes[i] = e;
      const s = pals[i].style;
      s.opacity = (0.13 + 0.87 * e).toFixed(3);
      s.filter = e > 0.995 ? '' : `blur(${((1 - e) * BORRAO * su).toFixed(2)}px)`;
    }
  }
  mede();
  aoRolar(pinta);
  return { mede };
}
