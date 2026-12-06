import * as productController from '../controllers/productController.js';
import * as cartController from '../controllers/cartController.js';
import { formatCOP } from '../utils/format.js';
import {
  getAvailabilityLabel,
  getProductImagePath,
  getProductText,
  isProductAvailable,
} from '../utils/productPresentation.js';

export async function init() {
  const container = document.getElementById('articleDetail');
  if (!container) return;

  const rawId = new URLSearchParams(window.location.search).get('id');
  if (!isValidProductId(rawId)) {
    renderState(container, rawId === null || rawId === ''
      ? 'No se indicó un identificador de artículo válido.'
      : 'El identificador del artículo no es válido.', false);
    return;
  }

  try {
    const product = await productController.getProductDetail(rawId);
    renderArticle(product, container);
  } catch (error) {
    if (error.status === 400) {
      renderState(container, 'El identificador del artículo no es válido.', false);
    } else if (error.status === 404) {
      renderState(container, 'El artículo que buscas no existe o ya no está disponible.', false);
    } else {
      renderState(container, 'No pudimos cargar el artículo. Inténtalo nuevamente.', true, () => init());
    }
  }
}

function isValidProductId(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return false;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0;
}

function renderArticle(product, container) {
  const name = getProductText(product.nombre, 'Artículo sin nombre');
  const breadcrumb = document.getElementById('articleBreadcrumbName');
  if (breadcrumb) breadcrumb.textContent = name;

  container.innerHTML = '';
  const article = document.createElement('article');
  article.className = 'article-detail';

  const media = document.createElement('div');
  media.className = 'article-detail__media';
  media.appendChild(createImage(product));
  article.appendChild(media);

  const info = document.createElement('div');
  info.className = 'article-detail__info';

  const title = document.createElement('h1');
  title.textContent = name;
  info.appendChild(title);

  const category = document.createElement('p');
  category.className = 'article-detail__category';
  appendLabeledText(category, 'Categoría:', getProductText(product.categoria, 'Categoría no disponible'));
  if (product.subcategoria) category.append(` · ${product.subcategoria}`);
  info.appendChild(category);

  const price = document.createElement('p');
  price.className = 'article-detail__price';
  appendLabeledText(price, 'Precio:', formatCOP(product.precio));
  info.appendChild(price);

  const status = document.createElement('p');
  status.setAttribute('aria-label', 'Disponibilidad');
  const available = isProductAvailable(product.stock);
  status.className = `product-status ${available ? 'product-status--available' : 'product-status--sold-out'}`;
  appendLabeledText(status, 'Disponibilidad:', getAvailabilityLabel(product.stock, 'detail'));
  info.appendChild(status);

  const description = document.createElement('p');
  description.className = 'article-detail__description';
  appendLabeledText(description, 'Descripción:', getProductText(product.descripcion, 'Descripción no disponible'));
  info.appendChild(description);

  const feedback = document.createElement('p');
  feedback.className = 'article-detail__feedback';
  feedback.setAttribute('aria-live', 'polite');
  info.appendChild(feedback);

  const quantityControl = createQuantityControl(product);
  const quantityLabel = document.createElement('span');
  quantityLabel.className = 'quantity-control__label';
  quantityLabel.textContent = 'Cantidad:';
  quantityControl.wrapper.prepend(quantityLabel);
  info.appendChild(quantityControl.wrapper);

  const addButton = document.createElement('button');
  addButton.className = 'btn-comprar';
  addButton.type = 'button';
  addButton.textContent = 'Agregar al carrito';
  addButton.disabled = !available;
  info.appendChild(addButton);

  addButton.addEventListener('click', async () => {
    const quantity = Number(quantityControl.input.value);
    try {
      await cartController.addToCart(product.id, quantity);
      window.dispatchEvent(new Event('cart-updated'));
      feedback.textContent = 'Artículo agregado al carrito.';
    } catch (error) {
      feedback.textContent = getCartErrorMessage(error);
    }
  });

  const backLink = document.createElement('a');
  backLink.className = 'article-detail__back';
  backLink.href = 'catalogo.html';
  backLink.textContent = '← Volver al catálogo';
  info.appendChild(backLink);

  article.appendChild(info);
  container.appendChild(article);
}

function appendLabeledText(container, label, value) {
  const labelElement = document.createElement('strong');
  labelElement.textContent = label;
  container.append(labelElement, document.createTextNode(` ${value}`));
}

function createImage(product) {
  const imagePath = getProductImagePath(product.imagen);
  if (!imagePath) return createFallback();

  const image = document.createElement('img');
  image.src = imagePath;
  image.alt = getProductText(product.nombre, 'Artículo artesanal');
  image.addEventListener('error', () => image.replaceWith(createFallback()), { once: true });
  return image;
}

function createFallback() {
  const fallback = document.createElement('div');
  fallback.className = 'product-image-fallback';
  fallback.setAttribute('role', 'img');
  fallback.setAttribute('aria-label', 'Imagen no disponible');
  fallback.textContent = 'Imagen no disponible';
  return fallback;
}

function createQuantityControl(product) {
  const wrapper = document.createElement('div');
  wrapper.className = 'quantity-control';
  const available = isProductAvailable(product.stock);
  const max = available ? Number(product.stock) : 1;
  wrapper.innerHTML = `
    <button type="button" aria-label="Disminuir cantidad" ${available ? '' : 'disabled'}>−</button>
    <input type="number" min="1" max="${max}" value="1" aria-label="Cantidad" ${available ? '' : 'disabled'}>
    <button type="button" aria-label="Aumentar cantidad" ${available ? '' : 'disabled'}>+</button>`;

  const input = wrapper.querySelector('input');
  const [decrease, increase] = wrapper.querySelectorAll('button');
  decrease.addEventListener('click', () => { input.value = String(Math.max(1, Number(input.value) - 1)); });
  increase.addEventListener('click', () => { input.value = String(Math.min(max, Number(input.value) + 1)); });
  input.addEventListener('change', () => {
    input.value = String(Math.min(max, Math.max(1, Number(input.value) || 1)));
  });
  return { wrapper, input };
}

function renderState(container, message, retryable, retry) {
  container.innerHTML = '';
  const state = document.createElement('div');
  state.className = 'article-state';
  state.setAttribute('role', 'alert');
  const text = document.createElement('p');
  text.textContent = message;
  state.appendChild(text);

  if (retryable) {
    const button = document.createElement('button');
    button.className = 'btn-comprar';
    button.type = 'button';
    button.textContent = 'Reintentar';
    button.addEventListener('click', retry);
    state.appendChild(button);
  }

  const link = document.createElement('a');
  link.href = 'catalogo.html';
  link.textContent = 'Ver catálogo';
  state.appendChild(link);
  container.appendChild(state);
}

function getCartErrorMessage(error) {
  if (error?.status === 401) return 'Inicia sesión para agregar artículos al carrito.';
  if (error?.status === 409) return error.message;
  return `Error al agregar al carrito: ${error.message}`;
}
