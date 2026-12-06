const BASIC_FIELDS = new Set(['nombre', 'categoria', 'descripcion']);
const AVAILABILITY_VALUES = new Set(['', 'in-stock', 'sold-out']);

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function filterBasicProducts(products, field, term) {
  const normalizedTerm = normalizeText(term);
  if (!BASIC_FIELDS.has(field) || !normalizedTerm) return products || [];

  return (products || []).filter(product => normalizeText(product?.[field]).includes(normalizedTerm));
}

export function filterAdvancedProducts(products, filters = {}) {
  const text = normalizeText(filters.text);
  const category = normalizeText(filters.category);
  const availability = filters.availability || '';
  const minPrice = filters.minPrice === null || filters.minPrice === '' || filters.minPrice === undefined
    ? null
    : Number(filters.minPrice);
  const maxPrice = filters.maxPrice === null || filters.maxPrice === '' || filters.maxPrice === undefined
    ? null
    : Number(filters.maxPrice);

  return (products || []).filter(product => {
    const productText = `${normalizeText(product?.nombre)} ${normalizeText(product?.descripcion)}`;
    const price = Number(product?.precio);
    const stock = Number(product?.stock);

    return (!text || productText.includes(text))
      && (!category || normalizeText(product?.categoria) === category)
      && (!availability
        || (availability === 'in-stock' && stock > 0)
        || (availability === 'sold-out' && stock <= 0))
      && (minPrice === null || price >= minPrice)
      && (maxPrice === null || price <= maxPrice);
  });
}

export function filterTaxonomyProducts(products, taxonomy = {}) {
  const category = normalizeText(taxonomy.category);
  const subcategory = normalizeText(taxonomy.subcategory);
  return (products || []).filter(product => (
    (!category || normalizeText(product?.categoria) === category)
    && (!subcategory || normalizeText(product?.subcategoria) === subcategory)
  ));
}

export function getCatalogTaxonomy(products) {
  const taxonomy = new Map();
  (products || []).forEach(product => {
    const category = String(product?.categoria ?? '').trim();
    const subcategory = String(product?.subcategoria ?? '').trim();
    if (!category || !subcategory) return;
    if (!taxonomy.has(category)) taxonomy.set(category, new Set());
    taxonomy.get(category).add(subcategory);
  });
  return taxonomy;
}

export function getActiveAdvancedCriteriaCount(filters = {}) {
  const hasText = Boolean(normalizeText(filters.text));
  const hasCategory = Boolean(normalizeText(filters.category));
  const hasAvailability = Boolean(filters.availability);
  const hasPriceRange = filters.minPrice !== null && filters.minPrice !== '' && filters.minPrice !== undefined
    || filters.maxPrice !== null && filters.maxPrice !== '' && filters.maxPrice !== undefined;

  return [hasText, hasCategory, hasAvailability, hasPriceRange].filter(Boolean).length;
}

export function validatePriceRange(minPrice, maxPrice) {
  const values = [
    ['mínimo', minPrice],
    ['máximo', maxPrice],
  ];

  for (const [label, value] of values) {
    if (value === null || value === '' || value === undefined) continue;
    if (!/^-?\d+$/.test(String(value))) return `El precio ${label} debe ser un número entero válido.`;
    if (Number(value) < 0) return `El precio ${label} no puede ser negativo.`;
  }

  if (minPrice !== null && minPrice !== '' && minPrice !== undefined
    && maxPrice !== null && maxPrice !== '' && maxPrice !== undefined
    && Number(minPrice) > Number(maxPrice)) {
    return 'El precio mínimo no puede ser mayor al precio máximo.';
  }

  return '';
}

export function getCatalogCategories(products) {
  return [...new Set((products || [])
    .map(product => String(product?.categoria ?? '').trim())
    .filter(Boolean))]
    .sort((a, b) => normalizeText(a).localeCompare(normalizeText(b)));
}

export function isValidAdvancedAvailability(value) {
  return AVAILABILITY_VALUES.has(value);
}
