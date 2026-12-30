-- Crime Records Management System - MySQL 8 Reference Schema
-- Matches Hibernate ORM entity mappings in com.crms.model.*

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    badge_number VARCHAR(40),
    phone VARCHAR(30),
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crime_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    case_id VARCHAR(40) NOT NULL UNIQUE,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(80) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL,
    location VARCHAR(200) NOT NULL,
    incident_date DATE NOT NULL,
    description TEXT NOT NULL,
    penal_section VARCHAR(80),
    suspect_info VARCHAR(255),
    assigned_officer VARCHAR(120) NOT NULL,
    created_by_id BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_crime_created_by FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_crime_case_id (case_id),
    INDEX idx_crime_category (category),
    INDEX idx_crime_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS fir_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    fir_number VARCHAR(40) NOT NULL UNIQUE,
    crime_record_id BIGINT NOT NULL UNIQUE,
    police_station VARCHAR(140) NOT NULL,
    filed_by_name VARCHAR(120) NOT NULL,
    officer_in_charge VARCHAR(120) NOT NULL,
    filed_date DATE NOT NULL,
    summary TEXT NOT NULL,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fir_crime FOREIGN KEY (crime_record_id) REFERENCES crime_records(id) ON DELETE CASCADE,
    INDEX idx_fir_number (fir_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS complaints (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id VARCHAR(40) NOT NULL UNIQUE,
    submitted_by_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(80) NOT NULL,
    location VARCHAR(200) NOT NULL,
    incident_date DATE NOT NULL,
    description TEXT NOT NULL,
    contact_phone VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL,
    admin_remarks TEXT,
    linked_fir_id BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_complaint_user FOREIGN KEY (submitted_by_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_complaint_fir FOREIGN KEY (linked_fir_id) REFERENCES fir_records(id) ON DELETE SET NULL,
    INDEX idx_complaint_id (complaint_id),
    INDEX idx_complaint_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_email VARCHAR(160) NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    action VARCHAR(60) NOT NULL,
    entity_type VARCHAR(40) NOT NULL,
    entity_ref VARCHAR(60) NOT NULL,
    details VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
