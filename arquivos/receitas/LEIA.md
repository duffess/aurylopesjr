# Receitas das imagens da Nóbrega

O site usa só três imagens, e as três foram geradas com os prompts desta pasta (`prompts/`, em inglês, que é como os
geradores de imagem respondem melhor). Servem para refazer uma delas ou para montar a série de outra pessoa. Qualquer
gerador de imagem que aceite texto e uma imagem de referência serve (o do ChatGPT, o Gemini, o Midjourney); nenhum
passo depende de uma conta específica. O site não usa vídeo nem 3D.

**Num escritório de verdade, o melhor material são as suas fotos.** Uma sessão curta com um fotógrafo resolve o site
inteiro: o retrato de braços cruzados em fundo preto e uma foto no escritório. Use estas receitas para a demo, para
testar uma ideia antes de fotografar ou enquanto as fotos não chegam.

## As três imagens

| arquivo | o que é | formato | onde aparece |
|---|---|---|---|
| `advogado` | retrato de frente, braços cruzados, da cabeça ao quadril, em fundo preto liso | 2:3, em pé (1024 × 1536) | o hero: recortado, saindo de dentro da estátua |
| `escritorio` | a mesma pessoa sentada na beira da mesa, no escritório | 3:2, deitado (1536 × 1024) | o card "o advogado" |
| `justica` | a estátua da Justiça em desenho chapado, branco sobre preto | 2:3, em pé (1024 × 1536) | a forma do hero (vira curvas, não é usada como foto) |

## Ordem

1. **O retrato** (`advogado.txt`). É a referência das outras fotos da pessoa.
2. **O escritório** (`escritorio.txt`), com o retrato anexado como imagem de referência: é ele que mantém a mesma
   pessoa, o mesmo terno e a mesma barba.
3. **A estátua** (`justica.txt`), só se você quiser outro desenho. A da demo já vem pronta em `src/gl/justica.js` e
   `public/img/justica.svg` e serve para qualquer advogado.
4. **Converter**: salve cada imagem em `arquivos/fonte/bruto/` com o nome da tabela (`advogado.png`,
   `escritorio.png`, `justica.png`). Da raiz do projeto, rode uma vez `npm install -D -E sharp@0.35.5` e depois
   `node arquivos/fonte/imagens.mjs`. Ele refaz só o que encontrar em `bruto/` e grava em `public/img/` (e em
   `src/gl/justica.js`, no caso da estátua) com os nomes que o site já usa.

## O retrato: o que não muda

Ele fica no centro exato da primeira tela, por cima do título, e o pé da foto some no fosco. Por isso:

- **de frente, com o nariz no eixo da foto** (é pelo eixo que o site centra a pessoa), ombros nivelados;
- **da cabeça ao quadril**, com os dois cotovelos inteiros dentro do quadro e uma faixa vazia de cada lado;
- **braços cruzados**: é a pose que fecha a forma e deixa o título encostar dos dois lados;
- **fundo preto liso e luz de recorte por trás** (um fio de luz no cabelo, nos ombros e nas mangas): terno escuro em
  fundo preto, sem essa luz, some na hora de recortar;
- roupa escura. Camisa clara e gravata aparecem bem; estampa forte briga com a estátua.

O site precisa do retrato **sem fundo**. Há três caminhos, do mais simples ao mais trabalhoso:

1. **Você já tem o retrato recortado** (PNG com fundo transparente, feito no Photoshop, no Canva, no remove.bg ou no
   "Remover fundo" do Mac): salve como `arquivos/fonte/bruto/advogado-pronto.png` e rode o `imagens.mjs`. Ele só
   converte e põe no quadro de 1024 × 1536. Confira antes que a pessoa está centrada no quadro.
2. **Foto de estúdio em fundo preto, num Mac**: salve como `advogado.png`. O `imagens.mjs` recorta com o próprio
   sistema (`recorta.swift`) e tira o fundo pela cor, sem deixar anel escuro em volta do cabelo.
3. **Foto de estúdio em fundo preto, em outro sistema**: salve a foto como `advogado.png` e um recorte dela, feito em
   qualquer removedor de fundo, como `advogado-recorte.png`. O script usa o recorte como silhueta e a foto para
   limpar a borda.

Depois de trocar o retrato, olhe o hero no computador e no celular: a cabeça dele fica abaixo da cabeça da estátua,
os ombros cobrem o começo das duas palavras do título e o pé da foto some no fosco. Se a pessoa ficou grande ou
pequena, ajuste `--f-alt` em `src/styles/hero.css` (a altura da foto; há um valor para o computador e outro para o
celular).

## A estátua: o que não muda

- **desenho chapado de duas cores**: branco puro sobre preto puro, sem cinza, sem sombra, sem contorno em volta;
- **de frente, com o corpo no eixo do quadro**, e tudo o que ela segura **acima dos ombros** (a espada de um lado, a
  balança do outro): do peito para baixo só a túnica, uma coluna larga. As laterais ficam livres para o título, e o
  pé da figura é o que vira fosco;
- os cortes de dentro (a venda, as dobras, o cinto) são linhas pretas finas: o site usa o desenho com os cortes onde
  está nítido e a figura maciça onde está fosco.

O `imagens.mjs` transforma o PNG em curvas com o `potrace` (no Mac: `brew install potrace`; no Linux:
`apt install potrace`). Os geradores costumam pôr um halo cinza em volta da figura: o limiar alto do script (222 de
255) deixa só o branco. Se sobrar sujeira, suba o limiar (`node arquivos/fonte/imagens.mjs limiar=235`).

Outro símbolo no lugar da estátua (uma balança sozinha, uma coluna, um martelo, as iniciais): vale a mesma receita,
desde que seja uma forma alta, branca sobre preto, com o que interessa no terço de cima. As medidas dela no hero
ficam em `src/styles/hero.css` (`--j-alt`, `--j-topo` e as variáveis `--g-*`); o guia do projeto explica cada uma.

## O escritório: o que não muda

- deitada (3:2), **a pessoa no terço direito**, do joelho para cima;
- **o terço de baixo escuro e sem nada importante**: o nome, a frase, os números e o botão ficam por cima dele, num
  fosco feito da própria foto;
- luz do lugar (janela e abajur), sem cara de estúdio. No tema padrão a foto aparece em preto e branco.

## Custo

Três imagens num gerador comum saem em alguns minutos. Fotografando, o retrato pede fundo preto e duas luzes de
recorte; o resto é luz de janela.
