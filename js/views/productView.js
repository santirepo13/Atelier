import * as productController from '../controllers/productController.js';
import * as cartController from '../controllers/cartController.js';
import { initCatalogSearch } from './catalogSearchView.js';
import { formatCOP } from '../utils/format.js';
import {
  filterAdvancedProducts,
  filterBasicProducts,
  filterTaxonomyProducts,
  getCatalogTaxonomy,
  getActiveAdvancedCriteriaCount,
  normalizeText,
  validatePriceRange,
} from '../utils/productFilters.js';
import {
  getAvailabilityLabel,
  getProductImagePath,
  getProductText,
  isProductAvailable,
} from '../utils/productPresentation.js';

let currentIndex = 0;
const itemWidth = 220;
let allCatalogProducts = [];
let catalogSearchInitialized = false;
let clearCatalogSearchControls = () => {};
let currentTaxonomy = {};

export async function initCarousel() {
  const track = document.getElementById('carousel-track');
  if (!track) return;

  try {
    const products = await productController.getCatalogProducts();
    renderCarousel(products);
    setupCarouselLogic();
    window.dispatchEvent(new Event('products-loaded'));
  } catch (err) {
    console.error('Error loading products:', err);
    track.innerHTML = '<p class="catalog-state">No pudimos cargar los productos.</p>';
  }
}

export const init = initCarousel;

export async function initCatalog() {
  const grid = document.getElementById('catalogoProductos');
  if (!grid) return;

  grid.innerHTML = '<p class="catalog-state" role="status">Cargando artículos...</p>';
  try {
    allCatalogProducts = await productController.getCatalogProducts();
    const initialState = getSearchStateFromUrl(allCatalogProducts);
    currentTaxonomy = initialState.taxonomy;
    if (!catalogSearchInitialized) {
      const searchView = initCatalogSearch({
        products: allCatalogProducts,
        initialState,
        onSearch: applyCatalogSearch,
       onClear: clearCatalogSearch,
      });
      clearCatalogSearchControls = searchView?.clearSearchControls || clearCatalogSearchControls;
      catalogSearchInitialized = true;
      window.addEventListener('popstate', () => {
        const state = getSearchStateFromUrl(allCatalogProducts);
        currentTaxonomy = state.taxonomy;
        restoreSearchControls(state);
        applySearchState(state, false);
      });
    }
    applySearchState(initialState, false);
  } catch (err) {
    renderCatalogError(grid, () => initCatalog());
  }
}

export function renderCarousel(products) {
  const track = document.getElementById('carousel-track');
  if (!track) return;

  track.innerHTML = '';
  (products || []).forEach(product => {
    const item = document.createElement('div');
    item.className = 'carousel-item';
    item.appendChild(createCarouselCard(product));
    track.appendChild(item);
  });
}

export function renderCatalog(products, hasActiveSearch = false) {
  const grid = document.getElementById('catalogoProductos');
  if (!grid) return;

  grid.innerHTML = '';
  if (!products || products.length === 0) {
    const state = document.createElement('div');
    state.className = 'catalog-empty-state';
    state.setAttribute('role', 'status');
    const message = document.createElement('p');
    message.textContent = hasActiveSearch
      ? 'No encontramos artículos que cumplan los criterios seleccionados.'
      : 'No hay artículos disponibles en este momento.';
    state.appendChild(message);
    if (hasActiveSearch) {
      const clearButton = document.createElement('button');
      clearButton.className = 'btn-comprar';
      clearButton.type = 'button';
      clearButton.textContent = 'Limpiar búsqueda';
      clearButton.addEventListener('click', () => clearCatalogSearch());
      state.appendChild(clearButton);
    }
    grid.appendChild(state);
    return;
  }

  products.forEach(product => grid.appendChild(createCatalogCard(product)));
}

function applyCatalogSearch(searchState) {
  applySearchState({ ...searchState, taxonomy: currentTaxonomy }, true);
}

function clearCatalogSearch(mode = 'basic', replaceHistory = false) {
  const updateHistory = replaceHistory ? 'replaceState' : 'pushState';
  const taxonomy = getTaxonomyFromUrl(allCatalogProducts).taxonomy;
  currentTaxonomy = taxonomy;
  window.history[updateHistory]({}, '', buildUrl({ taxonomy }));
  clearCatalogSearchControls(mode);
  applySearchState({ mode: 'basic', taxonomy }, false);
}

function applySearchState(searchState, updateUrl) {
  const taxonomy = searchState.taxonomy || currentTaxonomy;
  const state = { ...searchState, taxonomy };
  currentTaxonomy = taxonomy;
  if (updateUrl) window.history.pushState({}, '', buildUrl(state));

  let filteredProducts = filterTaxonomyProducts(allCatalogProducts, taxonomy);
  if (state.mode === 'advanced') filteredProducts = filterAdvancedProducts(filteredProducts, state.filters);
  if (state.mode === 'basic' && state.term) filteredProducts = filterBasicProducts(filteredProducts, state.field, state.term);
  const hasActiveSearch = hasActiveTaxonomy(taxonomy) || state.mode === 'advanced'
    ? hasActiveTaxonomy(taxonomy) || Boolean(state.filters && Object.values(state.filters).some(value => value !== null && value !== ''))
    : Boolean(state.term);

  renderCatalog(filteredProducts, hasActiveSearch);
  updateResultsSummary(filteredProducts.length, allCatalogProducts.length, hasActiveSearch);
  updateTaxonomyFilterControl(taxonomy);
}

function updateResultsSummary(resultCount, totalCount, hasActiveSearch) {
  const summary = document.getElementById('catalogResultsSummary');
  if (!summary) return;
  summary.textContent = hasActiveSearch
    ? `${resultCount} de ${totalCount} artículos encontrados.`
    : `${totalCount} artículos en el catálogo.`;
}

function getSearchStateFromUrl(products) {
  const taxonomyState = getTaxonomyFromUrl(products);
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  if (mode === 'basic') {
    const field = params.get('field');
    const term = params.get('term')?.trim();
    if (['nombre', 'categoria', 'descripcion'].includes(field) && term) return { mode, field, term, taxonomy: taxonomyState.taxonomy };
    return { mode: 'basic', taxonomy: taxonomyState.taxonomy };
  }
  if (mode === 'advanced') {
    const filters = {
      text: params.get('text') || '',
       category: params.get('searchCategory') || '',
      availability: params.get('availability') || '',
      minPrice: params.get('minPrice'),
      maxPrice: params.get('maxPrice'),
    };
    const categoryValues = new Set(products.map(product => normalizeText(product?.categoria)));
    const priceValues = [filters.minPrice, filters.maxPrice];
    const pricesAreValid = priceValues.every(value => value === null || /^\d+$/.test(value));
    const categoryIsValid = !filters.category || categoryValues.has(normalizeText(filters.category));
    if (['', 'in-stock', 'sold-out'].includes(filters.availability) && pricesAreValid && categoryIsValid
      && !validatePriceRange(filters.minPrice, filters.maxPrice)) {
      if (getActiveAdvancedCriteriaCount(filters) >= 2) {
      return { mode, filters, taxonomy: taxonomyState.taxonomy };
      }
    }
  }
  return { mode: 'basic', taxonomy: taxonomyState.taxonomy };
}

function getTaxonomyFromUrl(products) {
  const params = new URLSearchParams(window.location.search);
  const rawCategory = params.get('category');
  const rawSubcategory = params.get('subcategory');
  if (!rawCategory && !rawSubcategory) return { taxonomy: {} };
  if (!rawCategory && rawSubcategory) {
    return { taxonomy: { category: '__invalid_category__', subcategory: rawSubcategory } };
  }

  const taxonomy = getCatalogTaxonomy(products);
  const categoryEntry = [...taxonomy.keys()].find(value => normalizeText(value) === normalizeText(rawCategory));
  if (!categoryEntry) return { taxonomy: { category: rawCategory || '', subcategory: rawSubcategory || '' } };
  if (!rawSubcategory) return { taxonomy: { category: categoryEntry } };
  const subcategoryEntry = [...taxonomy.get(categoryEntry)].find(value => normalizeText(value) === normalizeText(rawSubcategory));
  return { taxonomy: { category: categoryEntry, subcategory: subcategoryEntry || rawSubcategory } };
}

function buildUrl(searchState) {
  const params = new URLSearchParams();
  const taxonomy = searchState.taxonomy || {};
  if (taxonomy.category) params.set('category', taxonomy.category);
  if (taxonomy.subcategory) params.set('subcategory', taxonomy.subcategory);
  if (!searchState.mode) {
    const query = params.toString();
    return query ? `${window.location.pathname}?${query}` : window.location.pathname;
  }
  params.set('mode', searchState.mode);
  if (searchState.mode === 'basic') {
    params.set('field', searchState.field);
    params.set('term', searchState.term);
  } else {
    const filters = searchState.filters || {};
    if (filters.text) params.set('text', filters.text);
    if (filters.category) params.set('searchCategory', filters.category);
    if (filters.availability) params.set('availability', filters.availability);
    if (filters.minPrice !== null && filters.minPrice !== '') params.set('minPrice', filters.minPrice);
    if (filters.maxPrice !== null && filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice);
  }
  return `${window.location.pathname}?${params.toString()}`;
}

function hasActiveTaxonomy(taxonomy = {}) {
  return Boolean(normalizeText(taxonomy.category) || normalizeText(taxonomy.subcategory));
}

function updateTaxonomyFilterControl(taxonomy) {
  const control = document.getElementById('removeTaxonomyFilter');
  if (!control) return;
  const active = hasActiveTaxonomy(taxonomy);
  control.hidden = !active;
  if (!active || control.dataset.bound) return;
  control.dataset.bound = 'true';
  control.addEventListener('click', () => {
    const state = getSearchStateFromUrl(allCatalogProducts);
    const nextState = { ...state, taxonomy: {} };
    window.history.pushState({}, '', buildUrl(nextState));
    currentTaxonomy = {};
    applySearchState(nextState, false);
  });
}

function restoreSearchControls(state) {
  const feedback = document.getElementById('catalogSearchFeedback');
  const mode = state.mode === 'advanced' ? 'advanced' : 'basic';
  const basicPanel = document.getElementById('basicSearchPanel');
  const advancedPanel = document.getElementById('advancedSearchPanel');
  const basicTab = document.getElementById('basicSearchTab');
  const advancedTab = document.getElementById('advancedSearchTab');
  if (!basicPanel || !advancedPanel || !basicTab || !advancedTab) return;

  if (feedback) {
    feedback.textContent = '';
    feedback.classList.remove('catalog-search__feedback--error');
  }

  basicPanel.hidden = mode === 'advanced';
  advancedPanel.hidden = mode !== 'advanced';
  basicTab.classList.toggle('catalog-search__tab--active', mode === 'basic');
  advancedTab.classList.toggle('catalog-search__tab--active', mode === 'advanced');
  basicTab.setAttribute('aria-selected', String(mode === 'basic'));
  advancedTab.setAttribute('aria-selected', String(mode === 'advanced'));
  basicTab.tabIndex = mode === 'basic' ? 0 : -1;
  advancedTab.tabIndex = mode === 'advanced' ? 0 : -1;
  if (mode === 'basic') {
    document.getElementById('basicSearchField').value = state.field || 'nombre';
    document.getElementById('basicSearchTerm').value = state.term || '';
  } else {
    const filters = state.filters || {};
    document.getElementById('advancedText').value = filters.text || '';
    document.getElementById('advancedCategory').value = filters.category || '';
    document.getElementById('advancedAvailability').value = filters.availability || '';
    document.getElementById('advancedMinPrice').value = filters.minPrice ?? '';
    document.getElementById('advancedMaxPrice').value = filters.maxPrice ?? '';
  }
}

function createProductImage(product, className) {
  const imagePath = getProductImagePath(product.imagen);
  if (!imagePath) return createImageFallback(className);

  const image = document.createElement('img');
  image.className = className;
  image.src = imagePath;
  image.alt = getProductText(product.nombre, 'Artículo artesanal');
  image.addEventListener('error', () => {
    const fallback = createImageFallback(className);
    image.replaceWith(fallback);
  }, { once: true });
  return image;
}

function createImageFallback(className) {
  const fallback = document.createElement('div');
  fallback.className = `${className} product-image-fallback`;
  fallback.setAttribute('role', 'img');
  fallback.setAttribute('aria-label', 'Imagen no disponible');
  fallback.textContent = 'Imagen no disponible';
  return fallback;
}

function createCarouselCard(product) {
  const card = document.createElement('div');
  card.className = 'card';

  card.appendChild(createProductImage(product, 'product-card-image'));

  const title = document.createElement('h3');
  title.textContent = getProductText(product.nombre, 'Artículo sin nombre');
  card.appendChild(title);

  const description = document.createElement('p');
  description.textContent = `${getProductText(product.descripcion, 'Descripción no disponible')} — ${formatCOP(product.precio)}`;
  card.appendChild(description);

  const status = createStatus(product.stock, 'catalog');
  card.appendChild(status);

  const detailLink = document.createElement('a');
  detailLink.className = 'product-detail-link';
  detailLink.href = `articulo.html?id=${encodeURIComponent(product.id)}`;
  detailLink.textContent = 'Ver características';
  card.appendChild(detailLink);

  const addButton = document.createElement('button');
  addButton.className = 'btn-comprar';
  addButton.textContent = 'Agregar';
  addButton.disabled = !isProductAvailable(product.stock);
  card.appendChild(addButton);

  const panel = document.createElement('div');
  panel.className = 'cantidad-panel';
  panel.hidden = true;
  panel.innerHTML = `
    <input type="number" min="1" max="${Number(product.stock) || 1}" value="1" aria-label="Cantidad">
    <button class="btn-ok" type="button">OK</button>
    <button class="btn-cancelar" type="button">Cancelar</button>`;
  card.appendChild(panel);

  setupCarouselCardEvents(card, product);
  return card;
}

function createCatalogCard(product) {
  const card = document.createElement('article');
  card.className = 'catalog-card';

  const media = document.createElement('div');
  media.className = 'catalog-card__image';
  media.appendChild(createProductImage(product, 'catalog-card__image-content'));
  card.appendChild(media);

  const content = document.createElement('div');
  content.className = 'catalog-card__content';

  const title = document.createElement('h2');
  title.textContent = getProductText(product.nombre, 'Artículo sin nombre');
  content.appendChild(title);

  const category = document.createElement('p');
  category.className = 'catalog-card__category';
  category.textContent = getProductText(product.categoria, 'Categoría no disponible');
  if (product.subcategoria) category.textContent += ` · ${product.subcategoria}`;
  content.appendChild(category);

  const description = document.createElement('p');
  description.className = 'catalog-card__description';
  description.textContent = getProductText(product.descripcion, 'Descripción no disponible');
  content.appendChild(description);

  const price = document.createElement('p');
  price.className = 'catalog-card__price';
  price.textContent = formatCOP(product.precio);
  content.appendChild(price);

  content.appendChild(createStatus(product.stock, 'catalog'));

  const actions = document.createElement('div');
  actions.className = 'catalog-card__actions';
  const detailLink = document.createElement('a');
  detailLink.href = `articulo.html?id=${encodeURIComponent(product.id)}`;
  detailLink.textContent = 'Ver características';
  actions.appendChild(detailLink);

  const addButton = document.createElement('button');
  addButton.className = 'btn-comprar';
  addButton.type = 'button';
  addButton.textContent = 'Agregar al carrito';
  addButton.disabled = !isProductAvailable(product.stock);
  actions.appendChild(addButton);
  content.appendChild(actions);
  card.appendChild(content);

  addButton.addEventListener('click', async () => {
    try {
      await cartController.addToCart(product.id, 1);
      window.dispatchEvent(new Event('cart-updated'));
      addButton.textContent = 'Agregado';
      setTimeout(() => { addButton.textContent = 'Agregar al carrito'; }, 1200);
    } catch (err) {
      alert(getCartErrorMessage(err));
    }
  });

  return card;
}

function createStatus(stock, context) {
  const status = document.createElement('span');
  const available = isProductAvailable(stock);
  status.className = `product-status ${available ? 'product-status--available' : 'product-status--sold-out'}`;
  status.textContent = getAvailabilityLabel(stock, context);
  return status;
}

function setupCarouselCardEvents(card, product) {
  const addButton = card.querySelector('.btn-comprar');
  const panel = card.querySelector('.cantidad-panel');
  const input = panel.querySelector('input');
  const confirmButton = panel.querySelector('.btn-ok');
  const cancelButton = panel.querySelector('.btn-cancelar');

  addButton.addEventListener('click', () => {
    panel.hidden = false;
    addButton.hidden = true;
    input.focus();
  });

  cancelButton.addEventListener('click', () => {
    panel.hidden = true;
    addButton.hidden = false;
    input.value = '1';
  });

  confirmButton.addEventListener('click', async () => {
    const max = Number(product.stock);
    const quantity = Math.min(max, Math.max(1, parseInt(input.value, 10) || 1));
    try {
      await cartController.addToCart(product.id, quantity);
      panel.hidden = true;
      addButton.hidden = false;
      input.value = '1';
      window.dispatchEvent(new Event('cart-updated'));
    } catch (err) {
      alert(getCartErrorMessage(err));
    }
  });
}

function renderCatalogError(grid, retry) {
  grid.innerHTML = '';
  const state = document.createElement('div');
  state.className = 'catalog-state';
  state.setAttribute('role', 'alert');
  state.innerHTML = '<p>No pudimos cargar el catálogo. Inténtalo nuevamente.</p>';
  const button = document.createElement('button');
  button.className = 'btn-comprar';
  button.type = 'button';
  button.textContent = 'Reintentar';
  button.addEventListener('click', retry);
  state.appendChild(button);
  grid.appendChild(state);
}

function getCartErrorMessage(error) {
  if (error?.status === 401) return 'Inicia sesión para agregar artículos al carrito.';
  if (error?.status === 409) return error.message;
  return `Error al agregar al carrito: ${error.message}`;
}

function setupCarouselLogic() {
  const dots = document.querySelectorAll('.dot');

  function updateDots(index) {
    dots.forEach((dot, dotIndex) => dot.classList.toggle('active', dotIndex === index));
  }

  window.prev = function () {
    const total = document.querySelectorAll('#carousel-track .carousel-item').length;
    if (total) { currentIndex = (currentIndex - 1 + total) % total; updateCarousel(); }
  };

  window.next = function () {
    const total = document.querySelectorAll('#carousel-track .carousel-item').length;
    if (total) { currentIndex = (currentIndex + 1) % total; updateCarousel(); }
  };

  function updateCarousel() {
    const track = document.getElementById('carousel-track');
    if (track) track.style.transform = `translateX(-${currentIndex * itemWidth}px)`;
    updateDots(currentIndex);
  }

  updateDots(0);
}
