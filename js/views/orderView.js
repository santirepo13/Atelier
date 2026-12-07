import * as orderController from '../controllers/orderController.js';
import { formatCOP } from '../utils/format.js';
import { getProductImagePath } from '../utils/productPresentation.js';

const PAYMENT_METHOD_LABELS = { card: 'Tarjeta', PSE: 'PSE', Efecty: 'Efecty' };
export const STATUS_PRESENTATION = {
  pending: { label: 'Pendiente', className: 'status-pending' },
  paid: { label: 'Pago confirmado', className: 'status-paid' },
  shipped: { label: 'Enviado', className: 'status-shipped' },
  delivered: { label: 'Entregado', className: 'status-delivered' },
  cancelled: { label: 'Cancelado', className: 'status-cancelled' },
};
const FALLBACK_IMAGE = '../img/imagenLogo.png';

function statusRegion() { return document.getElementById('historyStatus'); }
function textElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}
function renderStatus(message, className) {
  const region = statusRegion();
  if (region) region.replaceChildren(textElement('p', className, message));
}
export function showLoadingState() { renderStatus('Cargando historial…', 'history-status history-status--loading'); }
export function showSessionExpiredState() { renderStatus('Tu sesión expiró. Redirigiendo al inicio de sesión…', 'history-status history-status--error'); }
export function showEmptyState() { renderStatus('No tienes compras registradas.', 'history-status history-status--empty'); }
export function showTemporaryErrorState(retry) {
  const region = statusRegion();
  if (!region) return;
  const message = textElement('p', 'history-status history-status--error', 'No pudimos cargar tu historial. Inténtalo de nuevo.');
  const button = textElement('button', 'history-retry', 'Reintentar');
  button.type = 'button';
  button.addEventListener('click', retry);
  region.replaceChildren(message, button);
}

function formatOrderDate(order) {
  const source = order.created_at || order.fecha;
  if (!source) return 'Fecha no disponible';
  const date = new Date(source);
  if (Number.isNaN(date.getTime())) return String(source);
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function getStatus(status) {
  return STATUS_PRESENTATION[String(status || '').toLowerCase()] || { label: 'Estado no disponible', className: 'status-unknown' };
}
function createGalleryButton(item) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hist-gallery-trigger';
  button.setAttribute('aria-label', `Ampliar imagen de ${item.product_name || 'producto'}`);
  button.dataset.gallerySrc = getProductImagePath(item.product_image) || FALLBACK_IMAGE;
  button.dataset.galleryAlt = item.product_name || 'Imagen del producto';
  const image = document.createElement('img');
  image.className = 'hist-thumb';
  image.src = button.dataset.gallerySrc;
  image.alt = button.dataset.galleryAlt;
  image.loading = 'lazy';
  button.appendChild(image);
  return button;
}
function createOrderItem(item) {
  const product = document.createElement('div');
  product.className = 'hist-prod';
  const imageWrap = document.createElement('span');
  imageWrap.className = 'hist-img-wrap';
  imageWrap.appendChild(createGalleryButton(item));
  if (Number(item.quantity) > 1) imageWrap.appendChild(textElement('span', 'hist-badge', String(item.quantity)));
  const info = document.createElement('div');
  info.className = 'hist-prod-info';
  info.appendChild(textElement('span', 'hist-prod-nombre', item.product_name || 'Producto sin nombre'));
  info.appendChild(textElement('span', 'hist-prod-detail', `Precio unitario: ${formatCOP(Number(item.product_price) || 0)}`));
  info.appendChild(textElement('span', 'hist-prod-detail', `Subtotal: ${formatCOP((Number(item.product_price) || 0) * (Number(item.quantity) || 0))}`));
  product.append(imageWrap, info);
  return product;
}
function createOrderCard(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const status = getStatus(order.status);
  const card = document.createElement('article');
  card.className = 'hist-card big';
  const header = document.createElement('div');
  header.className = 'hist-order-header';
  header.append(textElement('h3', 'hist-order-number', `Pedido #${order.id}`), textElement('p', 'hist-fecha', formatOrderDate(order)));
  const metadata = document.createElement('div');
  metadata.className = 'hist-order-metadata';
  metadata.append(textElement('span', 'hist-payment', `Pago: ${PAYMENT_METHOD_LABELS[order.payment_method] || 'Método no disponible'}`));
  metadata.append(textElement('span', `hist-estado ${status.className}`, status.label));
  const products = document.createElement('div');
  products.className = 'hist-prods';
  items.forEach(item => products.appendChild(createOrderItem(item)));
  const summary = document.createElement('div');
  summary.className = 'hist-right';
  summary.append(textElement('span', 'hist-cantidad', `Productos: ${totalQuantity}`), textElement('strong', 'hist-precio', `Total: ${formatCOP(Number(order.total) || 0)}`));
  card.append(header, metadata, products, summary);
  return card;
}

export async function init() {
  const orders = await orderController.getOrderHistory();
  renderHistory(orders);
}
export function renderHistory(orders) {
  const wrapper = document.getElementById('historialWrapper');
  if (!wrapper) return;
  wrapper.replaceChildren();
  const region = statusRegion();
  if (!orders || orders.length === 0) { showEmptyState(); return; }
  if (region) region.replaceChildren();
  orders.forEach(order => wrapper.appendChild(createOrderCard(order)));
}
