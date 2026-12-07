import { auth } from '../firebase-init.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.9.1/firebase-auth.js';

export const HOME_PATH = '/views/index.html';
export const LOGIN_PATH = '/views/login.html';
export const GOOGLE_REGISTER_PATH = '/views/google-register.html';

export function redirectToHome() {
  window.location.replace(HOME_PATH);
}

export function redirectToLogin(message) {
  if (message) sessionStorage.setItem('authRedirectMessage', message);
  window.location.replace(LOGIN_PATH);
}

export function consumeAuthRedirectMessage() {
  const message = sessionStorage.getItem('authRedirectMessage');
  if (message) sessionStorage.removeItem('authRedirectMessage');
  return message;
}

export function redirectToGoogleRegister() {
  window.location.replace(GOOGLE_REGISTER_PATH);
}

export function redirectForAccountState(accountState) {
  if (accountState === 'existing') {
    redirectToHome();
    return true;
  }

  if (accountState === 'needs-profile') {
    redirectToGoogleRegister();
    return true;
  }

  return false;
}

export function waitForAuthState() {
  return new Promise(resolve => {
    let unsubscribe = () => {};
    unsubscribe = onAuthStateChanged(auth, user => {
      unsubscribe();
      resolve(user);
    });
  });
}
