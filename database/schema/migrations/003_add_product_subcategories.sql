BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategoria VARCHAR(100);

UPDATE products
SET subcategoria = CASE nombre
    WHEN 'Cojín Artesanal Tejido' THEN 'Cojines'
    WHEN 'Cojín Bordado' THEN 'Cojines'
    WHEN 'Cojín Bordado Color a Escoger' THEN 'Cojines'
    WHEN 'Cojín Crochet' THEN 'Cojines'
    WHEN 'Cojín Macramé' THEN 'Cojines'
    WHEN 'Cojín Macramé Color a Escoger' THEN 'Cojines'
    WHEN 'Cerámica Raku Tradicional' THEN 'Cerámica'
    WHEN 'Tapete de Telar Andino' THEN 'Tapetes'
    WHEN 'Camino de Mesa Tejido' THEN 'Textiles de mesa'
    WHEN 'Canasto de Fique Artesanal' THEN 'Canastos'
    WHEN 'Vela Aromática Sábila' THEN 'Velas'
    WHEN 'Jabón Artesanal de Avena' THEN 'Jabones'
    WHEN 'Bálsamo Natural de Cacao' THEN 'Bálsamos'
    WHEN 'Exfoliante de Café' THEN 'Exfoliantes'
    WHEN 'Frasco de Miel Silvestre' THEN 'Miel'
    WHEN 'Mermelada de Mora Artesanal' THEN 'Mermeladas'
    WHEN 'Panela Orgánica en Cubos' THEN 'Panela'
    WHEN 'Bolso de Cumare' THEN 'Bolsos'
    WHEN 'Aretes de Mostacilla' THEN 'Aretes'
    WHEN 'Pulsera Tejida de Chaquiras' THEN 'Pulseras'
    ELSE subcategoria
END;

DO $$
DECLARE
    invalid_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO invalid_count
    FROM products
    WHERE categoria IS NULL OR BTRIM(categoria) = ''
       OR subcategoria IS NULL OR BTRIM(subcategoria) = '';

    IF invalid_count <> 0 THEN
        RAISE EXCEPTION 'Product taxonomy validation failed: % products have an empty category or subcategory', invalid_count;
    END IF;
END $$;

ALTER TABLE products ALTER COLUMN categoria SET NOT NULL;
ALTER TABLE products ALTER COLUMN subcategoria SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'products'::regclass
          AND conname = 'products_categoria_not_blank'
    ) THEN
        ALTER TABLE products
            ADD CONSTRAINT products_categoria_not_blank
            CHECK (BTRIM(categoria) <> '');
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'products'::regclass
          AND conname = 'products_subcategoria_not_blank'
    ) THEN
        ALTER TABLE products
            ADD CONSTRAINT products_subcategoria_not_blank
            CHECK (BTRIM(subcategoria) <> '');
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_products_subcategoria ON products(subcategoria);

COMMIT;
