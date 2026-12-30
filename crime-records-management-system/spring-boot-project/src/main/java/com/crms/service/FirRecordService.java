package com.crms.service;

import com.crms.model.CaseStatus;
import com.crms.model.CrimeRecord;
import com.crms.model.FirRecord;
import com.crms.model.User;
import com.crms.repository.CrimeRecordRepository;
import com.crms.repository.FirRecordRepository;
import com.crms.repository.spec.FirRecordSpecifications;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
public class FirRecordService {

    private final FirRecordRepository firRecordRepository;
    private final CrimeRecordRepository crimeRecordRepository;
    private final AuditLogService auditLogService;

    public FirRecordService(FirRecordRepository firRecordRepository,
                            CrimeRecordRepository crimeRecordRepository,
                            AuditLogService auditLogService) {
        this.firRecordRepository = firRecordRepository;
        this.crimeRecordRepository = crimeRecordRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<FirRecord> findAll() {
        return firRecordRepository.findAllByOrderByFiledDateDescCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public FirRecord findById(Long id) {
        return firRecordRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("FIR not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public List<FirRecord> search(String query) {
        if (query == null || query.isBlank()) {
            return findAll();
        }
        return firRecordRepository.searchByKeyword(query.trim());
    }

    @Transactional(readOnly = true)
    public List<FirRecord> dynamicSearch(
            String caseIdOrFir,
            String suspect,
            String keyword,
            LocalDate fromDate,
            LocalDate toDate,
            CaseStatus status) {
        return firRecordRepository.findAll(
            FirRecordSpecifications.withFilters(caseIdOrFir, suspect, keyword, fromDate, toDate, status)
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public FirRecord create(FirRecord fir, Long crimeRecordId, User actor) {
        if (firRecordRepository.existsByFirNumberIgnoreCase(fir.getFirNumber())) {
            throw new IllegalArgumentException("FIR number already exists: " + fir.getFirNumber());
        }
        if (firRecordRepository.existsByCrimeRecordId(crimeRecordId)) {
            throw new IllegalArgumentException("Selected crime record already has an FIR.");
        }
        CrimeRecord crime = crimeRecordRepository.findById(crimeRecordId)
            .orElseThrow(() -> new IllegalArgumentException("Crime record not found."));
        fir.setCrimeRecord(crime);
        FirRecord saved = firRecordRepository.save(fir);
        auditLogService.record(actor.getEmail(), actor.getRole().name(), "ISSUE_FIR",
            "FirRecord", saved.getFirNumber(), "Linked FIR to case " + crime.getCaseId());
        return saved;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public void delete(Long id, User actor) {
        FirRecord existing = findById(id);
        String ref = existing.getFirNumber();
        firRecordRepository.delete(existing);
        auditLogService.record(actor.getEmail(), actor.getRole().name(), "DELETE_FIR",
            "FirRecord", ref, "Deleted FIR record.");
    }
}
