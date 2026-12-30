package com.crms.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "crime_records", indexes = {
    @Index(name = "idx_crime_case_id", columnList = "case_id"),
    @Index(name = "idx_crime_category", columnList = "category"),
    @Index(name = "idx_crime_status", columnList = "status")
})
public class CrimeRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Case ID is required")
    @Size(max = 40)
    @Column(name = "case_id", nullable = false, unique = true, length = 40)
    private String caseId;

    @NotBlank(message = "Title is required")
    @Size(max = 180)
    @Column(nullable = false, length = 180)
    private String title;

    @NotBlank(message = "Category is required")
    @Size(max = 80)
    @Column(nullable = false, length = 80)
    private String category;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SeverityLevel severity = SeverityLevel.MEDIUM;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private CaseStatus status = CaseStatus.OPEN;

    @NotBlank(message = "Location is required")
    @Size(max = 200)
    @Column(nullable = false, length = 200)
    private String location;

    @NotNull(message = "Incident date is required")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Column(name = "incident_date", nullable = false)
    private LocalDate incidentDate;

    @NotBlank(message = "Description is required")
    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "penal_section", length = 80)
    private String penalSection;

    @Column(name = "suspect_info", length = 255)
    private String suspectInfo;

    @NotBlank(message = "Assigned officer is required")
    @Column(name = "assigned_officer", nullable = false, length = 120)
    private String assignedOfficer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id")
    private User createdBy;

    @OneToOne(mappedBy = "crimeRecord", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private FirRecord firRecord;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCaseId() { return caseId; }
    public void setCaseId(String caseId) { this.caseId = caseId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public SeverityLevel getSeverity() { return severity; }
    public void setSeverity(SeverityLevel severity) { this.severity = severity; }

    public CaseStatus getStatus() { return status; }
    public void setStatus(CaseStatus status) { this.status = status; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public LocalDate getIncidentDate() { return incidentDate; }
    public void setIncidentDate(LocalDate incidentDate) { this.incidentDate = incidentDate; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getPenalSection() { return penalSection; }
    public void setPenalSection(String penalSection) { this.penalSection = penalSection; }

    public String getSuspectInfo() { return suspectInfo; }
    public void setSuspectInfo(String suspectInfo) { this.suspectInfo = suspectInfo; }

    public String getAssignedOfficer() { return assignedOfficer; }
    public void setAssignedOfficer(String assignedOfficer) { this.assignedOfficer = assignedOfficer; }

    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }

    public FirRecord getFirRecord() { return firRecord; }
    public void setFirRecord(FirRecord firRecord) { this.firRecord = firRecord; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
