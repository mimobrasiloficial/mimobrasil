// Header: transparente sobre o hero → creme após rolagem (só na home;
// nas páginas internas o header já nasce creme via classe is-scrolled)
(function () {
  const header = document.getElementById('siteHeader');
  if (!header || !document.body.classList.contains('page-inicio')) return;
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
})();

// Favoritar produtos (toggle visual)
document.querySelectorAll('.product__fav').forEach((btn) => {
  btn.addEventListener('click', () => btn.classList.toggle('is-active'));
});

// Botão play do hero (placeholder — sem vídeo real ainda)
document.querySelector('.hero__play')?.addEventListener('click', () => {
  // TODO: substituir por player de vídeo quando o asset estiver disponível
  console.info('Hero: vídeo ainda não configurado.');
});

// ===== Conta e carrinho (persistidos no navegador — modo demonstração) =====
window.MimoAuth = (function () {
  const KEYS = { users: 'mimo_users', session: 'mimo_session', cart: 'mimo_cart', points: 'mimo_points' };
  const DEMO = { name: 'Lia Martins', email: 'lia@mimo.com', senha: 'mimo123' };

  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  const users = () => {
    const list = read(KEYS.users, []);
    if (!list.some((u) => u.email === DEMO.email)) list.push({ ...DEMO });
    return list;
  };

  // Limpeza única: remove o carrinho demo que as versões antigas
  // semeavam automaticamente na conta da Lia
  try {
    if (localStorage.getItem('mimo_cleanup_v1') !== '1') {
      localStorage.setItem('mimo_cleanup_v1', '1');
      const legacy = read('mimo_cart_lia@mimo.com', null);
      const seededDemo =
        Array.isArray(legacy) && legacy.length === 2 &&
        legacy[0]?.name === 'Caixa Mimo Personalizável' &&
        legacy[0]?.msg?.includes('Para: Ana') &&
        legacy[1]?.name === 'Barra Meio Amargo 70%' &&
        legacy[1]?.msg === 'Sem mensagem personalizada';
      if (seededDemo) localStorage.removeItem('mimo_cart_lia@mimo.com');
      localStorage.removeItem('mimo_seeded');
    }
  } catch { /* sem localStorage: ignora */ }

  return {
    user() {
      const email = localStorage.getItem(KEYS.session);
      if (!email) return null;
      return users().find((u) => u.email === email) || null;
    },

    login(email, senha) {
      const found = users().find(
        (u) => u.email === email && u.senha === senha
      );
      if (!found) return null;
      localStorage.setItem(KEYS.session, found.email);
      this.migrateLegacyCart();
      return found;
    },

    register({ name, email, senha }) {
      const list = users();
      if (list.some((u) => u.email === email)) return 'email';
      list.push({ name, email, senha });
      write(KEYS.users, list);
      localStorage.setItem(KEYS.session, email);
      return 'ok';
    },

    logout() {
      // Só encerra a sessão — o carrinho da conta é preservado
      // na chave própria do usuário (mimo_cart_<email>)
      localStorage.removeItem(KEYS.session);
    },

    cartKey() {
      const email = localStorage.getItem(KEYS.session);
      return email ? `${KEYS.cart}_${email}` : null;
    },

    cart() {
      // Sem conta logada, o carrinho é sempre vazio
      const key = this.cartKey();
      return key ? read(key, []) : [];
    },

    saveCart(items) {
      const key = this.cartKey();
      if (key) write(key, items);
    },

    // Migra o antigo carrinho global (mimo_cart) para a conta logada
    migrateLegacyCart() {
      const legacy = read(KEYS.cart, null);
      if (!legacy) return;
      const key = this.cartKey();
      if (key && !read(key, null)) write(key, legacy);
      localStorage.removeItem(KEYS.cart);
    },

    add(item) {
      if (!this.user()) return false;
      const cart = this.cart();
      const found = cart.find(
        (i) => i.name === item.name && i.meta === item.meta && i.msg === item.msg
      );
      if (found) {
        found.qty = (found.qty || 1) + (item.qty || 1);
      } else {
        cart.push({ ...item, qty: item.qty || 1 });
      }
      this.saveCart(cart);
      return true;
    },

    points() {
      const email = localStorage.getItem(KEYS.session);
      if (!email) return 0;
      const map = read(KEYS.points, {});
      return map[email] || 0;
    },

    addPoints(n) {
      const email = localStorage.getItem(KEYS.session);
      if (!email || !n) return;
      const map = read(KEYS.points, {});
      map[email] = (map[email] || 0) + n;
      write(KEYS.points, map);
    },
  };
})();

// Estado da conta refletido no header e nas páginas
(function () {
  const user = window.MimoAuth.user();

  document.querySelectorAll('.header__account').forEach((a) => {
    if (!user) return;
    a.href = 'conta.html';
    const label = a.querySelector('span');
    const first = user.name?.trim().split(/\s+/)[0];
    if (label && first) label.textContent = `Olá, ${first}`;
  });

  // Nome do cliente na página de conta
  const welcome = document.querySelector('.conta__welcome-title');
  if (user && welcome) {
    const first = user.name.trim().split(/\s+/)[0];
    welcome.textContent = welcome.textContent.replace(/Oi, [^.]+/, `Oi, ${first}`);
  }

  // Dados do usuário logado nas páginas de conta, club e checkout
  if (user) {
    const full = user.name.trim();
    const first = full.split(/\s+/)[0];
    const safeName = full.replace(/[<>&]/g, '');
    const safeFirst = first.replace(/[<>&]/g, '');

    const clubWelcome = document.querySelector('.club-area__welcome-title');
    if (clubWelcome) {
      clubWelcome.textContent = clubWelcome.textContent.replace(/Oi, [^.]+/, `Oi, ${safeFirst}`);
    }

    // conta.html — dados pessoais e endereço
    document.querySelectorAll('[data-conta-nome]').forEach((el) => { el.textContent = safeName; });
    document.querySelectorAll('[data-conta-email]').forEach((el) => { el.textContent = user.email; });
    document.querySelectorAll('[data-conta-endereco]').forEach((el) => { el.textContent = `Casa • ${safeName}`; });

    // checkout.html — conta, formulário e confirmação
    const ckSub = [...document.querySelectorAll('.ck-sub')].find((el) => el.textContent.includes('Lia'));
    if (ckSub) ckSub.innerHTML = ckSub.innerHTML.replace(/\bLia\b/g, safeFirst);
    const nomeInput = document.getElementById('ck-nome');
    const emailInput = document.getElementById('ck-email');
    const destInput = document.getElementById('ck-dest');
    if (nomeInput) nomeInput.value = safeName;
    if (emailInput) emailInput.value = user.email;
    if (destInput) destInput.value = safeName;
    document.querySelectorAll('[data-ck-account]').forEach((el) => { el.textContent = `${safeName} · ${user.email}`; });
    document.querySelectorAll('[data-ck-saved]').forEach((el) => { el.textContent = `✓ Casa · ${safeName}`; });
    document.querySelectorAll('[data-ck-dest-line]').forEach((el) => { el.innerHTML = el.innerHTML.replace('Lia Martins', safeName); });
    const doneTitle = document.querySelector('.ck-done-title');
    if (doneTitle) doneTitle.innerHTML = doneTitle.innerHTML.replace('Pronto, Lia', `Pronto, ${safeFirst}`);
    const doneEmail = document.querySelector('.ck-done-email');
    if (doneEmail) doneEmail.textContent = `Enviamos a confirmação para ${user.email}.`;
    document.querySelectorAll('[data-ck-entrega]').forEach((el) => { el.innerHTML = el.innerHTML.replace('Lia Martins', safeName); });

    // Assinatura "Com carinho, Lia" nos mimos criados e itens do resumo
    document.querySelectorAll('.conta__creation-note, .ck-ri-msg').forEach((el) => {
      el.innerHTML = el.innerHTML.replace(/\bLia\b/g, safeFirst);
    });
  }

  // Saldo de Mimos do Club — hidratado da conta logada
  const points = window.MimoAuth.points();
  document.querySelectorAll('.club-saldo__value').forEach((el) => {
    el.textContent = `${points} Mimos`;
  });
  document.querySelectorAll('.club-rewards__saldo').forEach((el) => {
    el.textContent = `Seu saldo: ${points} Mimos`;
  });
  document.querySelectorAll('.conta__club-pill').forEach((el) => {
    el.textContent = `${points} Mimos · Ver meu Club ↗`;
  });

  // Progresso para o próximo benefício (Embalagem especial está
  // desabilitada — os objetivos começam no Cartão de 300 Mimos)
  const CLUB_GOALS = [
    { name: 'o cartão personalizado', cost: 300 },
    { name: 'o produto exclusivo', cost: 450 },
    { name: 'o acesso antecipado', cost: 600 },
  ];
  const nextGoal = CLUB_GOALS.find((g) => points < g.cost);
  const progressTitle = document.querySelector('.club-progress__title');
  if (progressTitle) {
    progressTitle.textContent = nextGoal
      ? `Faltam ${nextGoal.cost - points} Mimos para ${nextGoal.name}.`
      : 'Todos os benefícios do Club desbloqueados.';
  }
  const progressScale = document.querySelector('.club-progress__scale span');
  if (progressScale && nextGoal) {
    progressScale.textContent = `${points} de ${nextGoal.cost} Mimos`;
  }
  const progressFill = document.querySelector('.club-progress__fill');
  const progressBar = document.querySelector('.club-progress__bar');
  if (progressFill && progressBar && nextGoal) {
    const pct = Math.min(100, Math.round((points / nextGoal.cost) * 100));
    progressFill.style.width = `${pct}%`;
    progressBar.setAttribute('aria-valuenow', pct);
  }

  // Área do Club exige conta: manda para o login e volta depois
  if (document.querySelector('.club-area') && !user) {
    location.replace('login.html?next=mimo-club-area.html');
    return;
  }

  // Página de conta exige login
  if (document.querySelector('.conta') && !user) {
    location.replace('login.html?next=conta.html');
    return;
  }

  // Checkout exige conta: manda para o login e volta depois
  if (document.body.classList.contains('page-checkout') && !user) {
    location.replace('login.html?next=checkout.html');
    return;
  }

  // Mimo Club: logado vê convite para a área; deslogado vê o portão de entrada
  const clubGate = document.querySelector('.club-gate');
  if (clubGate) {
    if (user) {
      const first = user.name.trim().split(/\s+/)[0].replace(/[<>&]/g, '');
      clubGate.innerHTML = `
        <img src="assets/img/logo-simbolo.png" alt="Símbolo MIMO" class="club-gate__symbol">
        <span class="club-gate__pill occasion">Você já é do Club</span>
        <h2 class="display club-gate__title">Que bom ter você<br>por aqui, ${first}.</h2>
        <p class="apoio club-gate__text">Seu saldo, seus resgates e suas conquistas estão te esperando.</p>
        <a href="mimo-club-area.html" class="btn btn--primary">
          Ver meu Mimo Club
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </a>`;
    }
  }

  // Botão "Sair" da conta
  const sair = document.getElementById('sairLink');
  sair?.addEventListener('click', (e) => {
    e.preventDefault();
    window.MimoAuth.logout();
    location.href = 'login.html';
  });
})();

// Carrinho lateral (drawer) — itens vêm da conta logada (localStorage)
(function () {
  const cartBtn = document.querySelector('.header__cart');
  if (!cartBtn) return;

  const brl = (v) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  let items = window.MimoAuth.cart();

  const itemHTML = (it, idx) => `
    <div class="cart__item" data-idx="${idx}" data-price="${it.price}">
      <div class="cart__item-top">
        <div class="cart__item-img"><img src="${it.img}" alt="${it.alt}"></div>
        <div class="cart__item-details">
          <p class="cart__item-name">${it.name}</p>
          <p class="cart__item-meta">${it.meta}</p>
          <p class="cart__item-price cart__line-total">1 × ${brl(it.price)}</p>
        </div>
      </div>
      <div class="cart__item-msg">${it.msg}</div>
      <div class="cart__item-foot">
        <div class="cart__qty">
          <button type="button" data-act="dec" aria-label="Diminuir quantidade">−</button>
          <span class="cart__qty-value">${it.qty}</span>
          <button type="button" data-act="inc" aria-label="Aumentar quantidade">+</button>
        </div>
        <button type="button" class="cart__remove">Remover</button>
      </div>
      <hr class="cart__divider">
    </div>`;

  const overlay = document.createElement('div');
  overlay.className = 'cart-overlay';
  overlay.innerHTML = `
    <aside class="cart-drawer" role="dialog" aria-label="Seu carrinho">
      <div class="cart__head">
        <h2 class="cart__title">Seu carrinho (<span class="cart__count">0</span>)</h2>
        <button type="button" class="cart__close" aria-label="Fechar carrinho">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <p class="cart__sub">Tem carinho esperando para chegar.</p>
      <hr class="cart__divider">
      <div class="cart__items"></div>
      <p class="cart__empty" hidden>Seu carrinho está vazio. Que tal montar um Mimo?</p>
      <div class="cart__totals">
        <div class="cart__subtotal">
          <span class="cart__subtotal-label">Subtotal</span>
          <span class="cart__subtotal-value cart__subtotal-val">${brl(0)}</span>
        </div>
        <div class="cart__notes">
          <p>Frete calculado na próxima etapa.</p>
          <p>Embalagem e bilhete incluídos no Mimo personalizado.</p>
        </div>
      </div>
      <div class="cart__club">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/></svg>
        <p>Este pedido rende <strong class="cart__club-points">0</strong> Mimos no seu Club.</p>
      </div>
      <div class="cart__actions">
        <a href="checkout.html" class="btn btn--primary">
          Finalizar compra
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </a>
        <button type="button" class="btn btn--line cart__continue">
          Continuar escolhendo
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>
      </div>
      <p class="cart__fineprint">Sem pressa. O momento é seu.</p>
    </aside>`;
  document.body.appendChild(overlay);

  const drawer = overlay.querySelector('.cart-drawer');
  const itemsEl = overlay.querySelector('.cart__items');
  const emptyEl = overlay.querySelector('.cart__empty');
  const countEl = overlay.querySelector('.cart__count');
  const subtotalEl = overlay.querySelector('.cart__subtotal-val');
  const pointsEl = overlay.querySelector('.cart__club-points');
  const totalsEl = overlay.querySelector('.cart__totals');
  const clubEl = overlay.querySelector('.cart__club');
  const actionsEl = overlay.querySelector('.cart__actions');

  const badgeEls = [...document.querySelectorAll('.header__cart-count')];

  const render = () => {
    itemsEl.innerHTML = items.map(itemHTML).join('');
    refresh();
  };

  const persist = () => window.MimoAuth.saveCart(items);

  const open = () => {
    items = window.MimoAuth.cart();
    render();
    overlay.classList.add('is-open');
    drawer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  };
  const close = () => {
    overlay.classList.remove('is-open');
    drawer.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  cartBtn.addEventListener('click', (e) => {
    e.preventDefault();
    open();
  });
  overlay.querySelector('.cart__close').addEventListener('click', close);
  overlay.querySelector('.cart__continue').addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  const refresh = () => {
    const nodes = [...itemsEl.querySelectorAll('.cart__item')];
    let count = 0;
    let total = 0;
    nodes.forEach((node) => {
      const qty = parseInt(node.querySelector('.cart__qty-value').textContent, 10) || 0;
      const price = parseFloat(node.dataset.price);
      count += qty;
      total += qty * price;
      node.querySelector('.cart__line-total').textContent = `${qty} × ${brl(price)}`;
    });
    countEl.textContent = count;
    subtotalEl.textContent = brl(total);
    pointsEl.textContent = Math.round(total / 2);
    badgeEls.forEach((b) => {
      b.textContent = count;
      b.style.display = count ? '' : 'none';
    });
    const empty = nodes.length === 0;
    emptyEl.hidden = !empty;
    [totalsEl, clubEl, actionsEl].forEach((el) => (el.style.display = empty ? 'none' : ''));
  };

  itemsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const node = btn.closest('.cart__item');
    const idx = parseInt(node.dataset.idx, 10);
    const qtyEl = node.querySelector('.cart__qty-value');
    let qty = parseInt(qtyEl.textContent, 10) || 1;

    if (btn.dataset.act === 'inc') qty += 1;
    if (btn.dataset.act === 'dec') qty = Math.max(0, qty - 1);
    if (btn.classList.contains('cart__remove')) {
      items.splice(idx, 1);
    } else if (qty === 0) {
      items.splice(idx, 1);
    } else {
      items[idx].qty = qty;
    }
    persist();
    render();
  });

  // Finalizar compra exige login — leva para a tela de acesso e volta ao checkout
  overlay.querySelector('.cart__actions a[href="checkout.html"]')?.addEventListener('click', (e) => {
    if (window.MimoAuth.user()) return;
    e.preventDefault();
    location.href = 'login.html?next=checkout.html';
  });

  // API para outras telas (produto, criação) atualizarem o carrinho
  window.MimoCart = {
    open,
    sync() {
      items = window.MimoAuth.cart();
      render();
    },
  };
  document.addEventListener('mimo:cart-changed', window.MimoCart.sync);

  render();
})();

// Loja — filtros de ocasião, categoria e sabor
(function () {
  const catalog = document.querySelector('.catalog');
  if (!catalog) return;

  const products = [...catalog.querySelectorAll('.catalog__grid .store-product')];
  const countEl = catalog.querySelector('.catalog__count');
  const occasionPills = [...document.querySelectorAll('.store__occasions .occasion')];
  const clearBtn = catalog.querySelector('.filters__clear');

  const OCCASION_MAP = {
    'Todos os momentos': 'todos',
    'Amor': 'amor',
    'Amizade': 'amizade',
    'Comemoração': 'comemoracao',
    'Consolo': 'consolo',
    'Conquista': 'conquista',
    'Só vontade de chocolate': 'chocolate',
  };
  const CHECK_MAP = {
    'Caixas personalizáveis': 'personalizadas',
    'Caixas prontas': 'prontas',
    'Barras': 'barras',
    'Bombons': 'bombons',
    'Ao leite': 'leite',
    'Meio amargo / 70%': 'amargo',
    'Branco': 'branco',
    'Frutados': 'frutados',
    'Recheados': 'recheados',
  };

  const state = { occasion: 'todos', cats: new Set(), sabores: new Set() };

  const matches = (el, set, attr) => {
    if (!set.size) return true;
    const vals = (el.dataset[attr] || '').split(' ');
    return vals.some((v) => set.has(v));
  };

  const apply = () => {
    let visible = 0;
    products.forEach((p) => {
      const okOcc =
        state.occasion === 'todos' ||
        (p.dataset.ocasioes || '').split(' ').includes(state.occasion);
      const ok =
        okOcc &&
        matches(p, state.cats, 'categorias') &&
        matches(p, state.sabores, 'sabores');
      p.style.display = ok ? '' : 'none';
      if (ok) visible += 1;
    });
    if (countEl) {
      countEl.textContent = `${visible} Mimo${visible === 1 ? '' : 's'} para você`;
    }
  };

  occasionPills.forEach((pill) => {
    pill.addEventListener('click', (e) => {
      e.preventDefault();
      occasionPills.forEach((x) => x.classList.remove('is-active'));
      pill.classList.add('is-active');
      state.occasion = OCCASION_MAP[pill.textContent.trim()] || 'todos';
      apply();
    });
  });

  catalog.querySelectorAll('.filter-check input[type="checkbox"]').forEach((input) => {
    input.addEventListener('change', () => {
      const label = input.closest('.filter-check').textContent.trim();
      const key = CHECK_MAP[label];
      if (!key) return;
      const groupLabel = input
        .closest('.filters__group')
        .querySelector('.filters__label').textContent.trim();
      const set = groupLabel === 'Categoria' ? state.cats : state.sabores;
      if (input.checked) set.add(key);
      else set.delete(key);
      apply();
    });
  });

  clearBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    catalog.querySelectorAll('.filter-check input').forEach((i) => {
      i.checked = false;
    });
    state.cats.clear();
    state.sabores.clear();
    occasionPills.forEach((x, i) => x.classList.toggle('is-active', i === 0));
    state.occasion = 'todos';
    apply();
  });

  // Links decorativos do painel (organização, preço, ordenar) — evita salto para o topo
  catalog.querySelectorAll('a[href="#"]').forEach((a) => {
    a.addEventListener('click', (e) => e.preventDefault());
  });

  apply();
})();

// Menu mobile (hambúrguer)
(function () {
  const header = document.getElementById('siteHeader');
  const burger = document.querySelector('.header__burger');
  if (!header || !burger) return;

  burger.addEventListener('click', () => {
    const open = header.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (header.classList.contains('is-open') && !header.contains(e.target)) {
      header.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('is-open')) {
      header.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });
})();
