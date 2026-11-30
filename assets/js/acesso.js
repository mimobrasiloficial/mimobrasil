// Telas de acesso: login e cadastro (contas ficam no localStorage do navegador)
(function () {
  const nextParam = () => {
    const next = new URLSearchParams(location.search).get('next');
    return next && /^[\w-]+\.html([#?].*)?$/.test(next) ? next : 'conta.html';
  };

  const addError = (btn) => {
    const p = document.createElement('p');
    p.className = 'auth__error';
    p.hidden = true;
    btn.insertAdjacentElement('beforebegin', p);
    return p;
  };

  const bindEnter = (inputs, btn) => {
    inputs.forEach((input) => {
      input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          btn.click();
        }
      });
    });
  };

  // ---------- LOGIN ----------
  const emailEl = document.getElementById('loginEmail');
  const senhaEl = document.getElementById('loginSenha');
  if (emailEl && senhaEl) {
    const btn = document.querySelector('.auth__form .btn--primary');
    const err = addError(btn);
    bindEnter([emailEl, senhaEl], btn);

    btn.addEventListener('click', () => {
      err.hidden = true;
      const email = emailEl.value.trim().toLowerCase();
      const user = window.MimoAuth.login(email, senhaEl.value);
      if (!user) {
        err.textContent = 'E-mail ou senha não conferem. Tente de novo.';
        err.hidden = false;
        return;
      }
      location.href = nextParam();
    });
    return;
  }

  // ---------- CADASTRO ----------
  const nomeEl = document.getElementById('cadNome');
  const cadEmailEl = document.getElementById('cadEmail');
  const cadSenhaEl = document.getElementById('cadSenha');
  const cadSenha2El = document.getElementById('cadSenha2');
  const termosEl = document.querySelector('input[name="termos"]');
  if (!nomeEl || !cadEmailEl || !cadSenhaEl) return;

  const btn = document.querySelector('.auth__form .btn--primary');
  const err = addError(btn);
  const inputs = [nomeEl, cadEmailEl, cadSenhaEl, cadSenha2El];
  bindEnter(inputs, btn);

  const fail = (msg) => {
    err.textContent = msg;
    err.hidden = false;
  };

  btn.addEventListener('click', () => {
    err.hidden = true;

    const nome = nomeEl.value.trim();
    const email = cadEmailEl.value.trim().toLowerCase();
    const senha = cadSenhaEl.value;
    const senha2 = cadSenha2El?.value || '';

    if (nome.length < 2) return fail('Conte seu nome para a gente te chamar direito.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Esse e-mail não parece válido. Confira, por favor.');
    if (senha.length < 8) return fail('A senha precisa de pelo menos 8 caracteres.');
    if (senha !== senha2) return fail('As senhas não são iguais. Digite a mesma nos dois campos.');
    if (termosEl && !termosEl.checked) return fail('Precisamos que você aceite os Termos para criar a conta.');

    const result = window.MimoAuth.register({ name: nome, email, senha });
    if (result === 'email') {
      return fail('Esse e-mail já tem conta por aqui. Que tal entrar?');
    }
    location.href = nextParam();
  });
})();
