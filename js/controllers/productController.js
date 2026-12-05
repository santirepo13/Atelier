import * as productService from '../services/productService.js';
import * as cartService from '../services/cartService.js';

export async function getCatalogProducts() {
  return productService.getAllProducts();
}

export async function getProductDetail(id) {
  return productService.getProduct(id);
}

export const loadProducts = getCatalogProducts;
export const getProduct = getProductDetail;

export async function addToCart(productId, quantity) {
  return cartService.addItem(productId, quantity);
}
