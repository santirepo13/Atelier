BEGIN;

DO $$
DECLARE
    gloria_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO gloria_count FROM artists WHERE nombre = 'Doña Gloria';
    IF gloria_count <> 1 THEN
        RAISE EXCEPTION 'Expected exactly one artist named Doña Gloria, found %', gloria_count;
    END IF;
END $$;

UPDATE artists
SET descripcion = 'Artesana colombiana con una colección demo de decoración, cosmética, alimentación y accesorios de inspiración artesanal.',
    imagen = 'img/donagloria.png',
    ubicacion = 'Colombia'
WHERE nombre = 'Doña Gloria';

UPDATE products
SET artist_id = (SELECT id FROM artists WHERE nombre = 'Doña Gloria');

UPDATE products
SET categoria = 'Decoración'
WHERE nombre IN ('Cojín Bordado', 'Cojín Bordado Color a Escoger', 'Cojín Crochet', 'Cojín Macramé', 'Cojín Macramé Color a Escoger');

UPDATE products SET imagen = 'img/cojin-bordado-color.jpg' WHERE nombre = 'Cojín Bordado Color a Escoger';
UPDATE products SET imagen = 'img/cojin-macrame-color.jpg' WHERE nombre = 'Cojín Macramé Color a Escoger';

\ir ../seeds/catalog_20.sql

SELECT setval(
    pg_get_serial_sequence('products', 'id'),
    COALESCE((SELECT MAX(id) FROM products), 1),
    true
);

DO $$
DECLARE
    gloria_id INTEGER;
    invalid_count INTEGER;
    duplicate_count INTEGER;
    zero_stock_count INTEGER;
BEGIN
    SELECT id INTO gloria_id FROM artists WHERE nombre = 'Doña Gloria';
    IF (SELECT COUNT(*) FROM products) < 20 THEN
        RAISE EXCEPTION 'Catalog validation failed: fewer than 20 products';
    END IF;

    SELECT COUNT(*) INTO invalid_count
    FROM products
    WHERE artist_id IS DISTINCT FROM gloria_id
       OR categoria IS NULL OR BTRIM(categoria) = ''
       OR imagen IS NULL OR BTRIM(imagen) = ''
       OR precio IS NULL OR precio < 0
       OR stock IS NULL OR stock < 0;
    IF invalid_count <> 0 THEN
        RAISE EXCEPTION 'Catalog validation failed: % products have invalid fields', invalid_count;
    END IF;

    SELECT COUNT(*) INTO duplicate_count
    FROM (SELECT imagen FROM products GROUP BY imagen HAVING COUNT(*) > 1) AS duplicates;
    IF duplicate_count <> 0 THEN
        RAISE EXCEPTION 'Catalog validation failed: duplicate image paths found';
    END IF;

    SELECT COUNT(*) INTO zero_stock_count FROM products WHERE stock = 0;
    IF zero_stock_count < 3 THEN
        RAISE EXCEPTION 'Catalog validation failed: fewer than three sold-out products';
    END IF;
END $$;

COMMIT;
