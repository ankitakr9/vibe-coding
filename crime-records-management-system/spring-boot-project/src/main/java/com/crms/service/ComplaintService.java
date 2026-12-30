package com.crms.service;

import com.crms.model.*;
import com.crms.repository.ComplaintRepository;
import com.crms.repository.CrimeRecordRepository;
import com.crms.repository.FirRecordRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.Year;
import java.util.List;
import java.util.UUID;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final CrimeRecordRepository crimeRecordRepository;
    private final FirRecordRepository firRecordRepository;
    private final AuditLogService auditLogService;

    public ComplaintService(ComplaintRepository complaintRepository,
                            CrimeRecordRepository crimeRecordRepository,
                            FirRecordRepository firRecordRepository,
                            AuditLogService auditLogService) {
        this.complaintRepository = complaintRepository;
        this.crimeRecordRepository = crimeRecordRepository;
        this.firRecordRepository = firRecordRepository;
        this.auditLogService = auditLogService;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<Complaint> findAll() {
        return complaintRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<Complaint> findByUser(User user) {
        return complaintRepository.findBySubmittedByIdOrderByCreatedAtDesc(user.getId());
    }

    @Transactional(readOnly = true)
    public Complaint findById(Long id) {
        return complaintRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Complaint not found: " + id));
    }

    @Transactional(readOnly = true)
    public long countByStatus(ComplaintStatus status) {
        return complaintRepository.countByStatus(status);
    }

    @Transactional
    public Complaint submit(Complaint complaint, User citizen) {
        String code = "CMP-" + Year.now().getValue() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        complaint.setComplaintId(code);
        complaint.setSubmittedBy(citizen);
        complaint.setStatus(ComplaintStatus.SUBMITTED);
        Complaint saved = complaintRepository.save(complaint);
        auditLogService.record(citizen.getEmail(), citizen.getRole().name(), "SUBMIT_COMPLAINT",
            "Complaint", saved.getComplaintId(), "Citizen filed complaint: " + saved.getTitle());
        return saved;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public Complaint updateStatus(Long id, ComplaintStatus status, String remarks, User admin) {
        Complaint complaint = findById(id);
        complaint.setStatus(status);
        complaint.setAdminRemarks(remarks);
        Complaint saved = complaintRepository.save(complaint);
        auditLogService.record(admin.getEmail(), admin.getRole().name(), "REVIEW_COMPLAINT",
            "Complaint", saved.getComplaintId(), "Set status to " + status);
        return saved;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public FirRecord convertToFir(Long complaintId, String policeStation, User admin) {
        Complaint complaint = findById(complaintId);
        if (complaint.getLinkedFir() != null) {
            return complaint.getLinkedFir();
        }
        String suffix = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        int year = Year.now().getValue();

        CrimeRecord crime = new CrimeRecord();
        crime.setCaseId("CR-" + year + "-" + suffix);
        crime.setTitle(complaint.getTitle());
        crime.setCategory(complaint.getCategory());
        crime.setSeverity(SeverityLevel.MEDIUM);
        crime.setStatus(CaseStatus.OPEN);
        crime.setLocation(complaint.getLocation());
        crime.setIncidentDate(complaint.getIncidentDate());
        crime.setDescription(complaint.getDescription());
        crime.setAssignedOfficer(admin.getFullName());
        crime.setCreatedBy(admin);
        crime = crimeRecordRepository.save(crime);

        FirRecord fir = new FirRecord();
        fir.setFirNumber("FIR-" + year + "-" + suffix);
        fir.setCrimeRecord(crime);
        fir.setPoliceStation(policeStation);
        fir.setFiledByName(complaint.getSubmittedBy().getFullName());
        fir.setOfficerInCharge(admin.getFullName());
        fir.setFiledDate(LocalDate.now());
        fir.setStatus(CaseStatus.OPEN);
        fir.setSummary("Escalated from citizen complaint " + complaint.getComplaintId() + ". " + complaint.getDescription());
        fir = firRecordRepository.save(fir);

        complaint.setStatus(ComplaintStatus.CONVERTED_TO_FIR);
        complaint.setLinkedFir(fir);
        complaint.setAdminRemarks("Converted to official FIR " + fir.getFirNumber());
        complaintRepository.save(complaint);

        auditLogService.record(admin.getEmail(), admin.getRole().name(), "CONVERT_TO_FIR",
            "Complaint", complaint.getComplaintId(), "Escalated to " + fir.getFirNumber() + " / " + crime.getCaseId());
        return fir;
    }
}
