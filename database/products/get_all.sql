SELECT
  id,
  nombre,
  precio,
  imagen,
  descripcion,
  categoria,
  subcategoria,
  COALESCE(stock, 0) AS stock
FROM products
ORDER BY id;
