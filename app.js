'use strict';

(() => {
  const search = document.querySelector('#search-input');
  const clear = document.querySelector('#clear-search');
  const cards = [...document.querySelectorAll('[data-product]')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const favorites = new Set();
  let filter = 'all';
  let favoritesOnly = false;
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function render() {
    let count = 0;
    cards.forEach(card => {
      const id = card.dataset.product;
      const visible = (filter === 'all' || filter === id) && (!favoritesOnly || favorites.has(id)) && normalize(card.textContent + ' ' + id).includes(normalize(search.value.trim()));
      card.hidden = !visible;
      if (visible) count++;
    });
    document.querySelector('#empty-results').hidden = count > 0;
    document.querySelector('#results-status').textContent = `${count} ${count === 1 ? 'categoria disponível' : 'categorias disponíveis'} para consulta`;
    document.querySelector('#results-title').textContent = favoritesOnly ? 'Seus favoritos' : 'Nossas especialidades';
    document.querySelector('#show-all').hidden = filter === 'all' && !favoritesOnly && !search.value;
    clear.hidden = !search.value;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
    document.querySelectorAll('[data-favorites-toggle]').forEach(button => button.setAttribute('aria-pressed', String(favoritesOnly)));
    document.querySelectorAll('[data-favorite]').forEach(button => button.setAttribute('aria-pressed', String(favorites.has(button.dataset.favorite))));
  }
  function reset() { filter = 'all'; favoritesOnly = false; search.value = ''; render(); }
  filters.forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; favoritesOnly = false; render(); }));
  document.querySelectorAll('[data-favorite]').forEach(button => button.addEventListener('click', () => { const id = button.dataset.favorite; favorites.has(id) ? favorites.delete(id) : favorites.add(id); render(); }));
  document.querySelectorAll('[data-favorites-toggle]').forEach(button => button.addEventListener('click', () => { favoritesOnly = !favoritesOnly; filter = 'all'; render(); document.querySelector('#cardapio').scrollIntoView(); }));
  document.querySelectorAll('[data-reset-catalog], #show-all').forEach(button => button.addEventListener('click', reset));
  document.querySelectorAll('[data-show-catalog]').forEach(button => button.addEventListener('click', reset));
  search.addEventListener('input', render);
  clear.addEventListener('click', () => { search.value = ''; render(); search.focus(); });
  document.querySelector('#search-form').addEventListener('submit', event => event.preventDefault());
  render();
})();
