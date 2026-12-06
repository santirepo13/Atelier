-- Canonical idempotent demo catalog for Doña Gloria.
DO $$
DECLARE
    gloria_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO gloria_count FROM artists WHERE nombre = 'Doña Gloria';
    IF gloria_count <> 1 THEN
        RAISE EXCEPTION 'Expected exactly one artist named Doña Gloria, found %', gloria_count;
    END IF;
END $$;

WITH catalog_seed (nombre, precio, imagen, descripcion, categoria, subcategoria, stock) AS (
    VALUES
        ('Cojín Artesanal Tejido', 85000, 'img/cojin1.jpg', 'Cojín tejido a mano por artesanos de Nariño. Patrón tradicional combinado con colores vibrantes.', 'Decoración', 'Cojines', 15),
        ('Vela Aromática Sábila', 45000, 'img/vela1.jpg', 'Vela de cera natural con aroma de sábila. Producción artesanal con aceites esenciales.', 'Cosmética', 'Velas', 30),
        ('Frasco de Miel Silvestre', 35000, 'img/miel1.jpg', 'Miel pura de apicultores del Eje Cafetero. Recolectada de forma sostenible.', 'Alimentación', 'Miel', 25),
        ('Bolso de Cumare', 120000, 'img/bolso1.jpg', 'Bolso tejido con fibra de cumare por comunidades del Magdalena Medio.', 'Accesorios', 'Bolsos', 8),
        ('Cerámica Raku Tradicional', 180000, 'img/ceramica1.jpg', 'Pieza de cerámica procesada con técnica Raku. Cada pieza es única y decorada a mano.', 'Decoración', 'Cerámica', 5),
        ('Cojín Bordado', 100000, 'img/cojinbordado.jpg', 'Cojín bordado a mano con composición textil decorativa.', 'Decoración', 'Cojines', 999),
        ('Cojín Bordado Color a Escoger', 100000, 'img/cojin-bordado-color.jpg', 'Cojín bordado a mano con opción de color para complementar distintos espacios.', 'Decoración', 'Cojines', 999),
        ('Cojín Crochet', 100000, 'img/cojincrochet.jpg', 'Cojín tejido a crochet con textura artesanal y medidas de 30x30 cm.', 'Decoración', 'Cojines', 999),
        ('Cojín Macramé', 100000, 'img/cojinmacrame.jpg', 'Cojín decorativo de macramé tejido a mano con medidas de 30x30 cm.', 'Decoración', 'Cojines', 999),
        ('Cojín Macramé Color a Escoger', 100000, 'img/cojin-macrame-color.jpg', 'Cojín de macramé tejido a mano con opción de color.', 'Decoración', 'Cojines', 999),
        ('Tapete de Telar Andino', 140000, 'img/tapete-telar-andino.jpg', 'Tapete artesanal tejido en telar con motivos geométricos inspirados en paisajes andinos.', 'Decoración', 'Tapetes', 7),
        ('Camino de Mesa Tejido', 75000, 'img/camino-mesa-tejido.jpg', 'Camino de mesa tejido a mano para acompañar espacios de comedor y sala.', 'Decoración', 'Textiles de mesa', 14),
        ('Canasto de Fique Artesanal', 68000, 'img/canasto-fique-artesanal.jpg', 'Canasto decorativo elaborado con fique trenzado para organizar pequeños objetos.', 'Decoración', 'Canastos', 0),
        ('Jabón Artesanal de Avena', 22000, 'img/jabon-avena-artesanal.jpg', 'Jabón artesanal de avena para limpieza suave de manos y cuerpo.', 'Cosmética', 'Jabones', 35),
        ('Bálsamo Natural de Cacao', 28000, 'img/balsamo-cacao-natural.jpg', 'Bálsamo de cacao de textura cremosa para el cuidado de labios y zonas resecas.', 'Cosmética', 'Bálsamos', 0),
        ('Exfoliante de Café', 32000, 'img/exfoliante-cafe-artesanal.jpg', 'Exfoliante artesanal de café con textura granulada para una rutina de cuidado corporal.', 'Cosmética', 'Exfoliantes', 19),
        ('Mermelada de Mora Artesanal', 25000, 'img/mermelada-mora-artesanal.jpg', 'Mermelada artesanal de mora elaborada en pequeños lotes.', 'Alimentación', 'Mermeladas', 16),
        ('Panela Orgánica en Cubos', 18000, 'img/panela-organica-cubos.jpg', 'Panela orgánica en cubos para bebidas y recetas tradicionales.', 'Alimentación', 'Panela', 22),
        ('Aretes de Mostacilla', 38000, 'img/aretes-mostacilla.jpg', 'Aretes artesanales tejidos con mostacilla en patrón geométrico.', 'Accesorios', 'Aretes', 0),
        ('Pulsera Tejida de Chaquiras', 42000, 'img/pulsera-chaquiras.jpg', 'Pulsera artesanal tejida con chaquiras de colores.', 'Accesorios', 'Pulseras', 24)
)
INSERT INTO products (artist_id, nombre, precio, imagen, descripcion, categoria, subcategoria, stock)
SELECT gloria.id, seed.nombre, seed.precio, seed.imagen, seed.descripcion, seed.categoria, seed.subcategoria, seed.stock
FROM catalog_seed AS seed
CROSS JOIN (SELECT id FROM artists WHERE nombre = 'Doña Gloria') AS gloria
WHERE NOT EXISTS (
    SELECT 1 FROM products AS existing
    WHERE LOWER(existing.nombre) = LOWER(seed.nombre)
);
