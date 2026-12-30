package com.crms.repository;

import com.crms.model.FirRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface FirRecordRepository extends JpaRepository<FirRecord, Long>, JpaSpecificationExecutor<FirRecord> {

    Optional<FirRecord> findByFirNumberIgnoreCase(String firNumber);
    boolean existsByFirNumberIgnoreCase(String firNumber);
    boolean existsByCrimeRecordId(Long crimeRecordId);
    List<FirRecord> findAllByOrderByFiledDateDescCreatedAtDesc();

    @Query("""
        SELECT f FROM FirRecord f
        JOIN FETCH f.crimeRecord c
        WHERE LOWER(f.firNumber) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(c.caseId) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(f.policeStation) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(f.filedByName) LIKE LOWER(CONCAT('%', :query, '%'))
           OR LOWER(f.summary) LIKE LOWER(CONCAT('%', :query, '%'))
        ORDER BY f.filedDate DESC
    """)
    List<FirRecord> searchByKeyword(@Param("query") String query);
}
