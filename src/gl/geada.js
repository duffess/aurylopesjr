// A GEADA: uma forma branca desenhada em WebGL, nítida em cima e cada vez mais fosca para baixo, com grão.
// É a mesma em todo o site: a estátua do hero e o nome do rodapé.
//
// Como funciona:
// - a forma (um caminho em curvas ou um texto) é pintada num canvas 2D no tamanho em que aparece na tela e vira
//   uma textura com mipmaps (as versões menores servem de desfoque barato). São duas formas na mesma textura: no
//   canal vermelho o desenho com os cortes de dentro (a venda, as dobras da estátua), no verde a figura maciça;
// - para cada ponto da tela, o desfoque cresce com a altura (de --g-foco-0 a --g-foco-1). O ponto lê a textura em
//   20 lugares em volta, numa espiral com peso de sino, no nível de mipmap que casa com o tamanho do desfoque.
//   Onde está nítido vale o desenho; conforme desfoca, entra a figura maciça (os cortes desfocados deixariam a
//   forma cinza e riscada: o fosco é uma massa branca lisa);
// - o grão: a espiral gira um ângulo sorteado em cada ponto, e uma leitura solta, sorteada dentro do mesmo sino,
//   entra na mistura: é como o vidro jateado espalha a luz. Onde a forma é chapada (toda branca ou toda vazia) o
//   sorteio dá sempre o mesmo, então o grão só aparece na borda fosca.
// O canvas só redesenha quando algo muda (abertura, ponteiro, rolagem, tamanho da tela).
//
// As medidas vêm de variáveis CSS do elemento dono (--g-*), em "unidades da forma": --g-alt diz quantas unidades
// tem a altura da caixa, e tudo o mais (onde o desfoque começa, o desfoque máximo, onde some) conta a partir do
// topo da caixa, para baixo.
import { JUSTICA } from './justica.js';

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uForma;
uniform vec2 uRes;      // tamanho do canvas, em px do aparelho
uniform vec4 uCaixa;    // a forma na tela: x, y (do topo), largura, altura
uniform float uTexel;   // px da textura por px do aparelho
uniform vec2 uFoco;     // onde a geada começa e onde chega ao máximo (px, do topo)
uniform float uCurva;
uniform float uSigma;   // desfoque máximo (px)
uniform float uBase;    // desfoque somado em tudo (aberturas e trocas)
uniform vec2 uSome;     // onde a forma começa a sumir e onde some (px, do topo)
uniform float uGrao;    // quanto do desfoque vira grão
uniform float uGraoPx;  // tamanho do grão (px)
uniform float uGiro;    // quanto a espiral gira de um ponto para outro (0 = liso, 1 = grão fino)
uniform float uCheia;   // desfoque (px) em que a figura maciça toma o lugar do desenho
uniform float uApaga;   // quanto a forma perde de luz onde a geada pesa
uniform float uAlfa;
uniform vec3 uCor;
uniform vec3 uCorFria;
out vec4 saida;

vec2 sorteio(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
vec2 forma(vec2 px, float lod) {
  vec2 uv = (px - uCaixa.xy) / uCaixa.zw;
  vec2 dentro = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return textureLod(uForma, uv, lod).rg * dentro.x * dentro.y;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float t = pow(smoothstep(uFoco.x, uFoco.y, px.y), uCurva);
  float sigma = uBase + uSigma * t;
  float a;
  if (sigma < 0.4) {
    a = forma(px, 0.0).r;
  } else {
    // o nível do mipmap acompanha o desfoque, com teto: acima dele os blocos da textura apareceriam
    float lod = clamp(log2(sigma * uTexel * 0.55), 0.0, 5.6);
    // a grade do grão é girada: os grãos não se alinham com os pontos da tela
    vec2 h = sorteio(floor(mat2(0.8910, -0.4540, 0.4540, 0.8910) * gl_FragCoord.xy / uGraoPx));
    float giro = h.x * 6.2831853 * uGiro;
    vec2 soma = vec2(0.0);
    float peso = 0.0;
    for (float i = 0.0; i < 20.0; i++) {
      float r = sqrt((i + 0.5) / 20.0) * 2.1;
      float ang = i * 2.39996323 + giro;
      float w = exp(-0.5 * r * r);
      soma += forma(px + vec2(cos(ang), sin(ang)) * r * sigma, lod) * w;
      peso += w;
    }
    soma /= peso;
    float raio = min(sqrt(-2.0 * log(max(h.y, 1e-4))), 2.4);
    vec2 solto = forma(px + vec2(cos(giro * 3.7 + 1.3), sin(giro * 3.7 + 1.3)) * raio * sigma, max(0.0, lod - 1.6));
    vec2 f = mix(soma, solto, uGrao * smoothstep(0.4, 5.0, sigma));
    a = mix(f.r, f.g, smoothstep(0.0, uCheia, sigma));
  }
  a *= (1.0 - uApaga * t) * (1.0 - smoothstep(uSome.x, uSome.y, px.y)) * uAlfa;
  saida = vec4(mix(uCor, uCorFria, t) * a, a);
}`;

const compila = (gl, tipo, fonte) => {
  const s = gl.createShader(tipo);
  gl.shaderSource(s, fonte);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
  return s;
};

/** cor de uma variável CSS em três números de 0 a 1 */
function corDe(el, nome) {
  const sonda = document.createElement('i');
  sonda.style.cssText = `position:absolute;visibility:hidden;color:var(${nome})`;
  el.appendChild(sonda);
  const m = getComputedStyle(sonda).color.match(/[\d.]+/g) || [255, 255, 255];
  sonda.remove();
  return [m[0] / 255, m[1] / 255, m[2] / 255];
}

/** o pintor da estátua: vermelho = o desenho com os cortes, verde = a figura maciça (as duas somadas no canvas) */
export function pintaJustica() {
  const desenho = new Path2D(JUSTICA.d), cheia = new Path2D(JUSTICA.cheia);
  return (x, tw) => {
    const s = tw / JUSTICA.w, [a, , , d, tx, ty] = JUSTICA.t;
    x.setTransform(a * s, 0, 0, d * s, tx * s, ty * s);
    x.fillStyle = '#f00';
    x.fill(desenho);
    x.fillStyle = '#0f0';
    x.fill(cheia);
  };
}

/**
 * @param {HTMLCanvasElement} canvas  cobre a cena inteira (a forma pode desfocar para fora da caixa dela)
 * @param {{ dono: HTMLElement, caixa: HTMLElement, pinta: (x: CanvasRenderingContext2D, tw: number, th: number) => void }} pecas
 *   dono: o elemento com as variáveis --g-* e as cores; caixa: onde a forma fica na tela; pinta: desenha a forma num
 *   canvas 2D de tw × th já preto, com composição "lighter" (vermelho = desenho, verde = figura maciça; texto usa #ff0)
 * @returns a geada, ou null se o navegador não tiver WebGL2
 */
export function criaGeada(canvas, { dono, caixa, pinta }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;

  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compila(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compila(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  } catch (e) {
    console.warn('geada:', e.message);
    return null;
  }
  gl.useProgram(prog);
  const nomes = ['uForma', 'uRes', 'uCaixa', 'uTexel', 'uFoco', 'uCurva', 'uSigma', 'uBase', 'uSome', 'uGrao', 'uGraoPx', 'uGiro', 'uCheia', 'uApaga', 'uAlfa', 'uCor', 'uCorFria'];
  const loc = Object.fromEntries(nomes.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(ap);
  gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.uniform1i(loc.uForma, 0);
  gl.clearColor(0, 0, 0, 0);

  // o que as animações mexem (em unidades da forma, menos alfa e escala):
  // base = desfoque somado em tudo; foco, focoPonteiro e focoRola = quanto a linha do foco sobe (−) ou desce (+)
  const estado = { alfa: 0, base: 0, foco: 0, focoPonteiro: 0, focoRola: 0, x: 0, y: 0, escala: 1 };
  const m = { dpr: 1, k: 1, cx: 0, cy: 0, cw: 1, ch: 1, tw: 0, th: 0, texel: 1, cfg: {}, cor: [1, 1, 1], fria: [1, 1, 1] };
  const TETO = 3072; // maior lado da textura
  const tela = document.createElement('canvas');
  let viva = true, suja = true;

  /** pinta a forma no tamanho em que aparece e sobe como textura */
  function sobe(w, h) {
    const e = Math.min(1, TETO / Math.max(w, h));
    const tw = Math.max(2, Math.round(w * e)), th = Math.max(2, Math.round(h * e));
    if (tw === m.tw && th === m.th && !suja) return;
    tela.width = tw; tela.height = th;
    const x = tela.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, tw, th);
    x.globalCompositeOperation = 'lighter';
    pinta(x, tw, th);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, tela);
    gl.generateMipmap(gl.TEXTURE_2D);
    m.tw = tw; m.th = th; suja = false;
  }

  /** lê a tela: tamanho do canvas, a caixa da forma, as variáveis --g-* e as cores */
  function mede() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    m.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(r.width * m.dpr), H = Math.round(r.height * m.dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const cs = getComputedStyle(dono);
    const n = (nome, padrao) => { const v = parseFloat(cs.getPropertyValue(nome)); return Number.isFinite(v) ? v : padrao; };
    const c = caixa.getBoundingClientRect();
    if (!c.width || !c.height) return;
    m.cx = (c.left - r.left) * m.dpr; m.cy = (c.top - r.top) * m.dpr; m.cw = c.width * m.dpr; m.ch = c.height * m.dpr;
    m.k = m.ch / n('--g-alt', 100); // uma unidade da forma, em px do aparelho
    m.cfg = { foco0: n('--g-foco-0', 40), foco1: n('--g-foco-1', 110), sigma: n('--g-sigma', 12), curva: n('--g-curva', 1.25), some0: n('--g-some-0', 110), some1: n('--g-some-1', 130), grao: n('--g-grao', 0.14), giro: n('--g-giro', 1), cheia: n('--g-cheia', 1), apaga: n('--g-apaga', 0) };
    m.cor = corDe(dono, '--forma');
    m.fria = corDe(dono, '--forma-fria');
    sobe(m.cw, m.ch);
    m.texel = m.tw / m.cw;
    gl.viewport(0, 0, W, H);
  }

  function desenha() {
    if (!viva || !m.tw) return;
    const k = m.k, c = m.cfg;
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (estado.alfa <= 0.001) return;
    const e = estado.escala, w = m.cw * e, h = m.ch * e;
    gl.uniform2f(loc.uRes, canvas.width, canvas.height);
    // a escala cresce a partir do meio da largura e de um terço da altura
    gl.uniform4f(loc.uCaixa, m.cx - (w - m.cw) / 2 + estado.x * k, m.cy - (h - m.ch) * 0.3 + estado.y * k, w, h);
    gl.uniform1f(loc.uTexel, m.texel / e);
    const f = (estado.foco + estado.focoPonteiro + estado.focoRola) * k;
    gl.uniform2f(loc.uFoco, m.cy + c.foco0 * k + f, m.cy + c.foco1 * k + f);
    gl.uniform1f(loc.uCurva, c.curva);
    gl.uniform1f(loc.uSigma, c.sigma * k);
    gl.uniform1f(loc.uBase, estado.base * k);
    gl.uniform2f(loc.uSome, m.cy + c.some0 * k, m.cy + c.some1 * k);
    gl.uniform1f(loc.uGrao, c.grao);
    gl.uniform1f(loc.uGraoPx, Math.max(1, Math.round(m.dpr * 0.75)));
    gl.uniform1f(loc.uGiro, c.giro);
    gl.uniform1f(loc.uCheia, Math.max(0.5, c.cheia * k));
    gl.uniform1f(loc.uApaga, c.apaga);
    gl.uniform1f(loc.uAlfa, estado.alfa);
    gl.uniform3fv(loc.uCor, m.cor);
    gl.uniform3fv(loc.uCorFria, m.fria);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let pedido = 0;
  /** pede um desenho no próximo quadro (junta vários pedidos num só) */
  const pede = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; desenha(); }); };
  /** a forma mudou (outro texto, a fonte chegou): pinta de novo e mede */
  const repinta = () => { suja = true; mede(); };

  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); viva = false; });
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  mede();
  return { estado, mede, desenha, pede, repinta, medidas: m };
}
