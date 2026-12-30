-- Sample Seed Data Reference for MySQL
-- Note: Runtime seeding is handled automatically by com.crms.config.DataInitializer
-- so that user passwords are encoded securely with BCryptPasswordEncoder.

-- Example query: search crime records by Case ID or keyword
SELECT cr.case_id, cr.title, cr.category, cr.status, cr.location, fr.fir_number
FROM crime_records cr
LEFT JOIN fir_records fr ON fr.crime_record_id = cr.id
WHERE cr.case_id LIKE CONCAT('%', 'CR-2026', '%')
   OR cr.title LIKE CONCAT('%', 'theft', '%')
ORDER BY cr.incident_date DESC;
