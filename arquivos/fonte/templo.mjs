// A fachada do templo (frontão, friso e quatro colunas), no lugar da estátua da Justiça: gera src/gl/justica.js e
// public/img/justica.svg no mesmo formato que o imagens.mjs gera (o resto do site não muda).
// Medidas em px do quadro de 1024 × 1536; o eixo é o mesmo da estátua (493,5), onde o advogado fica.
// Os cortes (sulcos das colunas, tímpano, tríglifos) vão no sentido contrário do contorno: com a regra "nonzero",
// viram furos no desenho; a figura maciça (cheia) é a mesma fachada sem os cortes.
// uso (da raiz do projeto): node arquivos/fonte/templo.mjs
import { writeFileSync } from 'node:fs';

const A = 493.5, Y = 40;
const f = (n) => +n.toFixed(1);
const ret = (x0, y0, x1, y1, furo = false) => furo
  ? `M${f(x0)} ${f(y0 + Y)}L${f(x0)} ${f(y1 + Y)}L${f(x1)} ${f(y1 + Y)}L${f(x1)} ${f(y0 + Y)}Z`
  : `M${f(x0)} ${f(y0 + Y)}L${f(x1)} ${f(y0 + Y)}L${f(x1)} ${f(y1 + Y)}L${f(x0)} ${f(y1 + Y)}Z`;
const tri = (p, furo = false) => { const q = furo ? [p[0], p[2], p[1]] : p; return 'M' + q.map(([x, y]) => `${f(x)} ${f(y + Y)}`).join('L') + 'Z'; };
const trap = (cx, y0, y1, l0, l1) => `M${f(cx - l0 / 2)} ${f(y0 + Y)}L${f(cx + l0 / 2)} ${f(y0 + Y)}L${f(cx + l1 / 2)} ${f(y1 + Y)}L${f(cx - l1 / 2)} ${f(y1 + Y)}Z`;
const disco = (cx, cy, r) => `M${f(cx - r)} ${f(cy + Y)}A${r} ${r} 0 1 0 ${f(cx + r)} ${f(cy + Y)}A${r} ${r} 0 1 0 ${f(cx - r)} ${f(cy + Y)}Z`;

const cheio = [], cortes = [];
// frontão: o triângulo com o tímpano vazado
cheio.push(tri([[A, 120], [A + 404, 262], [A - 404, 262]]));
cortes.push(tri([[A, 156], [A + 336, 248], [A - 336, 248]], true));
// cornija, friso com tríglifos e arquitrave com um sulco
cheio.push(ret(A - 422, 262, A + 422, 278));
cheio.push(ret(A - 408, 278, A + 408, 322));
for (let x = A - 360; x <= A + 360 + 0.1; x += 80) cortes.push(ret(x - 8, 288, x - 2, 312, true), ret(x + 2, 288, x + 8, 312, true));
cheio.push(ret(A - 408, 322, A + 408, 348));
cortes.push(ret(A - 392, 333, A + 392, 336, true));
// as colunas: ábaco, equino, fuste com quatro sulcos (o advogado fica no vão do meio, na frente das duas de dentro)
for (const c of [A - 340, A - 124, A + 124, A + 340]) {
  cheio.push(ret(c - 50, 348, c + 50, 362));
  cheio.push(trap(c, 362, 382, 92, 66));
  cheio.push(ret(c - 31, 382, c + 31, 1536 - Y));
  for (const k of [-19, -6.5, 6.5, 19]) cortes.push(ret(c + k - 2.2, 396, c + k + 2.2, 1536 - Y, true));
}
const medalhao = '';
const d = [...cheio, ...cortes, medalhao].join('');
const cheia = [...cheio, medalhao].join('');
const JUSTICA = { w: 1024, h: 1536, eixo: A, tinta: [A - 422, 120 + Y, A + 422, 1536], t: [1, 0, 0, 1, 0, 0], d, cheia };
writeFileSync('src/gl/justica.js', `// A fachada do templo em curvas, gerada pelo arquivos/fonte/templo.mjs. Não edite à mão.
// w, h: o quadro do desenho; eixo: o x do meio; tinta: a caixa do desenho [x0, y0, x1, y1];
// t: a matriz que leva as unidades dos caminhos para os px do quadro; d: o desenho, com os cortes de dentro;
// cheia: a mesma figura maciça, sem os cortes (o trecho fosco da geada usa esta).
export const JUSTICA = ${JSON.stringify(JUSTICA)};
`);
writeFileSync('public/img/justica.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1536" width="1024" height="1536"><path fill="#eef1f4" d="${d}"/></svg>\n`);
console.log('templo:', d.length, 'caracteres');
