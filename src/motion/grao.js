// O grão do card do advogado: um ladrilho de ruído fino feito uma vez num canvas e posto na variável --grao
// (o CSS usa como imagem de fundo, misturada por cima do trecho fosco da foto).
export function grao() {
  const L = 160, c = document.createElement('canvas');
  c.width = c.height = L;
  const x = c.getContext('2d'), img = x.createImageData(L, L);
  let s = 20261119;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < L * L; i++) {
    const v = Math.round(((rnd() + rnd() + rnd()) / 3) * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  document.documentElement.style.setProperty('--grao', `url(${c.toDataURL('image/png')})`);
}
