'use strict';

(() => {
  const products = {
    pizza: {
      name: 'Pizza artesanal',
      plural: 'pizzas',
      description: 'Consulte os sabores disponíveis e conte para a equipe o que você procura.',
      image: 'assets/pizza.webp',
      imageAlt: 'Imagem ilustrativa de pizza artesanal',
      search: 'pizza pizzas artesanal artesanais'
    },
    burger: {
      name: 'Burguer artesanal',
      plural: 'burguers',
      description: 'Nosso burguer é preparado na parrilha. Consulte as opções disponíveis.',
      image: 'assets/burger.webp',
      imageAlt: 'Imagem ilustrativa de hambúrguer artesanal',
      search: 'burguer burguers burger burgers hamburguer hamburger hamburgueres parrilha artesanal'
    }
  };
  const keys = { cart: 'terrazzo-consulta-cart-v1', favorites: 'terrazzo-favorites-v1' };
  const maxQuantity = 99;
  let storageAvailable = true;

  function readStored(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      if (!value) return fallback;
      try { return JSON.parse(value); } catch { return fallback; }
    } catch {
      storageAvailable = false;
      return fallback;
    }
  }

  const savedFavorites = readStored(keys.favorites, []);
  const favorites = new Set(Array.isArray(savedFavorites) ? savedFavorites.filter(id => Object.hasOwn(products, id)) : []);
  const savedCart = readStored(keys.cart, []);
  const cart = Array.isArray(savedCart) ? savedCart.slice(0, 100).flatMap(item => {
    if (!item || !Object.hasOwn(products, item.product) || !Number.isInteger(item.quantity)) return [];
    return [{
      product: item.product,
      quantity: Math.max(1, Math.min(maxQuantity, item.quantity)),
      flavor: typeof item.flavor === 'string' ? item.flavor.slice(0, 80) : '',
      note: typeof item.note === 'string' ? item.note.slice(0, 240) : ''
    }];
  }) : [];
  const state = { filter: 'all', favoritesOnly: false, detailProduct: null, detailQuantity: 1 };
  const catalog = document.querySelector('#cardapio');
  const search = document.querySelector('#search-input');
  const clearSearch = document.querySelector('#clear-search');
  const cards = [...document.querySelectorAll('[data-product]')];
  const favoriteButtons = [...document.querySelectorAll('[data-favorite]')];
  const favoriteToggles = [...document.querySelectorAll('[data-favorites-toggle]')];
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const emptyResults = document.querySelector('#empty-results');
  const showAll = document.querySelector('#show-all');
  const resultsTitle = document.querySelector('#results-title');
  const resultsStatus = document.querySelector('#results-status');
  const detailDialog = document.querySelector('#detail-dialog');
  const cartDialog = document.querySelector('#cart-dialog');
  const detailImage = document.querySelector('#detail-image');
  const detailTitle = document.querySelector('#detail-title');
  const detailDescription = document.querySelector('#detail-description');
  const detailFlavor = document.querySelector('#detail-flavor');
  const detailNote = document.querySelector('#detail-note');
  const noteSwitch = document.querySelector('#note-switch');
  const noteField = document.querySelector('#detail-note-field');
  const detailQuantity = document.querySelector('#detail-quantity');
  const detailMinus = document.querySelector('#detail-minus');
  const detailPlus = document.querySelector('#detail-plus');
  const cartItems = document.querySelector('#cart-items');
  const cartEmpty = document.querySelector('#cart-empty');
  const cartFooter = document.querySelector('#cart-footer');
  const storageNote = document.querySelector('#cart-storage-note');
  const copyStatus = document.querySelector('#copy-status');
  const copyManualField = document.querySelector('#copy-manual-field');
  const copyManual = document.querySelector('#copy-manual');
  const toast = document.querySelector('#toast');
  const navItems = [...document.querySelectorAll('[data-nav-item]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const focusOrigins = new WeakMap();
  let toastTimer;

  function writeStored(key, value) {
    if (!storageAvailable) return;
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { storageAvailable = false; updateStorageNote(); }
  }

  function updateStorageNote() {
    storageNote.textContent = storageAvailable
      ? 'Sua lista fica neste aparelho e não é enviada automaticamente.'
      : 'Sua lista fica nesta sessão e não é enviada automaticamente.';
  }

  function normalize(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function setActiveNav(name) {
    navItems.forEach(item => {
      if (item.dataset.navItem === name) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    });
  }

  function syncActiveNav() {
    if (cartDialog.open) { setActiveNav('cart'); return; }
    if (state.favoritesOnly) { setActiveNav('favorites'); return; }
    const bounds = catalog.getBoundingClientRect();
    setActiveNav(bounds.top <= 150 && bounds.bottom > 150 ? 'catalog' : 'home');
  }

  function scrollToCatalog() {
    catalog.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  function renderCatalog() {
    const query = normalize(search.value);
    let visible = 0;
    cards.forEach(card => {
      const id = card.dataset.product;
      const product = products[id];
      const matches = (state.filter === 'all' || state.filter === id)
        && (!state.favoritesOnly || favorites.has(id))
        && (!query || normalize(product.search + ' ' + product.name).includes(query));
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    resultsTitle.textContent = state.favoritesOnly ? 'Seus favoritos' : 'Nossas especialidades';
    resultsStatus.textContent = visible === 1 ? '1 categoria disponível para consulta' : `${visible} categorias disponíveis para consulta`;
    emptyResults.hidden = visible !== 0;
    const emptyTitle = emptyResults.querySelector('strong');
    const emptyDescription = emptyResults.querySelector('p');
    if (state.favoritesOnly && favorites.size === 0 && !query) {
      emptyTitle.textContent = 'Você ainda não tem favoritos';
      emptyDescription.textContent = 'Toque no coração de uma categoria para salvá-la aqui.';
    } else {
      emptyTitle.textContent = 'Nenhuma categoria encontrada';
      emptyDescription.textContent = 'Experimente outra busca ou veja todas as especialidades.';
    }
    clearSearch.hidden = !search.value;
    showAll.hidden = !state.favoritesOnly && state.filter === 'all' && !query;
    filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === state.filter)));
    favoriteButtons.forEach(button => {
      const selected = favorites.has(button.dataset.favorite);
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', `${selected ? 'Remover' : 'Adicionar'} ${products[button.dataset.favorite].plural} ${selected ? 'dos' : 'aos'} favoritos`);
    });
    favoriteToggles.forEach(button => button.setAttribute('aria-pressed', String(state.favoritesOnly)));
  }

  function resetCatalog() {
    state.filter = 'all';
    state.favoritesOnly = false;
    search.value = '';
    renderCatalog();
  }

  document.querySelector('#search-form').addEventListener('submit', event => event.preventDefault());
  search.addEventListener('input', renderCatalog);
  clearSearch.addEventListener('click', () => { search.value = ''; renderCatalog(); search.focus(); });
  filterButtons.forEach(button => button.addEventListener('click', () => { state.filter = button.dataset.filter; renderCatalog(); }));
  favoriteButtons.forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.favorite;
    if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
    writeStored(keys.favorites, [...favorites]);
    renderCatalog();
    if (state.favoritesOnly && !favorites.has(id)) showAll.focus({ preventScroll: true });
  }));
  favoriteToggles.forEach(button => button.addEventListener('click', () => {
    state.favoritesOnly = !state.favoritesOnly;
    state.filter = 'all';
    search.value = '';
    renderCatalog();
    syncActiveNav();
    scrollToCatalog();
  }));
  document.querySelectorAll('[data-reset-catalog], #show-all').forEach(button => button.addEventListener('click', resetCatalog));
  document.querySelectorAll('[data-show-catalog]').forEach(link => link.addEventListener('click', () => { resetCatalog(); setActiveNav('catalog'); }));
  document.querySelector('[data-nav-item="home"]').addEventListener('click', () => setActiveNav('home'));
  window.addEventListener('scroll', syncActiveNav, { passive: true });

  function openDialog(dialog, opener) {
    if (dialog.open) return;
    focusOrigins.set(dialog, opener || document.activeElement);
    dialog.showModal();
    dialog.querySelector('.sheet__close')?.focus({ preventScroll: true });
  }

  [detailDialog, cartDialog].forEach(dialog => {
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      const origin = focusOrigins.get(dialog);
      if (origin?.isConnected) origin.focus({ preventScroll: true });
      syncActiveNav();
    });
  });
  document.querySelector('[data-close-detail]').addEventListener('click', () => detailDialog.close());
  document.querySelectorAll('[data-close-cart]').forEach(button => button.addEventListener('click', () => {
    const shouldBrowse = Boolean(button.closest('#cart-empty'));
    cartDialog.close();
    if (shouldBrowse) { resetCatalog(); scrollToCatalog(); }
  }));

  function updateDetailQuantity() {
    detailQuantity.textContent = String(state.detailQuantity);
    detailMinus.disabled = state.detailQuantity <= 1;
    detailPlus.disabled = state.detailQuantity >= maxQuantity;
  }

  document.querySelectorAll('[data-product-open]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.productOpen;
    const product = products[id];
    if (!product) return;
    state.detailProduct = id;
    state.detailQuantity = 1;
    detailTitle.textContent = product.name;
    detailDescription.textContent = product.description;
    detailImage.src = product.image;
    detailImage.alt = product.imageAlt;
    detailFlavor.value = '';
    detailNote.value = '';
    noteSwitch.checked = false;
    noteSwitch.setAttribute('aria-checked', 'false');
    noteField.hidden = true;
    updateDetailQuantity();
    openDialog(detailDialog, button);
  }));
  detailMinus.addEventListener('click', () => { state.detailQuantity = Math.max(1, state.detailQuantity - 1); updateDetailQuantity(); if (detailMinus.disabled) detailPlus.focus(); });
  detailPlus.addEventListener('click', () => { state.detailQuantity = Math.min(maxQuantity, state.detailQuantity + 1); updateDetailQuantity(); if (detailPlus.disabled) detailMinus.focus(); });
  noteSwitch.addEventListener('change', () => { noteSwitch.setAttribute('aria-checked', String(noteSwitch.checked)); noteField.hidden = !noteSwitch.checked; });

  function updateCartCount() {
    const total = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('[data-cart-count]').forEach(badge => { badge.textContent = total > 99 ? '99+' : String(total); badge.hidden = total === 0; });
    document.querySelectorAll('[data-open-cart]').forEach(button => button.setAttribute('aria-label', `Abrir sacola, ${total} ${total === 1 ? 'item' : 'itens'}`));
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3000);
  }

  document.querySelector('#add-to-cart').addEventListener('click', () => {
    if (!state.detailProduct) return;
    const flavor = detailFlavor.value.trim();
    const note = noteSwitch.checked ? detailNote.value.trim() : '';
    const existing = cart.find(item => item.product === state.detailProduct && item.flavor === flavor && item.note === note);
    if ((!existing || existing.quantity + state.detailQuantity > maxQuantity) && cart.length >= 100) { showToast('A sacola atingiu o limite de itens.'); return; }
    if (existing && existing.quantity + state.detailQuantity <= maxQuantity) existing.quantity += state.detailQuantity;
    else cart.push({ product: state.detailProduct, quantity: state.detailQuantity, flavor, note });
    writeStored(keys.cart, cart);
    updateCartCount();
    detailDialog.close();
    showToast('Adicionado à sacola. Confirme os valores por telefone.');
  });

  function createIcon(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', `#icon-${id}`);
    svg.append(use);
    return svg;
  }

  function quantityButton(label, icon) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quantity__button';
    button.setAttribute('aria-label', label);
    button.append(createIcon(icon));
    return button;
  }

  function renderCart() {
    cartItems.replaceChildren();
    cartEmpty.hidden = cart.length > 0;
    cartItems.hidden = cart.length === 0;
    cartFooter.hidden = cart.length === 0;
    copyStatus.textContent = '';
    copyManualField.hidden = true;
    cart.forEach((item, index) => {
      const product = products[item.product];
      const article = document.createElement('article');
      article.className = 'cart-item';
      const image = document.createElement('img');
      image.src = product.image;
      image.alt = '';
      const body = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = product.name;
      body.append(title);
      if (item.flavor) { const flavor = document.createElement('p'); flavor.textContent = `Sabor: ${item.flavor}`; body.append(flavor); }
      if (item.note) { const note = document.createElement('p'); note.textContent = `Observação: ${item.note}`; body.append(note); }
      const controls = document.createElement('div');
      controls.className = 'cart-item__controls';
      const quantity = document.createElement('div');
      quantity.className = 'quantity';
      quantity.setAttribute('aria-label', `Quantidade de ${product.name}`);
      const minus = quantityButton(`Diminuir quantidade de ${product.name}`, 'minus');
      const amount = document.createElement('span');
      amount.setAttribute('aria-live', 'polite');
      const plus = quantityButton(`Aumentar quantidade de ${product.name}`, 'plus');
      const refresh = () => { amount.textContent = String(item.quantity); minus.disabled = item.quantity <= 1; plus.disabled = item.quantity >= maxQuantity; };
      minus.addEventListener('click', () => { item.quantity = Math.max(1, item.quantity - 1); refresh(); writeStored(keys.cart, cart); updateCartCount(); if (minus.disabled) plus.focus(); });
      plus.addEventListener('click', () => { item.quantity = Math.min(maxQuantity, item.quantity + 1); refresh(); writeStored(keys.cart, cart); updateCartCount(); if (plus.disabled) minus.focus(); });
      refresh();
      quantity.append(minus, amount, plus);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-item__remove';
      remove.textContent = 'Remover';
      remove.setAttribute('aria-label', `Remover ${product.name} da sacola`);
      remove.addEventListener('click', () => {
        cart.splice(index, 1);
        writeStored(keys.cart, cart);
        updateCartCount();
        renderCart();
        (cartItems.querySelector('.cart-item__remove') || cartEmpty.querySelector('button')).focus({ preventScroll: true });
      });
      controls.append(quantity, remove);
      body.append(controls);
      article.append(image, body);
      cartItems.append(article);
    });
    updateStorageNote();
  }

  document.querySelectorAll('[data-open-cart]').forEach(button => button.addEventListener('click', () => { renderCart(); openDialog(cartDialog, button); syncActiveNav(); }));

  document.querySelector('#copy-order').addEventListener('click', async () => {
    const lines = ['Olá! Gostaria de consultar estas opções do Terrazzo:', ''];
    cart.forEach(item => {
      lines.push(`${item.quantity}x ${products[item.product].name}`);
      if (item.flavor) lines.push(`Sabor desejado: ${item.flavor}`);
      if (item.note) lines.push(`Observação: ${item.note}`);
      lines.push('');
    });
    lines.push('Por favor, confirme disponibilidade e valores.');
    const text = lines.join('\n');
    let copied = false;
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); copied = true; } } catch { /* Tenta a alternativa abaixo. */ }
    if (!copied) {
      const fallback = document.createElement('textarea');
      fallback.value = text;
      fallback.setAttribute('readonly', '');
      fallback.style.position = 'fixed';
      fallback.style.opacity = '0';
      cartDialog.append(fallback);
      fallback.select();
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      fallback.remove();
      document.querySelector('#copy-order').focus({ preventScroll: true });
    }
    copyManualField.hidden = copied;
    if (!copied) { copyManual.value = text; copyManual.focus(); copyManual.select(); }
    copyStatus.textContent = copied ? 'Lista copiada. Ligue para confirmar seu pedido.' : 'Não foi possível copiar automaticamente. Copie a lista abaixo.';
  });

  updateStorageNote();
  updateCartCount();
  renderCatalog();
})();
