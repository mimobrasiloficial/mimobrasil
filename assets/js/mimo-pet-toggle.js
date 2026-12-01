// Mimo (pet) — botão liga/desliga, convite da primeira vez e reações do site.
// O pet em si vive em pet-mimo.js (não editar). Este arquivo só o carrega quando
// a pessoa liga o Mimo, então quem não quer o pet não baixa nem executa nada dele.
(function () {
  'use strict';

  var script = document.currentScript;
  var PET_SRC = script && script.src ? new URL('pet-mimo.js', script.src).href : 'assets/js/pet-mimo.js';
  var SHOWCASE = 'conheca-o-mimo.html';
  var K_ATIVO = 'mimo_pet_ativo';          // '1' = ligado, '0' = desligado
  var K_VISTO = 'mimo_pet_apresentado';    // '1' = já mostramos o convite

  var root = document.documentElement;

  function lerStore(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function gravarStore(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* modo privado: segue sem guardar */ } }

  var ativo = lerStore(K_ATIVO) === '1';
  var carregando = false;

  // ---------- Botão ----------
  var ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M8.5 9.5C7 6 7 3.5 8.5 3c1.5-.5 2.5 2.5 2.5 6.5"/>' +
    '<path d="M15.5 9.5C17 6 17 3.5 15.5 3c-1.5-.5-2.5 2.5-2.5 6.5"/>' +
    '<path d="M12 21c-4 0-6.5-2.3-6.5-5.4C5.5 12 8.2 9.5 12 9.5s6.5 2.5 6.5 6.1C18.5 18.7 16 21 12 21Z"/>' +
    '<path d="M10 15v.01M14 15v.01"/></svg>';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mimo-pet-toggle';
  btn.innerHTML = ICON + '<span class="mimo-pet-toggle__label"></span>';
  var label = btn.querySelector('.mimo-pet-toggle__label');

  function pintarBotao() {
    btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    label.textContent = ativo ? 'Desligar o Mimo' : 'Ligar o Mimo';
    btn.setAttribute('aria-label', ativo ? 'Desligar o Mimo, o coelhinho da MIMO' : 'Ligar o Mimo, o coelhinho da MIMO');
  }

  // ---------- Carregar / mostrar / esconder o pet ----------
  function carregarPet() {
    if (window.PetMimo || document.getElementById('pet-mimo') || carregando) return;
    carregando = true;
    var s = document.createElement('script');
    s.src = PET_SRC;
    s.onload = function () { carregando = false; };
    s.onerror = function () { carregando = false; definir(false); };
    document.body.appendChild(s);
  }

  function definir(valor) {
    ativo = !!valor;
    root.classList.toggle('mimo-pet-off', !ativo);
    gravarStore(K_ATIVO, ativo ? '1' : '0');
    pintarBotao();
    if (ativo) carregarPet();
  }

  // ---------- Convite da primeira vez ----------
  var modal = null;
  var foco = null;

  function montarModal() {
    modal = document.createElement('div');
    modal.className = 'mimo-pet-modal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="mimo-pet-modal__box" role="dialog" aria-modal="true" aria-labelledby="mimoPetTitulo" aria-describedby="mimoPetTexto">' +
      '<p class="chamada">Um novo amigo</p>' +
      '<h2 class="mimo-pet-modal__title" id="mimoPetTitulo">Quer conhecer o Mimo melhor?</h2>' +
      '<p class="mimo-pet-modal__text" id="mimoPetTexto">Ele é o coelhinho que mora aqui na MIMO. Preparamos uma página para você saber quem ele é e o que ele sabe fazer.</p>' +
      '<div class="mimo-pet-modal__actions">' +
      '<button type="button" class="btn btn--primary" data-acao="sim">Sim, quero conhecer</button>' +
      '<button type="button" class="btn btn--ghost" data-acao="nao">Agora não</button>' +
      '</div></div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      var acao = e.target.closest && e.target.closest('[data-acao]');
      if (acao) { fechar(acao.getAttribute('data-acao') === 'sim'); return; }
      if (e.target === modal) fechar(false);
    });
    modal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); fechar(false); return; }
      if (e.key !== 'Tab') return;
      var itens = modal.querySelectorAll('button');
      var primeiro = itens[0], ultimo = itens[itens.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });
  }

  function abrirConvite() {
    if (!modal) montarModal();
    foco = document.activeElement;
    modal.hidden = false;
    modal.querySelector('[data-acao="sim"]').focus();
  }

  function fechar(conhecer) {
    modal.hidden = true;
    gravarStore(K_VISTO, '1');
    definir(true);                       // ligar o Mimo nos dois casos
    if (conhecer) { location.href = SHOWCASE; return; }
    if (foco && foco.focus) foco.focus();
  }

  btn.addEventListener('click', function () {
    if (ativo) { definir(false); return; }
    if (lerStore(K_VISTO) !== '1') { abrirConvite(); return; }
    definir(true);
  });

  // ---------- Reações a eventos do site ----------
  function reagir(nome) {
    if (ativo && window.PetMimo && window.PetMimo[nome]) window.PetMimo[nome]();
  }

  // Item adicionado ao carrinho ou compra concluída (os dois disparam este evento)
  document.addEventListener('mimo:cart-changed', function () { reagir('feliz'); });

  // Remover item do carrinho
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.cart__remove')) reagir('bravo');
  });

  // Erro em login/cadastro: o site mostra a mensagem em .auth__error
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('.auth__form .btn--primary'))) return;
    setTimeout(function () {
      if (document.querySelector('.auth__error:not([hidden])')) reagir('bravo');
    }, 0);
  });

  // ---------- Início ----------
  document.body.appendChild(btn);
  root.classList.toggle('mimo-pet-off', !ativo);
  pintarBotao();
  if (ativo) carregarPet();
})();
