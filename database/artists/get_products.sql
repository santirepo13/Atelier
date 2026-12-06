SELECT
    id,
    nombre,
    precio,
    imagen,
    descripcion,
    categoria,
    subcategoria,
    stock,
    artist_id
FROM products
WHERE artist_id = $1
ORDER BY id;
