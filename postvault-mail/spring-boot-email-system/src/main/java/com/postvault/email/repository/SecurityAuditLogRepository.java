package com.postvault.email.repository;

import com.postvault.email.model.SecurityAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SecurityAuditLogRepository extends JpaRepository<SecurityAuditLog, Long> {
    List<SecurityAuditLog> findTop40ByOrderByCreatedAtDesc();
}
