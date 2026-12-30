package com.crms.repository;

import com.crms.model.CaseStatus;
import com.crms.model.CrimeRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface CrimeRecordRepository extends JpaRepository<CrimeRecord, Long>, JpaSpecificationExecutor<CrimeRecord> {

    Optional<CrimeRecord> findByCaseIdIgnoreCase(String caseId);
    boolean existsByCaseIdIgnoreCase(String caseId);
    long countByStatus(CaseStatus status);
    List<CrimeRecord> findAllByOrderByIncidentDateDescCreatedAtDesc();

    @Query("""
        SELECT c FROM CrimeRecord c
        WHERE LOWER(c.caseId) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(c.title) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(c.category) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(c.location) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(c.assignedOfficer) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(c.description) LIKE LOWER(CONCAT('%', :query, '%'))
        ORDER BY c.incidentDate DESC
    """)
    List<CrimeRecord> searchByKeyword(@Param("query") String query);
}
