// A ficha de contato: confere o nome e o telefone ao enviar (o erro aparece no campo e diz como resolver), some com o
// erro quando a pessoa volta a digitar e mostra a confirmação no lugar da ficha.
// O site é estático: aqui o envio é só a confirmação. Para receber de verdade, troque o trecho marcado em "envia".
export function contato(ficha) {
  if (!ficha) return;
  const nome = ficha.querySelector('#f-nome'), fone = ficha.querySelector('#f-fone');
  const ok = ficha.querySelector('.ficha__ok');
  const regras = [
    [nome, () => nome.value.trim().length >= 2],
    [fone, () => fone.value.replace(/\D/g, '').length >= 10],
  ];
  const marca = (campo, erro) => {
    const caixa = campo.closest('.campo'), aviso = caixa.querySelector('.campo__erro');
    caixa.classList.toggle('tem-erro', erro);
    campo.setAttribute('aria-invalid', String(erro));
    if (erro) campo.setAttribute('aria-describedby', aviso.id); else campo.removeAttribute('aria-describedby');
    aviso.hidden = !erro;
  };
  // o campo precisa de um placeholder (vazio) para o CSS saber que foi preenchido
  ficha.querySelectorAll('.campo__entrada').forEach((c) => { if (!c.placeholder) c.placeholder = ' '; });
  regras.forEach(([campo]) => campo.addEventListener('input', () => marca(campo, false)));

  async function envia() {
    // ↓ para receber de verdade, mande os dados daqui para o seu serviço de formulário ou para o WhatsApp
    await new Promise((r) => setTimeout(r, 700));
  }
  ficha.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    let primeiro = null;
    for (const [campo, vale] of regras) {
      const erro = !vale();
      marca(campo, erro);
      if (erro && !primeiro) primeiro = campo;
    }
    if (primeiro) { primeiro.focus(); return; }
    ficha.classList.add('enviando');
    await envia();
    ficha.classList.remove('enviando');
    ficha.classList.add('enviada');
    ok.hidden = false;
    ficha.querySelectorAll('input, textarea, button').forEach((c) => { c.disabled = true; });
  });
}
