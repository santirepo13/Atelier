import { auth } from './firebase-init.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/11.9.1/firebase-auth.js';

function initHeaderAuthState() {
  const headerMenu = document.querySelector('.botones-header');
  const loginBtnBox = headerMenu?.querySelector('.menu:last-child');
  const loginButton = loginBtnBox?.querySelector('button');

  if (!headerMenu || !loginBtnBox || !loginButton) return;

  const sidebarUserMenu = document.getElementById('sidebarUserMenu');
  const userMenu = document.createElement('div');
  userMenu.id = 'userMenu';
  userMenu.className = 'user-menu-popup';
  userMenu.style.display = 'none';
  userMenu.innerHTML = `
    <button id="historialUserBtn">Historial</button>
    <button id="logoutBtn">Cerrar sesión</button>
  `;
  loginBtnBox.appendChild(userMenu);

  function updateHeader(user) {
    const histBtn = document.getElementById('historialUserBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    if (user) {
      loginButton.removeAttribute('onclick');
      const alias = (user.displayName || user.email || 'Usuario').split('@')[0];
      loginButton.textContent = alias;
      loginButton.classList.add('usuario-btn');
      loginButton.onclick = event => {
        event.stopPropagation();
        userMenu.style.display = userMenu.style.display === 'block' ? 'none' : 'block';
      };
      if (histBtn) histBtn.onclick = () => {
        if (!window.location.pathname.endsWith('history.html')) {
          window.location.replace('/views/history.html');
        } else {
          userMenu.style.display = 'none';
        }
      };
      if (logoutBtn) logoutBtn.onclick = async () => {
        await signOut(auth);
        window.location.reload();
      };
      return;
    }

    loginButton.textContent = 'Iniciar Sesión';
    loginButton.classList.add('usuario-btn');
    userMenu.style.display = 'none';
    loginButton.onclick = () => window.location.replace('/views/login.html');
  }

  function getSidebarUserButton() {
    return document.getElementById('sidebarUserBtn');
  }

  function updateSidebarUser(user) {
    const currentButton = getSidebarUserButton();
    if (!currentButton) return;

    const alias = user ? (user.displayName || user.email || 'Usuario').split('@')[0] : 'Iniciar Sesión';
    const updatedButton = currentButton.cloneNode(true);
    updatedButton.textContent = alias;
    updatedButton.classList.toggle('usuario-btn', Boolean(user));

    if (user) {
      updatedButton.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        if (sidebarUserMenu) {
          sidebarUserMenu.style.display = sidebarUserMenu.style.display === 'block' ? 'none' : 'block';
        }
        assignSidebarMenuListeners();
      });
    } else {
      updatedButton.onclick = event => {
        event.preventDefault();
        window.location.replace('/views/login.html');
      };
      if (sidebarUserMenu) sidebarUserMenu.style.display = 'none';
    }

    currentButton.replaceWith(updatedButton);
    if (user) assignSidebarMenuListeners();
  }

  function assignSidebarMenuListeners() {
    if (!sidebarUserMenu) return;
    const histSideBtn = document.getElementById('sidebarHistorialBtn');
    const logoutSideBtn = document.getElementById('sidebarLogoutBtn');
    if (histSideBtn) {
      histSideBtn.onclick = event => {
        event.preventDefault();
        if (!window.location.pathname.endsWith('history.html')) {
          window.location.replace('/views/history.html');
        } else {
          sidebarUserMenu.style.display = 'none';
        }
      };
    }
    if (logoutSideBtn) {
      logoutSideBtn.onclick = async event => {
        event.preventDefault();
        await signOut(auth);
        window.location.reload();
      };
    }
  }

  document.addEventListener('click', event => {
    if (!loginBtnBox.contains(event.target)) userMenu.style.display = 'none';
    if (sidebarUserMenu && !sidebarUserMenu.contains(event.target) && !event.target.closest('#sidebarUserBtn')) {
      sidebarUserMenu.style.display = 'none';
    }
  });

  onAuthStateChanged(auth, user => {
    updateHeader(user);
    updateSidebarUser(user);
  });
}

initHeaderAuthState();
