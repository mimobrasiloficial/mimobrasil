// Página de produto: galeria, quantidade, favorito e carrinho
(function () {
  // Galeria: trocar a foto principal ao clicar na miniatura
  const mainImg = document.querySelector('.pdp__main img');
  document.querySelectorAll('.pdp__thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      document.querySelectorAll('.pdp__thumb').forEach((t) => t.classList.remove('is-active'));
      thumb.classList.add('is-active');
      const src = thumb.dataset.full;
      if (mainImg && src) {
        mainImg.src = src;
        const alt = thumb.querySelector('img')?.alt;
        if (alt) mainImg.alt = alt;
      }
    });
  });

  // Quantidade: botões − e +
  const qty = document.querySelector('.pdp__qty');
  if (qty) {
    const value = qty.querySelector('.pdp__qty-value');
    qty.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        let n = parseInt(value.textContent, 10) || 1;
        n = Math.max(1, n + parseInt(btn.dataset.step, 10));
        value.textContent = n;
      });
    });
  }

  // Salvar nos favoritos (toggle visual)
  const save = document.querySelector('.pdp__save');
  save?.addEventListener('click', () => save.classList.toggle('is-active'));

  // Adicionar ao carrinho: exige login e grava o item de verdade
  const cartBtn = document.querySelector('.pdp__cart');
  cartBtn?.addEventListener('click', () => {
    if (!window.MimoAuth?.user()) {
      location.href =
        'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop());
      return;
    }

    const name = document.querySelector('.pdp__title')?.textContent.trim() || 'Produto MIMO';
    const meta = document.querySelector('.pdp__option')?.textContent.trim() || '';
    const priceText = document.querySelector('.pdp__value')?.textContent || '';
    const price =
      parseFloat(priceText.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
    const img = document.querySelector('.pdp__main img')?.getAttribute('src') || '';
    const qty = parseInt(document.querySelector('.pdp__qty-value')?.textContent, 10) || 1;

    window.MimoAuth.add({
      img,
      alt: name,
      name,
      meta,
      price,
      msg: 'Sem mensagem personalizada',
      qty,
    });
    document.dispatchEvent(new Event('mimo:cart-changed'));
    window.MimoCart?.open();

    cartBtn.childNodes[0].textContent = ' Adicionado! ';
    setTimeout(() => {
      cartBtn.childNodes[0].textContent = ' Adicionar ao carrinho ';
    }, 1600);
  });
})();
