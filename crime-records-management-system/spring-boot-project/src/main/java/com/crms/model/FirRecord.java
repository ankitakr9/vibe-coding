package com.crms.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "fir_records", indexes = {
    @Index(name = "idx_fir_number", columnList = "fir_number")
})
public class FirRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "FIR number is required")
    @Column(name = "fir_number", nullable = false, unique = true, length = 40)
    private String firNumber;

    @NotNull(message = "Linked crime record is required")
    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "crime_record_id", nullable = false, unique = true)
    private CrimeRecord crimeRecord;

    @NotBlank(message = "Police station is required")
    @Column(name = "police_station", nullable = false, length = 140)
    private String policeStation;

    @NotBlank(message = "Filed by name is required")
    @Column(name = "filed_by_name", nullable = false, length = 120)
    private String filedByName;

    @NotBlank(message = "Officer in charge is required")
    @Column(name = "officer_in_charge", nullable = false, length = 120)
    private String officerInCharge;

    @NotNull(message = "Filed date is required")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Column(name = "filed_date", nullable = false)
    private LocalDate filedDate;

    @NotBlank(message = "FIR summary is required")
    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private CaseStatus status = CaseStatus.OPEN;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFirNumber() { return firNumber; }
    public void setFirNumber(String firNumber) { this.firNumber = firNumber; }

    public CrimeRecord getCrimeRecord() { return crimeRecord; }
    public void setCrimeRecord(CrimeRecord crimeRecord) { this.crimeRecord = crimeRecord; }

    public String getPoliceStation() { return policeStation; }
    public void setPoliceStation(String policeStation) { this.policeStation = policeStation; }

    public String getFiledByName() { return filedByName; }
    public void setFiledByName(String filedByName) { this.filedByName = filedByName; }

    public String getOfficerInCharge() { return officerInCharge; }
    public void setOfficerInCharge(String officerInCharge) { this.officerInCharge = officerInCharge; }

    public LocalDate getFiledDate() { return filedDate; }
    public void setFiledDate(LocalDate filedDate) { this.filedDate = filedDate; }

    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }

    public CaseStatus getStatus() { return status; }
    public void setStatus(CaseStatus status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
}
