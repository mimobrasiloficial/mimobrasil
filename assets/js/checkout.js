// Checkout — navegação entre etapas via hash (#dados, #entrega, #pagamento, #confirmacao)
(function () {
  const steps = ['dados', 'entrega', 'pagamento', 'confirmacao'];
  const panels = document.querySelectorAll('.ck-panel');
  const stepEls = document.querySelectorAll('.ck-step');
  if (!panels.length) return;

  const brl = (v) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const SUBTOTAL = 114.8;
  let frete = 0; // 0 = a calcular
  let freteNome = 'Entrega padrão';

  const resumo = {
    freteNome: document.querySelector('.ck-frete-nome'),
    freteVal: document.querySelector('.ck-frete-val'),
    totalLabel: document.querySelector('.ck-total-label'),
    totalVal: document.querySelector('.ck-total-value'),
    payTotal: document.querySelector('.ck-pay-total'),
  };

  const updateResumo = () => {
    if (!resumo.freteVal) return;
    const calculado = frete > 0;
    resumo.freteNome.textContent = freteNome;
    resumo.freteVal.textContent = calculado ? brl(frete) : 'A calcular';
    const total = SUBTOTAL + frete;
    resumo.totalLabel.textContent = calculado ? 'Total' : 'Subtotal';
    resumo.totalVal.textContent = brl(calculado ? total : SUBTOTAL);
    if (resumo.payTotal) {
      resumo.payTotal.textContent = `Confirmar e pagar ${brl(total)}`;
    }
  };

  // Contagem regressiva de 20s antes de liberar a confirmação do pedido
  const confirmBtn = document.getElementById('ckConfirmBtn');
  const countdownEl = document.getElementById('ckCountdown');
  let countdownTimer = null;

  const PAY_SECONDS = 20;

  const startPayCountdown = () => {
    if (!confirmBtn || !countdownEl) return;
    clearInterval(countdownTimer);
    let left = PAY_SECONDS;
    confirmBtn.disabled = true;
    countdownEl.hidden = false;

    const tick = () => {
      if (left <= 0) {
        clearInterval(countdownTimer);
        countdownTimer = null;
        confirmBtn.disabled = false;
        countdownEl.hidden = true;
        return;
      }
      countdownEl.textContent = `Você poderá confirmar seu pedido em ${left} segundo${left === 1 ? '' : 's'}.`;
      left -= 1;
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
  };

  const goTo = (step) => {
    const idx = steps.indexOf(step);
    if (idx === -1) return;
    const prevPanel = [...panels].find((p) => p.classList.contains('is-active'))?.dataset.panel;
    panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === step));
    stepEls.forEach((el, i) => {
      el.classList.toggle('is-active', i === idx);
      el.classList.toggle('is-done', i < idx);
      const num = el.querySelector('.ck-step-num');
      if (num) num.textContent = i < idx ? '✓' : String(i + 1).padStart(2, '0');
    });
    if (step === 'pagamento') startPayCountdown();
    // Compra concluída: credita Mimos do Club (total ÷ 2, mesma regra
    // do drawer) e esvazia o carrinho — só ao sair do pagamento
    if (step === 'confirmacao' && prevPanel === 'pagamento') {
      const auth = window.MimoAuth;
      const cart = auth?.user?.() ? auth.cart() : [];
      const total = cart.reduce((s, i) => s + (i.qty || 1) * (i.price || 0), 0);
      const points = Math.round(total / 2);
      auth?.saveCart?.([]);
      if (points > 0) auth.addPoints(points);
      document.dispatchEvent(new Event('mimo:cart-changed'));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (location.hash !== `#${step}`) {
      history.replaceState(null, '', `#${step}`);
    }
  };

  const current = () => {
    const h = location.hash.replace('#', '');
    return steps.includes(h) ? h : 'dados';
  };

  // Próximo / anterior
  document.querySelectorAll('[data-next]').forEach((btn) => {
    btn.addEventListener('click', () => goTo(btn.dataset.next));
  });
  document.querySelectorAll('[data-prev]').forEach((btn) => {
    btn.addEventListener('click', () => goTo(btn.dataset.prev));
  });

  // Seleção de entrega
  document.querySelectorAll('.ck-ship-option').forEach((opt) => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.ck-ship-option').forEach((o) => o.classList.remove('is-selected'));
      opt.classList.add('is-selected');
      frete = parseFloat(opt.dataset.frete) || 0;
      freteNome = opt.dataset.freteNome || 'Entrega';
      updateResumo();
    });
  });

  // Abas de pagamento: troca o painel exibido (cartão, Pix ou boleto)
  const payPanels = [...document.querySelectorAll('[data-pay-panel]')];
  document.querySelectorAll('.ck-pay-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const method = tab.dataset.pay;
      document.querySelectorAll('.ck-pay-tab').forEach((t) => {
        t.classList.remove('is-active');
        t.textContent = t.textContent.replace('✓ ', '');
      });
      tab.classList.add('is-active');
      tab.textContent = '✓ ' + tab.textContent;
      payPanels.forEach((p) => {
        p.hidden = p.dataset.payPanel !== method;
      });
    });
  });

  // QR Code Pix demonstrativo: módulos pseudo-aleatórios + padrões de canto
  const qrSvg = document.querySelector('[data-qr]');
  if (qrSvg) {
    const NS = 'http://www.w3.org/2000/svg';
    const inFinder = (x, y) =>
      (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
    for (let y = 0; y < 25; y++) {
      for (let x = 0; x < 25; x++) {
        if (inFinder(x, y)) continue;
        if (Math.random() < 0.42) {
          const rect = document.createElementNS(NS, 'rect');
          rect.setAttribute('x', x + 0.08);
          rect.setAttribute('y', y + 0.08);
          rect.setAttribute('width', 0.84);
          rect.setAttribute('height', 0.84);
          rect.setAttribute('fill', '#2a1a12');
          qrSvg.appendChild(rect);
        }
      }
    }
    // Três quadrados de posição (finder patterns)
    [[0, 0], [17, 0], [0, 17]].forEach(([fx, fy]) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('fill', '#2a1a12');
      [[0, 0, 7, 7], [1, 1, 5, 5], [2, 2, 3, 3]].forEach(([dx, dy, w, h]) => {
        const r = document.createElementNS(NS, 'rect');
        r.setAttribute('x', fx + dx + 0.08);
        r.setAttribute('y', fy + dy + 0.08);
        r.setAttribute('width', w - 0.16);
        r.setAttribute('height', h - 0.16);
        r.setAttribute('fill', w === 3 ? '#ffffff' : '#2a1a12');
        g.appendChild(r);
      });
      qrSvg.appendChild(g);
    });
  }

  // Botão "Copia e cola" do Pix (demonstração)
  document.querySelector('[data-copy]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const code = btn.closest('.ck-pix-copy').querySelector('.ck-pix-code').textContent;
    const done = () => {
      btn.textContent = 'Código copiado!';
      setTimeout(() => (btn.textContent = 'Copia e cola'), 1600);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(done);
    } else {
      done();
    }
  });

  window.addEventListener('hashchange', () => goTo(current()));
  updateResumo();
  goTo(current());
})();
