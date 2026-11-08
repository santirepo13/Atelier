CREATE TABLE IF NOT EXISTS artists (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(150) NOT NULL,
    descripcion TEXT,
    imagen      VARCHAR(500) NOT NULL,
    ubicacion   VARCHAR(150),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS artist_id INTEGER
    REFERENCES artists(id)
    ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_products_artist_id
    ON products(artist_id);

INSERT INTO artists (nombre, descripcion, imagen, ubicacion)
SELECT
    'Doña Gloria',
    'Dedicada artesana colombiana de cojinería hecha a mano.',
    'img/doñaelena.png',
    'Colombia'
WHERE NOT EXISTS (
    SELECT 1
    FROM artists
    WHERE nombre = 'Doña Gloria'
);

UPDATE products
SET artist_id = (
    SELECT id
    FROM artists
    WHERE nombre = 'Doña Gloria'
    ORDER BY id
    LIMIT 1
)
WHERE id IN (6, 7, 8, 9, 10)
  AND artist_id IS NULL;
