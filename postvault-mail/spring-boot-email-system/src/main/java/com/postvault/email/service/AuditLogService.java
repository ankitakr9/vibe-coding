package com.postvault.email.service;

import com.postvault.email.model.SecurityAuditLog;
import com.postvault.email.repository.SecurityAuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditLogService {

    private final SecurityAuditLogRepository auditRepository;

    public AuditLogService(SecurityAuditLogRepository auditRepository) {
        this.auditRepository = auditRepository;
    }

    @Transactional
    public void record(String actorEmail, String action, String details) {
        String safeActor = (actorEmail == null || actorEmail.isBlank()) ? "system" : actorEmail;
        String safeDetails = details.length() > 500 ? details.substring(0, 500) : details;
        auditRepository.save(new SecurityAuditLog(safeActor, action, safeDetails));
    }

    @Transactional(readOnly = true)
    public List<SecurityAuditLog> recentLogs() {
        return auditRepository.findTop40ByOrderByCreatedAtDesc();
    }
}
