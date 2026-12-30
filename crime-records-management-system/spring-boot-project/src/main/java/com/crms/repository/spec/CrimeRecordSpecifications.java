package com.crms.repository.spec;

import com.crms.model.CaseStatus;
import com.crms.model.CrimeRecord;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Dynamic Hibernate Criteria API Specification builder for CrimeRecord search.
 * All filter values are bound as parameterized SQL criteria, preventing injection.
 */
public final class CrimeRecordSpecifications {

    private CrimeRecordSpecifications() {}

    public static Specification<CrimeRecord> withFilters(
            String caseId,
            String suspect,
            String keyword,
            LocalDate fromDate,
            LocalDate toDate,
            CaseStatus status) {

        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (caseId != null && !caseId.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("caseId")), "%" + caseId.trim().toLowerCase() + "%"));
            }

            if (suspect != null && !suspect.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("suspectInfo")), "%" + suspect.trim().toLowerCase() + "%"));
            }

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("caseId")), pattern),
                    cb.like(cb.lower(root.get("title")), pattern),
                    cb.like(cb.lower(root.get("category")), pattern),
                    cb.like(cb.lower(root.get("location")), pattern),
                    cb.like(cb.lower(root.get("suspectInfo")), pattern),
                    cb.like(cb.lower(root.get("assignedOfficer")), pattern),
                    cb.like(cb.lower(root.get("description")), pattern)
                ));
            }

            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("incidentDate"), fromDate));
            }

            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("incidentDate"), toDate));
            }

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            if (query != null) {
                query.orderBy(cb.desc(root.get("incidentDate")), cb.desc(root.get("id")));
            }

            return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
