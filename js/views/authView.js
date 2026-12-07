import * as authController from '../controllers/authController.js';
import { showLoader, hideLoader } from '../components/loader.js';
import {
  redirectForAccountState,
  redirectToHome,
  waitForAuthState,
  consumeAuthRedirectMessage,
} from '../utils/authRedirect.js';

function getErrorMessage(error) {
  if (error.status === 401) return 'Tu sesión expiró. Inicia sesión nuevamente.';
  if (error.status >= 500) return 'No pudimos validar tu perfil. Inténtalo de nuevo.';
  if (error instanceof TypeError) return 'No pudimos conectar con el servicio. Verifica tu conexión.';
  return error.message || 'Ocurrió un error al validar tu cuenta.';
}

async function redirectAuthenticatedUser() {
  const user = await waitForAuthState();
  if (!user) return false;

  showLoader();
  try {
    const result = await authController.getAccountState(user);
    return redirectForAccountState(result.accountState);
  } catch (error) {
    hideLoader();
    alert(getErrorMessage(error));
    return false;
  }
}

export async function initLogin() {
  const form = document.getElementById('loginForm');
  const googleBtn = document.querySelector('.google-btn');
  if (!form) return;
  const redirectMessage = consumeAuthRedirectMessage();
  const messageElement = document.getElementById('authRedirectMessage');
  if (redirectMessage && messageElement) messageElement.textContent = redirectMessage;

  const redirected = redirectMessage ? false : await redirectAuthenticatedUser();
  if (redirected) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value.trim();
    const claveTipo = parseInt(document.getElementById('clave').value, 10);
    const claveResp = document.getElementById('claveRespuesta').value.trim().toLowerCase();

    if (!username || !pass || !claveTipo || !claveResp || isNaN(claveTipo)) {
      alert('Completa todos los campos.');
      return;
    }

    try {
      showLoader();
      const userData = await authController.getUserByUsername(username);
      await authController.login(userData.email, pass, claveTipo, claveResp);
      redirectToHome();
    } catch (err) {
      hideLoader();
      if (err.status === 404) {
        alert('Usuario no encontrado.');
      } else {
        alert('Error al iniciar sesión: ' + err.message);
      }
    }
  });

  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      let navigationStarted = false;
      googleBtn.disabled = true;
      showLoader();
      try {
        const result = await authController.loginWithGoogle();
        navigationStarted = redirectForAccountState(result.accountState);
      } catch (err) {
        if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
          alert('Error con Google: ' + getErrorMessage(err));
        }
      } finally {
        if (!navigationStarted) {
          hideLoader();
          googleBtn.disabled = false;
        }
      }
    });
  }
}
