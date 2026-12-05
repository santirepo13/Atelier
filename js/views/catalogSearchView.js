import {
  getActiveAdvancedCriteriaCount,
  getCatalogCategories,
  isValidAdvancedAvailability,
  validatePriceRange,
} from '../utils/productFilters.js';

const BASIC_FIELDS = new Set(['nombre', 'categoria', 'descripcion']);

export function initCatalogSearch({ products, initialState = {}, onSearch, onClear }) {
  const basicForm = document.getElementById('basicSearchForm');
  const advancedForm = document.getElementById('advancedSearchForm');
  const categorySelect = document.getElementById('advancedCategory');
  const basicTab = document.getElementById('basicSearchTab');
  const advancedTab = document.getElementById('advancedSearchTab');
  const basicPanel = document.getElementById('basicSearchPanel');
  const advancedPanel = document.getElementById('advancedSearchPanel');
  const feedback = document.getElementById('catalogSearchFeedback');

  if (!basicForm || !advancedForm || !categorySelect || !basicTab || !advancedTab || !basicPanel || !advancedPanel) return;

  getCatalogCategories(products).forEach(category => {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    categorySelect.appendChild(option);
  });

  setFormState(initialState);
  setMode(initialState.mode === 'advanced' ? 'advanced' : 'basic');

  basicTab.addEventListener('click', () => changeMode('basic'));
  advancedTab.addEventListener('click', () => changeMode('advanced'));
  basicTab.addEventListener('keydown', handleTabKeydown);
  advancedTab.addEventListener('keydown', handleTabKeydown);

  basicForm.addEventListener('submit', event => {
    event.preventDefault();
    const field = document.getElementById('basicSearchField').value;
    const term = document.getElementById('basicSearchTerm').value.trim();
    if (!term) {
      showFeedback('Ingresa un valor para realizar la búsqueda básica.');
      return;
    }
    if (!BASIC_FIELDS.has(field)) return;
    clearFeedback();
    onSearch({ mode: 'basic', field, term });
  });

  advancedForm.addEventListener('submit', event => {
    event.preventDefault();
    const filters = readAdvancedFilters();
    const priceError = validatePriceRange(filters.minPrice, filters.maxPrice);
    if (priceError) {
      showFeedback(priceError);
      return;
    }
    if (!isValidAdvancedAvailability(filters.availability)) return;
    if (getActiveAdvancedCriteriaCount(filters) < 2) {
      showFeedback('La búsqueda avanzada requiere al menos dos criterios.');
      return;
    }
    clearFeedback();
    onSearch({ mode: 'advanced', filters });
  });

  document.querySelectorAll('[data-action="clear-search"]').forEach(button => {
    button.addEventListener('click', () => {
      clearForms();
      clearFeedback();
      setMode('basic');
      onClear();
    });
  });

  function setMode(mode) {
    const isAdvanced = mode === 'advanced';
    basicTab.classList.toggle('catalog-search__tab--active', !isAdvanced);
    advancedTab.classList.toggle('catalog-search__tab--active', isAdvanced);
    basicTab.setAttribute('aria-selected', String(!isAdvanced));
    advancedTab.setAttribute('aria-selected', String(isAdvanced));
    basicTab.tabIndex = isAdvanced ? -1 : 0;
    advancedTab.tabIndex = isAdvanced ? 0 : -1;
    basicPanel.hidden = isAdvanced;
    advancedPanel.hidden = !isAdvanced;
  }

  function changeMode(mode) {
    if ((mode === 'advanced' && advancedPanel.hidden) || (mode === 'basic' && basicPanel.hidden)) {
      clearForms();
      clearFeedback();
      setMode(mode);
      onClear(mode, true);
      return;
    }
    setMode(mode);
  }

  function handleTabKeydown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const mode = event.key === 'ArrowRight' ? 'advanced' : 'basic';
    changeMode(mode);
    document.getElementById(mode === 'advanced' ? 'advancedSearchTab' : 'basicSearchTab').focus();
  }

  function readAdvancedFilters() {
    const valueOrNull = id => {
      const value = document.getElementById(id).value.trim();
      return value === '' ? null : value;
    };

    return {
      text: document.getElementById('advancedText').value.trim(),
      category: categorySelect.value,
      availability: document.getElementById('advancedAvailability').value,
      minPrice: valueOrNull('advancedMinPrice'),
      maxPrice: valueOrNull('advancedMaxPrice'),
    };
  }

  function setFormState(state) {
    if (state.mode === 'basic') {
      document.getElementById('basicSearchField').value = BASIC_FIELDS.has(state.field) ? state.field : 'nombre';
      document.getElementById('basicSearchTerm').value = state.term || '';
    }
    if (state.mode === 'advanced') {
      const filters = state.filters || {};
      document.getElementById('advancedText').value = filters.text || '';
      categorySelect.value = getCatalogCategories(products).includes(filters.category) ? filters.category : '';
      document.getElementById('advancedAvailability').value = isValidAdvancedAvailability(filters.availability) ? filters.availability : '';
      document.getElementById('advancedMinPrice').value = filters.minPrice ?? '';
      document.getElementById('advancedMaxPrice').value = filters.maxPrice ?? '';
    }
  }

  function clearForms() {
    basicForm.reset();
    advancedForm.reset();
  }

  function showFeedback(message) {
    feedback.textContent = message;
    feedback.classList.add('catalog-search__feedback--error');
  }

  function clearFeedback() {
    feedback.textContent = '';
    feedback.classList.remove('catalog-search__feedback--error');
  }

  return {
    clearSearchControls(mode = 'basic') {
      clearForms();
      clearFeedback();
      setMode(mode);
    },
  };
}
