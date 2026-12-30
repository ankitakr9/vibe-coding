package com.crms.service;

import com.crms.model.AuditLog;
import com.crms.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(String actorEmail, String actorRole, String action, String entityType, String entityRef, String details) {
        auditLogRepository.save(new AuditLog(actorEmail, actorRole, action, entityType, entityRef, details));
    }

    @Transactional(readOnly = true)
    public List<AuditLog> findRecent() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }
}
