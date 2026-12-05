import * as cartController from '../controllers/cartController.js';
import { formatCOP } from '../utils/format.js';
import { getProductImagePath } from '../utils/productPresentation.js';

export async function updateCartUI() {
  try {
    const items = await cartController.getCartItems();
    const popup = document.getElementById('carritoPopup');
    const contador = document.querySelector('.contador');
    if (!popup) return;

    const ul = popup.querySelector('ul');
    ul.innerHTML = '';

    let total = 0;
    items.forEach((item) => {
      total += item.precio * item.quantity;
      const li = document.createElement('li');
      li.style.marginBottom = '8px';
      li.style.fontSize = '14px';
      const imagePath = getProductImagePath(item.imagen);
      li.innerHTML = `
        <img src="${imagePath}" width="24" style="vertical-align:middle;border-radius:6px;margin-right:5px;">
        ${item.nombre} — ${formatCOP(item.precio)} × ${item.quantity}
        <button class="eliminar-carrito" data-id="${item.id}"
          style="margin-left:8px;background:red;color:#fff;border:none;border-radius:6px;padding:2px 8px;cursor:pointer;">×</button>
      `;
      ul.appendChild(li);
    });

    if (contador) contador.textContent = items.length;

    let totalDiv = ul.parentNode.querySelector('[carritototal]');
    if (!totalDiv) {
      totalDiv = document.createElement('div');
      totalDiv.setAttribute('carritototal', '1');
      totalDiv.style.cssText = 'text-align:right;font-weight:bold;margin-top:10px;font-size:1.09em;color:#124d09;';
      ul.parentNode.appendChild(totalDiv);
    }
    totalDiv.innerHTML = `Total: ${formatCOP(total)}`;

    ul.querySelectorAll('.eliminar-carrito').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await cartController.removeFromCart(btn.dataset.id);
          updateCartUI();
        } catch (err) {
          alert('Error al eliminar: ' + err.message);
        }
      };
    });
  } catch (err) {
    console.error('Cart update failed:', err);
  }
}

export async function getAndShowTotal() {
  try {
    return await cartController.getCartTotal();
  } catch (err) {
    console.error('Error getting cart total:', err);
    return 0;
  }
}