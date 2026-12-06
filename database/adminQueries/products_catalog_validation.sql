-- Catalog validation queries for the demo catalog.

SELECT COUNT(*) AS total_productos
FROM products;

SELECT artist.nombre, COUNT(*) AS total_productos
FROM products AS product
JOIN artists AS artist ON artist.id = product.artist_id
GROUP BY artist.nombre;

SELECT id, nombre, categoria, subcategoria, precio, imagen, stock, artist_id
FROM products
WHERE artist_id IS NULL
   OR categoria IS NULL
   OR BTRIM(categoria) = ''
   OR subcategoria IS NULL
   OR BTRIM(subcategoria) = ''
   OR imagen IS NULL
   OR BTRIM(imagen) = ''
   OR precio < 0
   OR stock < 0
ORDER BY id;

SELECT imagen, COUNT(*) AS productos_que_la_usan
FROM products
GROUP BY imagen
HAVING COUNT(*) > 1;

SELECT categoria,
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE stock > 0) AS disponibles,
       COUNT(*) FILTER (WHERE stock = 0) AS agotados
FROM products
GROUP BY categoria
ORDER BY categoria;
