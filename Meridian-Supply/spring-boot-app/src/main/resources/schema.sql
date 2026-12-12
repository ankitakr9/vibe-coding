-- Meridian Supply Chain Management System — MySQL 8 Reference Schema
-- Hibernate ORM (ddl-auto=update) also generates/maintains these tables automatically.

CREATE DATABASE IF NOT EXISTS meridian_supply
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE meridian_supply;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(120) NOT NULL,
    department VARCHAR(80) NOT NULL DEFAULT 'Procurement',
    role VARCHAR(20) NOT NULL DEFAULT 'ROLE_USER',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    supplier VARCHAR(100) NOT NULL,
    warehouse_location VARCHAR(60) NOT NULL,
    description VARCHAR(600),
    unit_price DECIMAL(12, 2) NOT NULL,
    stock_quantity INT NOT NULL DEFAULT 0,
    reorder_level INT NOT NULL DEFAULT 10,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_products_category (category),
    INDEX idx_products_active (active)
);

CREATE TABLE IF NOT EXISTS supply_orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(32) NOT NULL UNIQUE,
    buyer_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    total_amount DECIMAL(14, 2) NOT NULL,
    shipping_address VARCHAR(300) NOT NULL,
    notes VARCHAR(400),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    tracking_code VARCHAR(80),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_buyer FOREIGN KEY (buyer_id) REFERENCES users(id),
    CONSTRAINT fk_orders_product FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_orders_buyer (buyer_id),
    INDEX idx_orders_status (status)
);

CREATE TABLE IF NOT EXISTS feedback (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL UNIQUE,
    buyer_id BIGINT NOT NULL,
    rating INT NOT NULL,
    goods_condition VARCHAR(30) NOT NULL,
    comment VARCHAR(800) NOT NULL,
    admin_response VARCHAR(500),
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_feedback_order FOREIGN KEY (order_id) REFERENCES supply_orders(id),
    CONSTRAINT fk_feedback_buyer FOREIGN KEY (buyer_id) REFERENCES users(id),
    INDEX idx_feedback_resolved (resolved)
);
