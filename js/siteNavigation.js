import * as productController from './controllers/productController.js';
import {
  renderProductNavigation,
  renderProductNavigationState,
  setupProductNavigationControls,
} from './components/productNavigation.js';

export async function initSiteNavigation() {
  const desktopContainer = document.querySelector('[data-product-navigation="desktop"] [data-product-navigation-items]');
  const mobileContainer = document.querySelector('[data-product-navigation="mobile"] [data-product-navigation-items]');
  if (!desktopContainer && !mobileContainer) return;

  setupProductNavigationControls();
  initSidebarControls();
  renderProductNavigationState({ desktopContainer, mobileContainer }, 'Cargando categorías…');

  try {
    const products = await productController.getCatalogProducts();
    renderProductNavigation({ desktopContainer, mobileContainer, products });
  } catch (error) {
    console.error('Error loading product navigation:', error);
    renderProductNavigationState(
      { desktopContainer, mobileContainer },
      'No pudimos cargar las categorías.',
      'alert',
    );
  }
}

function initSidebarControls() {
  const button = document.getElementById('btnMenuHamburguesa');
  const sidebar = document.getElementById('sidebarMenu');
  const closeButton = document.getElementById('btnCerrarSidebar');
  button?.addEventListener('click', () => sidebar?.classList.add('active'));
  closeButton?.addEventListener('click', () => sidebar?.classList.remove('active'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') sidebar?.classList.remove('active');
  });
  sidebar?.querySelectorAll('.submenu-toggle:not(.product-nav-root-toggle)').forEach(toggle => {
    toggle.addEventListener('click', () => {
      const submenu = toggle.nextElementSibling;
      if (!submenu) return;
      const expanded = submenu.classList.toggle('active');
      toggle.setAttribute('aria-expanded', String(expanded));
    });
  });
}

initSiteNavigation();
