-- VitalityHub PostgreSQL Schema
-- CS348 Information Systems Project - Stage 2

DROP TABLE IF EXISTS product_recommendations CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS health_posts CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users Table (Community members and Verified Medical Professionals)
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'doctor', 'admin')),
    medical_specialty VARCHAR(100), -- Populated if role is 'doctor' (e.g. 'Cardiologist', 'Nutritionist')
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Categories Table (Health & Wellness Categories)
CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(50) DEFAULT 'heart'
);

-- 3. Community Health Educational Posts Table
CREATE TABLE health_posts (
    post_id SERIAL PRIMARY KEY,
    author_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category_id INT NOT NULL REFERENCES categories(category_id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    likes_count INT NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
    is_doctor_endorsed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Marketplace Products Table (Main Entity for CRUD & Filtered Reporting)
CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    category_id INT NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
    approved_by_doctor_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    rating NUMERIC(3, 2) NOT NULL DEFAULT 5.00 CHECK (rating >= 1.00 AND rating <= 5.00),
    is_doctor_approved BOOLEAN NOT NULL DEFAULT FALSE,
    stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    description TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Product Recommendations / Community Reviews Table
CREATE TABLE product_recommendations (
    recommendation_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    rating NUMERIC(3, 2) NOT NULL CHECK (rating >= 1.00 AND rating <= 5.00),
    review_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Meaningful Indexes to support fast querying and prepare for Stage 3
CREATE INDEX idx_products_category_price ON products(category_id, price);
CREATE INDEX idx_products_price_rating ON products(price, rating);
CREATE INDEX idx_products_approved_rating_price
    ON products(rating DESC, price ASC)
    WHERE is_doctor_approved = TRUE;
CREATE INDEX idx_users_role_username ON users(role, username);
CREATE INDEX idx_health_posts_category ON health_posts(category_id);
CREATE INDEX idx_health_posts_author ON health_posts(author_id);
CREATE INDEX idx_product_recommendations_product ON product_recommendations(product_id);
