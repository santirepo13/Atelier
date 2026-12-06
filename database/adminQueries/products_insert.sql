-- Admin product template.
-- Use a unique image file and route per product.
-- Do not reuse an existing products.imagen value.
-- All academic demo products belong to Doña Gloria.
-- Do not create a product with a null category or subcategory.
INSERT INTO products (artist_id, nombre, precio, imagen, descripcion, categoria, subcategoria, stock)
VALUES (
    (SELECT id FROM artists WHERE nombre = 'Doña Gloria'),
    '<nombre-unico>',
    <precio_cop>,
    'img/<archivo-unico>.jpg',
    '<descripcion>',
    '<categoria>',
    '<subcategoria>',
    <stock>
);
