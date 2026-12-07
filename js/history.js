import { showLoader, hideLoader } from './components/loader.js';
import * as orderView from './views/orderView.js';
import { redirectToLogin, waitForAuthState } from './utils/authRedirect.js';

let historyLoadInProgress = false;

async function loadHistory() {
  if (historyLoadInProgress) return;
  historyLoadInProgress = true;
  orderView.showLoadingState();
  showLoader();
  try {
    const user = await waitForAuthState();
    if (!user) {
      orderView.showSessionExpiredState();
      redirectToLogin('Inicia sesión para consultar tu historial de compras.');
      return;
    }
    await orderView.init();
  } catch (error) {
    if (error.status === 401) {
      orderView.showSessionExpiredState();
      redirectToLogin('Tu sesión expiró. Inicia sesión nuevamente.');
      return;
    }
    console.error('Error loading orders:', error);
    orderView.showTemporaryErrorState(loadHistory);
  } finally {
    historyLoadInProgress = false;
    hideLoader();
  }
}

function setupGallery() {
  const overlay = document.getElementById('galeriaOverlay');
  const image = document.getElementById('galeriaImg');
  const closeButton = document.getElementById('galeriaClose');
  let lastFocusedElement = null;
  if (!overlay || !image || !closeButton) return;
  function closeGallery() {
    overlay.hidden = true;
    image.removeAttribute('src');
    lastFocusedElement?.focus();
  }
  function openGallery(button) {
    lastFocusedElement = button;
    image.src = button.dataset.gallerySrc;
    image.alt = button.dataset.galleryAlt;
    overlay.hidden = false;
    closeButton.focus();
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('.hist-gallery-trigger');
    if (button) openGallery(button);
  });
  closeButton.addEventListener('click', closeGallery);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeGallery(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !overlay.hidden) closeGallery(); });
}

setupGallery();
loadHistory();
