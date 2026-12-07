import * as authController from './controllers/authController.js';
import { showLoader, hideLoader } from './components/loader.js';
import {
  redirectForAccountState,
  redirectToHome,
  redirectToLogin,
  waitForAuthState,
} from './utils/authRedirect.js';

function getErrorMessage(error) {
  if (error.status === 401) return 'Tu sesión expiró. Inicia sesión nuevamente.';
  if (error.status >= 500) return 'No pudimos validar tu perfil. Inténtalo de nuevo.';
  if (error instanceof TypeError) return 'No pudimos conectar con el servicio. Verifica tu conexión.';
  return error.message || 'Ocurrió un error al validar tu cuenta.';
}

function isGoogleUser(user) {
  return user.providerData?.some(provider => provider.providerId === 'google.com');
}

async function initGoogleRegistration() {
  const form = document.getElementById('googleRegisterForm');
  if (!form) return;

  const user = await waitForAuthState();
  if (!user || !isGoogleUser(user)) {
    redirectToLogin();
    return;
  }

  showLoader();
  try {
    const result = await authController.getAccountState(user);
    if (result.accountState === 'existing') {
      redirectForAccountState(result.accountState);
      return;
    }
    if (result.accountState !== 'needs-profile') {
      redirectToLogin();
      return;
    }
  } catch (error) {
    hideLoader();
    alert(getErrorMessage(error));
    return;
  }
  hideLoader();

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const username = document.getElementById('displayName').value.trim();
    const claveTipo = parseInt(document.getElementById('clave').value, 10);
    const claveResp = document.getElementById('claveRespuesta').value.trim();

    if (!username || isNaN(claveTipo) || !claveResp) {
      alert('Completa todos los campos.');
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    let navigationStarted = false;
    if (submitButton) submitButton.disabled = true;

    try {
      showLoader();
      await authController.completeGoogleRegistration(username, claveTipo, claveResp);
      navigationStarted = true;
      redirectToHome();
    } catch (err) {
      if (err.status === 409) {
        alert('Ese nombre de usuario ya está en uso. Elige otro.');
      } else {
        alert('Error al completar el registro: ' + getErrorMessage(err));
      }
    } finally {
      if (!navigationStarted) {
        hideLoader();
        if (submitButton) submitButton.disabled = false;
      }
    }
  });
}

initGoogleRegistration();
