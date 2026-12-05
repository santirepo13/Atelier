import { CACHE_VERSION } from '../version.js';

export function isProductAvailable(stock) {
  return Number(stock) > 0;
}

export function getAvailabilityLabel(stock, context = 'catalog') {
  if (!isProductAvailable(stock)) return 'Agotado';
  return context === 'detail' ? 'En stock' : 'Disponible';
}

function addCacheVersion(path) {
  if (/^(data:|blob:)/i.test(path)) return path;

  const hashIndex = path.indexOf('#');
  const basePath = hashIndex === -1 ? path : path.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : path.slice(hashIndex);
  const separator = basePath.includes('?') ? '&' : '?';

  return `${basePath}${separator}v=${encodeURIComponent(CACHE_VERSION)}${hash}`;
}

export function getProductImagePath(imagen) {
  const value = getProductText(imagen, '');
  if (!value) return '';

  const imagePath = /^(https?:|data:|blob:|\/)/i.test(value) || value.startsWith('../')
    ? value
    : `../${value.replace(/^\.\//, '')}`;

  return addCacheVersion(imagePath);
}

export function getProductText(value, fallback) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return fallback;
  }
  return String(value).trim();
}
