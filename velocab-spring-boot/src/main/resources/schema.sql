-- VeloCab Online Cab Booking System - MySQL 8+ Relational Schema Reference
-- Hibernate ORM (spring.jpa.hibernate.ddl-auto=update) also creates/updates these tables automatically.

CREATE DATABASE IF NOT EXISTS velocab_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE velocab_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(80) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'RIDER',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drivers (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(80) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  vehicle_class VARCHAR(20) NOT NULL,
  vehicle_model VARCHAR(80) NOT NULL,
  plate_number VARCHAR(20) NOT NULL UNIQUE,
  status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
  rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
  total_trips INT NOT NULL DEFAULT 0,
  current_lat DOUBLE NOT NULL,
  current_lng DOUBLE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  rider_id BIGINT NOT NULL,
  driver_id BIGINT NULL,
  pickup_address VARCHAR(240) NOT NULL,
  pickup_lat DOUBLE NOT NULL,
  pickup_lng DOUBLE NOT NULL,
  dropoff_address VARCHAR(240) NOT NULL,
  dropoff_lat DOUBLE NOT NULL,
  dropoff_lng DOUBLE NOT NULL,
  vehicle_class VARCHAR(20) NOT NULL,
  distance_km DECIMAL(8,2) NOT NULL,
  duration_min INT NOT NULL,
  estimated_fare DECIMAL(10,2) NOT NULL,
  status VARCHAR(25) NOT NULL DEFAULT 'REQUESTED',
  notes VARCHAR(200) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_rider FOREIGN KEY (rider_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_driver FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
  INDEX idx_bookings_rider (rider_id, created_at DESC),
  INDEX idx_bookings_status (status)
);
