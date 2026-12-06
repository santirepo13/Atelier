const CATALOG_PATH = 'catalogo.html';

export function renderProductNavigation({ desktopContainer, mobileContainer, products }) {
  const tree = buildTaxonomyTree(products);
  if (tree.length === 0) {
    renderProductNavigationState(
      { desktopContainer, mobileContainer },
      'No pudimos cargar las categorías.',
      'alert',
    );
    return;
  }
  renderDesktopNavigation(desktopContainer, tree);
  renderMobileNavigation(mobileContainer, tree);
}

export function renderProductNavigationState({ desktopContainer, mobileContainer }, message, role = 'status') {
  [desktopContainer, mobileContainer].forEach(container => {
    if (!container) return;
    container.replaceChildren();
    const state = document.createElement('span');
    state.className = 'product-navigation-state';
    state.setAttribute('role', role);
    state.textContent = message;
    container.appendChild(state);
  });
}

function buildTaxonomyTree(products) {
  const categories = new Map();
  (products || []).forEach(product => {
    const category = String(product?.categoria ?? '').trim();
    const subcategory = String(product?.subcategoria ?? '').trim();
    if (!category || !subcategory) return;
    if (!categories.has(category)) categories.set(category, new Set());
    categories.get(category).add(subcategory);
  });

  return [...categories.entries()]
    .sort(([first], [second]) => first.localeCompare(second, 'es'))
    .map(([category, subcategories]) => ({
      category,
      subcategories: [...subcategories].sort((first, second) => first.localeCompare(second, 'es')),
    }));
}

function createCatalogLink(text, category, subcategory) {
  const link = document.createElement('a');
  link.className = 'product-nav-link';
  link.href = buildCatalogUrl(category, subcategory);
  link.textContent = text;
  if (isCurrentTaxonomy(category, subcategory)) link.setAttribute('aria-current', 'page');
  return link;
}

function buildCatalogUrl(category, subcategory) {
  const params = new URLSearchParams();
  params.set('category', category);
  if (subcategory) params.set('subcategory', subcategory);
  return `${CATALOG_PATH}?${params.toString()}`;
}

function isCurrentTaxonomy(category, subcategory) {
  const params = new URLSearchParams(window.location.search);
  return normalize(params.get('category')) === normalize(category)
    && normalize(params.get('subcategory')) === normalize(subcategory || '');
}

function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

function renderDesktopNavigation(container, tree) {
  if (!container) return;
  container.replaceChildren();
  const list = document.createElement('ul');
  list.className = 'product-navigation-list';

  tree.forEach(({ category, subcategories }) => {
    const item = document.createElement('li');
    item.className = 'product-nav-category';

    const row = document.createElement('div');
    row.className = 'product-nav-category-row';
    row.appendChild(createCatalogLink(category, category));

    const expandButton = createExpandButton(`desktop-${slugify(category)}`);
    row.appendChild(expandButton);
    item.appendChild(row);

    const submenu = document.createElement('ul');
    submenu.id = expandButton.getAttribute('aria-controls');
    submenu.className = 'product-nav-submenu';
    submenu.hidden = true;
    subcategories.forEach(subcategory => {
      const subitem = document.createElement('li');
      subitem.appendChild(createCatalogLink(subcategory, category, subcategory));
      submenu.appendChild(subitem);
    });
    item.appendChild(submenu);
    setupExpandButton(expandButton, submenu);
    list.appendChild(item);
  });

  container.appendChild(list);
}

function renderMobileNavigation(container, tree) {
  if (!container) return;
  container.replaceChildren();
  const list = document.createElement('ul');
  list.className = 'submenu product-navigation-mobile-list';
  list.hidden = true;

  tree.forEach(({ category, subcategories }) => {
    const item = document.createElement('li');
    item.className = 'product-nav-category';
    const row = document.createElement('div');
    row.className = 'product-nav-category-row';
    row.appendChild(createCatalogLink(category, category));

    const expandButton = createExpandButton(`mobile-${slugify(category)}`);
    row.appendChild(expandButton);
    item.appendChild(row);

    const submenu = document.createElement('ul');
    submenu.id = expandButton.getAttribute('aria-controls');
    submenu.className = 'submenu product-nav-submenu';
    submenu.hidden = true;
    subcategories.forEach(subcategory => {
      const subitem = document.createElement('li');
      subitem.appendChild(createCatalogLink(subcategory, category, subcategory));
      submenu.appendChild(subitem);
    });
    item.appendChild(submenu);
    setupExpandButton(expandButton, submenu);
    list.appendChild(item);
  });

  const rootButton = container.closest('.product-nav-mobile')?.querySelector('.product-nav-root-toggle');
  if (rootButton) {
    rootButton.setAttribute('aria-controls', list.id || 'mobileProductSubmenu');
    list.id = rootButton.getAttribute('aria-controls');
    rootButton.addEventListener('click', () => toggleDisclosure(rootButton, list));
  }
  container.appendChild(list);
}

function createExpandButton(id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'product-nav-expand';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', `${id}-submenu`);
  button.setAttribute('aria-label', 'Mostrar subcategorías');
  button.textContent = '▼';
  return button;
}

function setupExpandButton(button, submenu) {
  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    toggleDisclosure(button, submenu);
  });
}

function toggleDisclosure(button, panel) {
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!expanded));
  button.setAttribute('aria-label', expanded ? 'Mostrar subcategorías' : 'Ocultar subcategorías');
  panel.hidden = expanded;
  panel.classList.toggle('active', !expanded);
}

function slugify(value) {
  return normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function setupProductNavigationControls() {
  const desktopMenu = document.querySelector('[data-product-navigation="desktop"]');
  const desktopButton = desktopMenu?.querySelector('.product-nav-root-toggle');
  const desktopPanel = desktopMenu?.querySelector('.product-navigation-dropdown');
  desktopButton?.addEventListener('click', () => {
    if (!desktopPanel) return;
    const expanded = desktopButton.getAttribute('aria-expanded') === 'true';
    desktopButton.setAttribute('aria-expanded', String(!expanded));
    desktopPanel.hidden = expanded;
    desktopPanel.classList.toggle('is-open', !expanded);
  });

  document.addEventListener('click', event => {
    if (desktopMenu && !desktopMenu.contains(event.target) && desktopPanel) {
      desktopButton?.setAttribute('aria-expanded', 'false');
      desktopPanel.hidden = true;
      desktopPanel.classList.remove('is-open');
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    desktopButton?.setAttribute('aria-expanded', 'false');
    if (desktopPanel) {
      desktopPanel.hidden = true;
      desktopPanel.classList.remove('is-open');
    }
    desktopButton?.focus();
  });
}
