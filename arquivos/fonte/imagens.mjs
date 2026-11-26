// Prepara as imagens do site a partir das imagens de origem (a pasta bruto/ ao lado deste arquivo, em PNG).
// Precisa do sharp (npm install -E -D sharp@0.35.5) e, para a estátua, do potrace (no Mac: brew install potrace).
// uso (da raiz do projeto): node <pasta deste arquivo>/imagens.mjs [justica=<nome do png em bruto/>] [banda=4] [limiar=222]
// Só refaz o que encontra em bruto/:
// - advogado-pronto.png (retrato JÁ recortado, com fundo transparente): só converte → public/img/advogado.webp
// - advogado.png (foto de estúdio em fundo preto liso): a silhueta vem do recorte do macOS (recorta.swift, ao lado)
//   e o fundo sai pela cor (semFundo), para não sobrar anel em volta → public/img/advogado.webp. Em outro sistema,
//   recorte com qualquer removedor de fundo e salve ao lado do original como advogado-recorte.png
// - escritorio.png (a foto do card "o advogado"): vai inteira, só convertida → public/img/escritorio.webp
// - justica.png (desenho chapado, branco sobre preto): vira um caminho em curvas (potrace) → public/img/justica.svg e
//   src/gl/justica.js (o mesmo caminho, que a geada desenha no tamanho da tela)
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = process.cwd();
const BRUTO = join(AQUI, 'bruto'), IMG = join(RAIZ, 'public', 'img');
mkdirSync(IMG, { recursive: true });
const opc = (nome, padrao) => process.argv.find((a) => a.startsWith(`${nome}=`))?.split('=')[1] ?? padrao;
const b = (n) => join(BRUTO, `${n}.png`);
const tem = (n) => existsSync(b(n));
const feito = [];

// recorte da pessoa em primeiro plano (uma vez; o resultado fica ao lado do bruto)
function recorta(n) {
  const saida = join(BRUTO, `${n}-recorte.png`);
  if (!existsSync(saida)) execFileSync('swift', [join(AQUI, 'recorta.swift'), b(n), saida], { stdio: 'inherit' });
  return saida;
}

// FOTO DE ESTÚDIO EM FUNDO LISO: tira o fundo sem deixar anel.
// O recorte do sistema para alguns pontos fora do contorno real e leva junto um anel com a cor do fundo; entre os
// fios de cabelo, o fundo fica preso. Como o fundo é uma cor só, a conta sai da própria foto:
//   - cada ponto tem um alfa mínimo, que é o quanto a cor dele se afastou da cor do fundo;
//   - alfa: o maior entre esse mínimo e a silhueta (o recorte do sistema, só a parte firme dele). Perto do
//     contorno, o que tem a cor do fundo dentro da silhueta é fundo preso e fica transparente;
//   - cor: a do ponto sem a parte do fundo que estava misturada nela.
// A foto precisa de fundo liso e de uma luz de recorte por trás (o contorno do terno escuro tem que se soltar do
// preto: terno preto em fundo preto some).
function distancia(d, W, H) {
  const D = Math.SQRT2;
  const olha = (k, j, custo) => { if (d[j] + custo < d[k]) d[k] = d[j] + custo; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if (x > 0) olha(k, k - 1, 1);
    if (y > 0) { olha(k, k - W, 1); if (x > 0) olha(k, k - W - 1, D); if (x < W - 1) olha(k, k - W + 1, D); }
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const k = y * W + x;
    if (x < W - 1) olha(k, k + 1, 1);
    if (y < H - 1) { olha(k, k + W, 1); if (x < W - 1) olha(k, k + W + 1, D); if (x > 0) olha(k, k + W - 1, D); }
  }
}
const suave = (a, c, v) => { const t = Math.min(1, Math.max(0, (v - a) / (c - a))); return t * t * (3 - 2 * t); };
async function semFundo(n, { saida = n, banda = 16 } = {}) {
  const foto = sharp(b(n)).removeAlpha();
  const { data: cor, info } = await foto.clone().raw().toBuffer({ resolveWithObject: true });
  const lisa = await foto.clone().blur(1.2).raw().toBuffer();
  const W = info.width, H = info.height, N = W * H;
  const sil = await sharp(recorta(n)).ensureAlpha().extractChannel(3).raw().toBuffer();
  // onde a pessoa sai do quadro (o pé da foto), a borda não é contorno: a silhueta de alguns pontos para dentro
  // vale até a borda
  const BEIRA = 8;
  const estende = (i, de) => { if (sil[de] > sil[i]) sil[i] = sil[de]; };
  for (let k = 0; k < BEIRA; k++) {
    for (let x = 0; x < W; x++) { estende(k * W + x, BEIRA * W + x); estende((H - 1 - k) * W + x, (H - 1 - BEIRA) * W + x); }
    for (let y = 0; y < H; y++) { estende(y * W + k, y * W + BEIRA); estende(y * W + W - 1 - k, y * W + W - 1 - BEIRA); }
  }
  const meio = (c) => { const h = new Uint32Array(256); let t = 0; for (let i = 0; i < N; i++) if (sil[i] === 0) { h[cor[i * 3 + c]]++; t++; } let soma = 0; for (let v = 0; v < 256; v++) { soma += h[v]; if (soma >= t / 2) return v; } return 0; };
  const B = [meio(0), meio(1), meio(2)];
  const longe = (px, i) => {
    let m = 0;
    for (let c = 0; c < 3; c++) { const v = px[i * 3 + c], f = B[c], a = v < f ? (f - v) / f : (v - f) / (255 - f || 1); if (a > m) m = a; }
    return m * 255;
  };
  const conta = new Uint32Array(256);
  let nFora = 0;
  for (let i = 0; i < N; i++) if (sil[i] === 0) { conta[Math.min(255, Math.round(longe(cor, i)))]++; nFora++; }
  let ruido = 0;
  for (let soma = 0; ruido < 255 && (soma += conta[ruido]) < nFora * 0.995;) ruido++;
  ruido += 1;
  const RASO = [Math.max(4, ruido), Math.max(22, ruido * 2.2)];
  const fora = new Float32Array(N);
  for (let i = 0; i < N; i++) fora[i] = sil[i] >= 190 ? 1e6 : 0;
  distancia(fora, W, H);

  const px = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    const d = longe(cor, i);
    let m = suave(0.6, 0.95, sil[i] / 255);
    if (m > 0 && fora[i] < banda) m *= Math.max(suave(RASO[0], RASO[1], longe(lisa, i)), suave(banda * 0.5, banda, fora[i]));
    const a = Math.max(m, (d / 255) * suave(ruido * 0.6, ruido * 2.2, d));
    if (a < 1 / 255) continue;
    for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.min(255, Math.max(0, Math.round(B[c] + (cor[i * 3 + c] - B[c]) / a)));
    px[i * 4 + 3] = Math.round(a * 255);
  }
  // o quadro inteiro fica (sem aparar): o nariz está no eixo da foto, e é pelo eixo que ela é centrada no hero
  await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(join(IMG, `${saida}.webp`));
  feito.push(`${n} (${W}×${H}, fundo ${B.join(',')}, ruído ${ruido})`);
}

// DESENHO CHAPADO → CAMINHO EM CURVAS. A imagem é ampliada, alisada e limiarizada antes do potrace, para a borda
// serrilhada do gerador virar curva limpa. O limiar é alto (222 de 255): se o gerador puser um halo cinza em volta da
// figura, ele fica de fora e só o branco chapado vira forma. O caminho sai nas unidades do potrace (o grupo do SVG leva a transformação).
async function emCurvas(n, { saida = 'justica', amplia = 3, limiar = 222, cisco = 220 } = {}) {
  const meta = await sharp(b(n)).metadata();
  const W = meta.width, H = meta.height, w = W * amplia, h = H * amplia;
  // ciscos: pedaços brancos soltos e pequenos (restos do halo) saem antes de ampliar
  const { data: cru } = await sharp(b(n)).removeAlpha().grayscale().raw().toBuffer({ resolveWithObject: true });
  const limpo = Buffer.from(cru), visto = new Uint8Array(W * H), pilha = new Int32Array(W * H);
  let ciscos = 0;
  for (let i = 0; i < W * H; i++) {
    if (visto[i] || cru[i] < limiar) continue;
    let topo = 0, fim = 0;
    pilha[fim++] = i; visto[i] = 1;
    while (topo < fim) {
      const k = pilha[topo++], x = k % W;
      for (const j of [k - W, k + W, x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1]) if (j >= 0 && j < W * H && !visto[j] && cru[j] >= limiar) { visto[j] = 1; pilha[fim++] = j; }
    }
    if (fim < cisco) { for (let q = 0; q < fim; q++) limpo[pilha[q]] = 0; ciscos++; }
  }
  // a mesma figura maciça, sem os cortes de dentro (o trecho fosco da geada usa esta: desfocar os cortes junto
  // deixava a forma cinza e riscada). É tudo o que a tinta de fora não alcança, a partir das bordas do quadro.
  const cheio = Buffer.alloc(W * H, 255);
  {
    let topo = 0, fim = 0;
    const entra = (k) => { if (cheio[k] && limpo[k] < limiar) { cheio[k] = 0; pilha[fim++] = k; } };
    for (let x = 0; x < W; x++) { entra(x); entra((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { entra(y * W); entra(y * W + W - 1); }
    while (topo < fim) {
      const k = pilha[topo++], x = k % W;
      if (k >= W) entra(k - W);
      if (k < W * (H - 1)) entra(k + W);
      if (x > 0) entra(k - 1);
      if (x < W - 1) entra(k + 1);
    }
  }
  // de uma máscara (branco = figura) a um caminho do potrace
  const tmp = join(tmpdir(), `justica-${process.pid}`);
  let t = null;
  // um canal só, venha como vier do sharp
  const umCanal = async (img) => { const { data, info } = await img.toColourspace('b-w').raw().toBuffer({ resolveWithObject: true }); if (info.channels === 1) return data; const um = Buffer.alloc(info.width * info.height); for (let i = 0; i < um.length; i++) um[i] = data[i * info.channels]; return um; };
  const cru3 = (buf) => sharp(buf, { raw: { width: w, height: h, channels: 1 } });
  // fecha: tapa os cortes finos que encostam na borda (a venda, as dobras, o cinto). Engorda a figura e emagrece de
  // volta na mesma medida (desfoque + limiar, nos dois sentidos): o contorno de fora fica onde estava, liso.
  async function traca(mascara, corte, fecha = 0) {
    let data = await umCanal(sharp(mascara, { raw: { width: W, height: H, channels: 1 } }).resize({ width: w, height: h, kernel: 'lanczos3' }).blur(1.4));
    if (fecha) {
      const bin = Buffer.alloc(w * h);
      for (let i = 0; i < w * h; i++) bin[i] = data[i] >= corte ? 255 : 0;
      // (o limiar é feito à mão: no sharp ele roda antes do desfoque, qualquer que seja a ordem das chamadas)
      const gordo = await umCanal(cru3(bin).blur(fecha));
      for (let i = 0; i < w * h; i++) gordo[i] = gordo[i] >= 26 ? 255 : 0;
      data = await umCanal(cru3(gordo).blur(fecha));
      corte = 229;
    }
    // o potrace traça o preto: a figura (branca) vira preta
    const pgm = Buffer.alloc(w * h);
    for (let i = 0; i < w * h; i++) pgm[i] = data[i] >= corte ? 0 : 255;
    writeFileSync(`${tmp}.pgm`, Buffer.concat([Buffer.from(`P5\n${w} ${h}\n255\n`), pgm]));
    execFileSync('potrace', [`${tmp}.pgm`, '-s', '--flat', '-t', '30', '-a', '1.15', '-O', '0.5', '-u', '1', '-o', `${tmp}.svg`]);
    const svg = readFileSync(`${tmp}.svg`, 'utf8');
    rmSync(`${tmp}.pgm`); rmSync(`${tmp}.svg`);
    const d = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1].replace(/\s+/g, ' ').trim()).join(' ');
    t = svg.match(/<g transform="translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+),([-\d.]+)\)"/);
    if (!d || !t) throw new Error('potrace: saída inesperada');
    return d;
  }
  const d = await traca(limpo, limiar);
  // a borda de fora guarda o serrilhado suave do desenho (só o miolo é preenchido), para o traço sair liso
  const maciça = Buffer.alloc(W * H);
  for (let k = 0; k < W * H; k++) maciça[k] = cheio[k] ? 255 : limpo[k];
  const cheia = await traca(maciça, limiar, 16);
  // a transformação que leva as unidades do potrace para os px da imagem original (W × H)
  const sx = +t[3] / amplia, sy = +t[4] / amplia, tx = +t[1] / amplia, ty = +t[2] / amplia;
  // o eixo do corpo (a coluna da túnica, entre 55% e 85% da altura) e a caixa da tinta, em px da imagem
  let sx0 = 0, n0 = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!cheio[y * W + x]) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (y > H * 0.55 && y < H * 0.85) { sx0 += x; n0++; }
  }
  const eixo = +(sx0 / n0).toFixed(1);
  const dados = { w: W, h: H, eixo, tinta: [x0, y0, x1, y1], t: [+sx.toFixed(6), 0, 0, +sy.toFixed(6), +tx.toFixed(3), +ty.toFixed(3)] };
  writeFileSync(join(IMG, `${saida}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><path fill="#fff" transform="matrix(${dados.t.join(' ')})" d="${d}"/></svg>\n`);
  mkdirSync(join(RAIZ, 'src', 'gl'), { recursive: true });
  writeFileSync(join(RAIZ, 'src', 'gl', 'justica.js'),
    `// A silhueta da Justiça em curvas, gerada pelo imagens.mjs a partir de bruto/${n}.png. Não edite à mão.\n// w, h: o quadro do desenho; eixo: o x do meio do corpo; tinta: a caixa do desenho [x0, y0, x1, y1];\n// t: a matriz que leva as unidades dos caminhos para os px do quadro; d: o desenho, com os cortes de dentro;\n// cheia: a mesma figura maciça, sem os cortes (o trecho fosco da geada usa esta).\nexport const JUSTICA = ${JSON.stringify({ ...dados, d, cheia })};\n`);
  feito.push(`${n} → ${saida}.svg (${W}×${H}, ${ciscos} ciscos fora, eixo ${eixo}, tinta ${dados.tinta.join(' ')}, caminhos de ${(d.length / 1024).toFixed(0)} e ${(cheia.length / 1024).toFixed(0)} KB)`);
}

// o retrato: pronto (já recortado) ou de estúdio em fundo liso
if (tem('advogado-pronto')) {
  const m = await sharp(b('advogado-pronto')).metadata();
  if (!m.hasAlpha) throw new Error('advogado-pronto.png precisa de fundo transparente');
  await sharp(b('advogado-pronto')).resize({ width: 1024, height: 1536, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(join(IMG, 'advogado.webp'));
  feito.push(`advogado-pronto (${m.width}×${m.height} → 1024×1536)`);
} else if (tem('advogado')) await semFundo('advogado', { banda: +opc('banda', 4) });
// a foto do escritório (o card "o advogado"): inteira, na largura da foto
if (tem('escritorio')) {
  await sharp(b('escritorio')).webp({ quality: 82, effort: 6 }).toFile(join(IMG, 'escritorio.webp'));
  feito.push('escritorio');
}
const estatua = opc('justica', 'justica');
if (tem(estatua)) await emCurvas(estatua, { limiar: +opc('limiar', 222) });

console.log('pronto:\n  ' + feito.join('\n  '));
