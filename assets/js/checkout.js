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

  const goTo = (step) => {
    const idx = steps.indexOf(step);
    if (idx === -1) return;
    panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === step));
    stepEls.forEach((el, i) => {
      el.classList.toggle('is-active', i === idx);
      el.classList.toggle('is-done', i < idx);
      const num = el.querySelector('.ck-step-num');
      if (num) num.textContent = i < idx ? '✓' : String(i + 1).padStart(2, '0');
    });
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

  // Abas de pagamento (visual)
  document.querySelectorAll('.ck-pay-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ck-pay-tab').forEach((t) => {
        t.classList.remove('is-active');
        t.textContent = t.textContent.replace('✓ ', '');
      });
      tab.classList.add('is-active');
      tab.textContent = '✓ ' + tab.textContent;
    });
  });

  window.addEventListener('hashchange', () => goTo(current()));
  updateResumo();
  goTo(current());
})();
