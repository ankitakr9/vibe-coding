package com.crms.service;

import com.crms.model.CaseStatus;
import com.crms.model.CrimeRecord;
import com.crms.model.User;
import com.crms.repository.CrimeRecordRepository;
import com.crms.repository.spec.CrimeRecordSpecifications;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
public class CrimeRecordService {

    private final CrimeRecordRepository crimeRecordRepository;
    private final AuditLogService auditLogService;

    public CrimeRecordService(CrimeRecordRepository crimeRecordRepository, AuditLogService auditLogService) {
        this.crimeRecordRepository = crimeRecordRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<CrimeRecord> findAll() {
        return crimeRecordRepository.findAllByOrderByIncidentDateDescCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public CrimeRecord findById(Long id) {
        return crimeRecordRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Crime record not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public List<CrimeRecord> search(String query) {
        if (query == null || query.isBlank()) {
            return findAll();
        }
        return crimeRecordRepository.searchByKeyword(query.trim());
    }

    @Transactional(readOnly = true)
    public List<CrimeRecord> dynamicSearch(
            String caseId,
            String suspect,
            String keyword,
            LocalDate fromDate,
            LocalDate toDate,
            CaseStatus status) {
        return crimeRecordRepository.findAll(
            CrimeRecordSpecifications.withFilters(caseId, suspect, keyword, fromDate, toDate, status)
        );
    }

    @Transactional(readOnly = true)
    public long countByStatus(CaseStatus status) {
        return crimeRecordRepository.countByStatus(status);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public CrimeRecord create(CrimeRecord record, User actor) {
        if (crimeRecordRepository.existsByCaseIdIgnoreCase(record.getCaseId())) {
            throw new IllegalArgumentException("Case ID already exists: " + record.getCaseId());
        }
        record.setCreatedBy(actor);
        CrimeRecord saved = crimeRecordRepository.save(record);
        auditLogService.record(actor.getEmail(), actor.getRole().name(), "CREATE_CRIME",
            "CrimeRecord", saved.getCaseId(), "Created crime record: " + saved.getTitle());
        return saved;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public CrimeRecord update(Long id, CrimeRecord updated, User actor) {
        CrimeRecord existing = findById(id);
        existing.setTitle(updated.getTitle());
        existing.setCategory(updated.getCategory());
        existing.setSeverity(updated.getSeverity());
        existing.setStatus(updated.getStatus());
        existing.setLocation(updated.getLocation());
        existing.setIncidentDate(updated.getIncidentDate());
        existing.setPenalSection(updated.getPenalSection());
        existing.setSuspectInfo(updated.getSuspectInfo());
        existing.setAssignedOfficer(updated.getAssignedOfficer());
        existing.setDescription(updated.getDescription());
        CrimeRecord saved = crimeRecordRepository.save(existing);
        auditLogService.record(actor.getEmail(), actor.getRole().name(), "UPDATE_CRIME",
            "CrimeRecord", saved.getCaseId(), "Updated status to " + saved.getStatus());
        return saved;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void delete(Long id, User actor) {
        CrimeRecord existing = findById(id);
        String ref = existing.getCaseId();
        crimeRecordRepository.delete(existing);
        auditLogService.record(actor.getEmail(), actor.getRole().name(), "DELETE_CRIME",
            "CrimeRecord", ref, "Removed crime record permanently.");
    }
}
