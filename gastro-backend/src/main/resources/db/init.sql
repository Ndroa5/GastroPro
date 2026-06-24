-- ============================================================
-- GastroPro Database Initialization Script
-- ============================================================

-- Create database (run separately as superuser if needed)
-- CREATE DATABASE gastropro_db;

-- Connect to the database
\c gastropro_db;

-- ============================================================
-- ENUM TYPES
-- ============================================================

DROP TYPE IF EXISTS user_role CASCADE;
CREATE TYPE user_role AS ENUM ('ADMIN', 'CUSTOMER');

DROP TYPE IF EXISTS order_status CASCADE;
CREATE TYPE order_status AS ENUM ('PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED');

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    phone           VARCHAR(30),
    address         TEXT,
    role            user_role    NOT NULL DEFAULT 'CUSTOMER',
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    image_url   VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS products (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    price           DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    stock_quantity  INT            NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    image_url       VARCHAR(500),
    category_id     BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    is_active       BOOLEAN   NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id                      BIGSERIAL PRIMARY KEY,
    user_id                 BIGINT       NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status                  order_status NOT NULL DEFAULT 'PENDING',
    total_amount            DECIMAL(12, 2) NOT NULL CHECK (total_amount >= 0),
    stripe_payment_intent_id VARCHAR(255),
    stripe_payment_status    VARCHAR(50),
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity    INT            NOT NULL CHECK (quantity > 0),
    unit_price  DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0)
);

CREATE TABLE IF NOT EXISTS reviews (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id  BIGINT    NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    rating      INT       NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment     TEXT,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, product_id)
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_products_category   ON products(category_id);
CREATE INDEX idx_products_active     ON products(is_active);
CREATE INDEX idx_orders_user         ON orders(user_id);
CREATE INDEX idx_orders_status       ON orders(status);
CREATE INDEX idx_order_items_order   ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);
CREATE INDEX idx_reviews_product     ON reviews(product_id);
CREATE INDEX idx_reviews_user        ON reviews(user_id);

-- ============================================================
-- TRIGGERS
-- ============================================================

-- 1) Prevent inserting an order_item if quantity exceeds product stock
CREATE OR REPLACE FUNCTION check_stock_before_insert()
RETURNS TRIGGER AS $$
DECLARE
    available_stock INT;
BEGIN
    SELECT stock_quantity INTO available_stock
    FROM products
    WHERE id = NEW.product_id;

    IF available_stock < NEW.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for product %. Requested: %, Available: %',
            NEW.product_id, NEW.quantity, available_stock;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_stock_before_insert
    BEFORE INSERT ON order_items
    FOR EACH ROW
    EXECUTE FUNCTION check_stock_before_insert();

-- 2) Reduce product stock after an order_item is inserted
CREATE OR REPLACE FUNCTION reduce_stock_after_order()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE products
    SET stock_quantity = stock_quantity - NEW.quantity
    WHERE id = NEW.product_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_reduce_stock_after_order
    AFTER INSERT ON order_items
    FOR EACH ROW
    EXECUTE FUNCTION reduce_stock_after_order();

-- 3) Auto-update updated_at on orders
CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION update_orders_updated_at();

-- ============================================================
-- SEED DATA
-- ============================================================

-- Users (passwords hashed with BCrypt — plaintext shown in comments)
-- admin123
INSERT INTO users (email, password_hash, first_name, last_name, phone, address, role)
VALUES ('admin@gastropro.com',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
        'Admin', 'GastroPro', '+381601234567', 'Bulevar Oslobođenja 1, Novi Sad', 'ADMIN');

-- customer1 (password: customer123)
INSERT INTO users (email, password_hash, first_name, last_name, phone, address, role)
VALUES ('marko.petrovic@gmail.com',
        '$2a$10$xn3LI/AjqicFYZFruSwve.681477XaVNaUQbr1gioaWPn4t1KsnmG',
        'Marko', 'Petrović', '+381641234567', 'Knez Mihailova 15, Beograd', 'CUSTOMER');

-- customer2 (password: customer123)
INSERT INTO users (email, password_hash, first_name, last_name, phone, address, role)
VALUES ('jana.ivanovic@gmail.com',
        '$2a$10$xn3LI/AjqicFYZFruSwve.681477XaVNaUQbr1gioaWPn4t1KsnmG',
        'Jana', 'Ivanović', '+381651234567', 'Strazilovska 20, Novi Sad', 'CUSTOMER');

-- Categories
INSERT INTO categories (name, description, image_url) VALUES
('Professional Equipment', 'High-end professional kitchen equipment for restaurants and catering', '/images/categories/equipment.jpg'),
('Ingredients',            'Premium ingredients and specialty food supplies',                     '/images/categories/ingredients.jpg'),
('Kitchen Tools',          'Essential kitchen tools and utensils for every chef',                 '/images/categories/tools.jpg');

-- Products: Professional Equipment (category 1)
INSERT INTO products (name, description, price, stock_quantity, image_url, category_id) VALUES
('Commercial Convection Oven',    'High-capacity stainless steel convection oven with digital controls, 10-tray capacity.',       2499.99, 8,  '/images/products/convection-oven.jpg',    1),
('Industrial Stand Mixer',        '20-liter planetary stand mixer with 3 attachments. Ideal for bakeries.',                       1299.99, 12, '/images/products/stand-mixer.jpg',        1),
('Professional Gas Range 6-Burner','Heavy-duty 6-burner gas range with convection oven base. Restaurant grade.',                  3199.99, 5,  '/images/products/gas-range.jpg',          1),
('Commercial Refrigerator 1200L', 'Double-door upright refrigerator, stainless steel, digital thermostat.',                       1899.99, 10, '/images/products/refrigerator.jpg',       1),
('Vacuum Sealer Pro',             'Chamber vacuum sealer for sous-vide prep and food preservation. 40cm seal bar.',                649.99, 15, '/images/products/vacuum-sealer.jpg',      1);

-- Products: Ingredients (category 2)
INSERT INTO products (name, description, price, stock_quantity, image_url, category_id) VALUES
('Italian Truffle Oil 250ml',     'Cold-pressed extra virgin olive oil infused with black truffle. Product of Umbria.',              34.99, 50,  '/images/products/truffle-oil.jpg',       2),
('Saffron Threads 10g',           'Premium Spanish La Mancha saffron. ISO 3632 Category I.',                                        29.99, 40,  '/images/products/saffron.jpg',           2),
('Madagascar Vanilla Beans 50g',  'Grade-A bourbon vanilla beans, 15-17cm length. Pack of 10.',                                     44.99, 35,  '/images/products/vanilla-beans.jpg',     2),
('Fleur de Sel 500g',             'Hand-harvested sea salt from Guérande, France. Delicate, mineral-rich.',                          18.99, 60,  '/images/products/fleur-de-sel.jpg',      2),
('Japanese Panko Breadcrumbs 1kg','Ultra-light, crispy panko for tempura and coatings. Imported from Japan.',                         8.99, 100, '/images/products/panko.jpg',             2);

-- Products: Kitchen Tools (category 3)
INSERT INTO products (name, description, price, stock_quantity, image_url, category_id) VALUES
('Chef Knife 21cm Damascus Steel','67-layer VG-10 Damascus steel, pakkawood handle. Razor-sharp edge retention.',                  189.99, 20,  '/images/products/chef-knife.jpg',        3),
('Digital Kitchen Scale 10kg',    'Precision scale with 0.1g accuracy, tare function, stainless steel platform.',                    49.99, 45,  '/images/products/kitchen-scale.jpg',     3),
('Copper Saucepan Set (3-piece)', 'Tin-lined copper saucepans: 1L, 2L, 3L. Brass handles. Handcrafted.',                           349.99, 10,  '/images/products/copper-saucepan.jpg',   3),
('Silicone Spatula Set (6-piece)','Heat-resistant to 300°C, BPA-free. Includes turners, scrapers, and spoonula.',                    24.99, 80,  '/images/products/spatula-set.jpg',       3),
('Instant-Read Thermometer',     'Digital probe thermometer, 2-second reading, -50°C to 300°C. Waterproof IP67.',                    29.99, 55,  '/images/products/thermometer.jpg',       3);
