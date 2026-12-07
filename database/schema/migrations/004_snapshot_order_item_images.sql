BEGIN;

ALTER TABLE order_items
    ADD COLUMN IF NOT EXISTS product_image VARCHAR(500);

UPDATE order_items oi
SET product_image = p.imagen
FROM products p
WHERE oi.product_id = p.id
  AND (oi.product_image IS NULL OR BTRIM(oi.product_image) = '');

DO $$
DECLARE
    invalid_count INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO invalid_count
    FROM order_items
    WHERE product_image IS NULL OR BTRIM(product_image) = '';

    IF invalid_count <> 0 THEN
        RAISE EXCEPTION 'Order item image snapshot validation failed: % rows have an empty image path', invalid_count;
    END IF;
END $$;

ALTER TABLE order_items
    ALTER COLUMN product_image SET NOT NULL;

COMMIT;
