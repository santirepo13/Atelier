-- ============================================================
-- ATELIER Database Schema
-- PostgreSQL initialization script
-- ============================================================

DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS artists CASCADE;

CREATE TABLE users (
    uid             VARCHAR(128) PRIMARY KEY,
    username        VARCHAR(50) UNIQUE NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    clave_tipo      INTEGER NOT NULL CHECK (clave_tipo IN (1, 2, 3)),
    clave_respuesta VARCHAR(255) NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_uid ON users(uid);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);

CREATE TABLE artists (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(150) NOT NULL,
    descripcion TEXT,
    imagen      VARCHAR(500) NOT NULL,
    ubicacion   VARCHAR(150),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id          SERIAL PRIMARY KEY,
    artist_id   INTEGER REFERENCES artists(id) ON DELETE SET NULL,
    nombre      VARCHAR(200) NOT NULL,
    precio      INTEGER NOT NULL CHECK (precio >= 0),
    imagen      VARCHAR(500) NOT NULL,
    descripcion TEXT,
    categoria   VARCHAR(100) NOT NULL CHECK (BTRIM(categoria) <> ''),
    subcategoria VARCHAR(100) NOT NULL CHECK (BTRIM(subcategoria) <> ''),
    stock       INTEGER DEFAULT 0 CHECK (stock >= 0),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_categoria ON products(categoria);
CREATE INDEX idx_products_subcategoria ON products(subcategoria);
CREATE INDEX idx_products_artist_id ON products(artist_id);
CREATE INDEX idx_products_precio ON products(precio);

CREATE TABLE cart_items (
    id          SERIAL PRIMARY KEY,
    user_id     VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity    INTEGER NOT NULL CHECK (quantity >= 1),
    added_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, product_id)
);

CREATE INDEX idx_cart_items_user_id ON cart_items(user_id);
CREATE INDEX idx_cart_items_product_id ON cart_items(product_id);

CREATE TABLE orders (
    id              SERIAL PRIMARY KEY,
    user_id         VARCHAR(128) NOT NULL REFERENCES users(uid),
    total           INTEGER NOT NULL CHECK (total >= 0),
    payment_method  VARCHAR(50) NOT NULL CHECK (payment_method IN ('card', 'PSE', 'Efecty')),
    status          VARCHAR(50) NOT NULL DEFAULT 'pending',
    fecha           DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_fecha ON orders(fecha);
CREATE INDEX idx_orders_status ON orders(status);

CREATE TABLE order_items (
    id              SERIAL PRIMARY KEY,
    order_id        INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id      INTEGER NOT NULL REFERENCES products(id),
    product_name    VARCHAR(200) NOT NULL,
    product_price   INTEGER NOT NULL,
    product_image   VARCHAR(500) NOT NULL,
    quantity        INTEGER NOT NULL CHECK (quantity >= 1)
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

INSERT INTO artists (nombre, descripcion, imagen, ubicacion) VALUES
(
    'Doña Gloria',
    'Artesana colombiana con una colección demo de decoración, cosmética, alimentación y accesorios de inspiración artesanal.',
    'img/donagloria.png',
    'Colombia'
);

\ir seeds/catalog_20.sql

CREATE INDEX idx_cart_items_composite ON cart_items(user_id, product_id);
CREATE INDEX idx_order_items_composite ON order_items(order_id, product_id);
CREATE INDEX idx_orders_user_fecha ON orders(user_id, fecha DESC);

ALTER SEQUENCE artists_id_seq RESTART WITH 2;
SELECT setval(
    pg_get_serial_sequence('products', 'id'),
    COALESCE((SELECT MAX(id) FROM products), 1),
    true
);
ALTER SEQUENCE cart_items_id_seq RESTART WITH 1;
ALTER SEQUENCE orders_id_seq RESTART WITH 1;
ALTER SEQUENCE order_items_id_seq RESTART WITH 1;
