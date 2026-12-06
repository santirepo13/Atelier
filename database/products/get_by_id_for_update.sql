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
WHERE id = $1
FOR UPDATE;
