package com.crms.repository.spec;

import com.crms.model.CaseStatus;
import com.crms.model.CrimeRecord;
import com.crms.model.FirRecord;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Dynamic Hibernate Criteria API Specification builder for FirRecord search.
 * Joins the linked CrimeRecord so FIRs can be filtered by Case ID and suspect details.
 */
public final class FirRecordSpecifications {

    private FirRecordSpecifications() {}

    public static Specification<FirRecord> withFilters(
            String caseIdOrFir,
            String suspect,
            String keyword,
            LocalDate fromDate,
            LocalDate toDate,
            CaseStatus status) {

        return (root, query, cb) -> {
            Join<FirRecord, CrimeRecord> crime = root.join("crimeRecord", JoinType.INNER);
            List<Predicate> predicates = new ArrayList<>();

            if (caseIdOrFir != null && !caseIdOrFir.isBlank()) {
                String pattern = "%" + caseIdOrFir.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(crime.get("caseId")), pattern),
                    cb.like(cb.lower(root.get("firNumber")), pattern)
                ));
            }

            if (suspect != null && !suspect.isBlank()) {
                predicates.add(cb.like(cb.lower(crime.get("suspectInfo")), "%" + suspect.trim().toLowerCase() + "%"));
            }

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("firNumber")), pattern),
                    cb.like(cb.lower(crime.get("caseId")), pattern),
                    cb.like(cb.lower(crime.get("title")), pattern),
                    cb.like(cb.lower(crime.get("suspectInfo")), pattern),
                    cb.like(cb.lower(root.get("policeStation")), pattern),
                    cb.like(cb.lower(root.get("filedByName")), pattern),
                    cb.like(cb.lower(root.get("officerInCharge")), pattern),
                    cb.like(cb.lower(root.get("summary")), pattern)
                ));
            }

            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("filedDate"), fromDate));
            }

            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("filedDate"), toDate));
            }

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            if (query != null) {
                query.orderBy(cb.desc(root.get("filedDate")), cb.desc(root.get("id")));
            }

            return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
