package com.crms.config;

import com.crms.model.*;
import com.crms.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.time.LocalDate;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedDatabase(
            UserRepository userRepository,
            CrimeRecordRepository crimeRepository,
            FirRecordRepository firRepository,
            ComplaintRepository complaintRepository,
            AuditLogRepository auditLogRepository,
            PasswordEncoder passwordEncoder) {
        return args -> {
            if (userRepository.count() > 0) {
                return;
            }

            User admin = new User();
            admin.setFullName("Insp. Rajesh Kulkarni");
            admin.setEmail("admin@crms.gov");
            admin.setPasswordHash(passwordEncoder.encode("Admin@1234"));
            admin.setRole(Role.ROLE_ADMIN);
            admin.setBadgeNumber("BDG-4021");
            admin.setPhone("555-0101");
            admin = userRepository.save(admin);

            User citizen = new User();
            citizen.setFullName("Ananya Deshmukh");
            citizen.setEmail("citizen@crms.gov");
            citizen.setPasswordHash(passwordEncoder.encode("Citizen@1234"));
            citizen.setRole(Role.ROLE_USER);
            citizen.setPhone("555-0194");
            citizen = userRepository.save(citizen);

            CrimeRecord c1 = new CrimeRecord();
            c1.setCaseId("CR-2026-0142");
            c1.setTitle("Commercial Warehouse Break-In at Dockyard Road");
            c1.setCategory("Burglary");
            c1.setSeverity(SeverityLevel.HIGH);
            c1.setStatus(CaseStatus.UNDER_INVESTIGATION);
            c1.setLocation("Sector 14, Dockyard Road");
            c1.setIncidentDate(LocalDate.of(2026, 12, 18));
            c1.setPenalSection("IPC 457 / 380");
            c1.setSuspectInfo("Two unidentified individuals captured on gate CCTV");
            c1.setAssignedOfficer("Insp. Rajesh Kulkarni");
            c1.setDescription("Forced entry reported at electronics storage bay overnight. Serial logs for stolen inventory submitted for tracking.");
            c1.setCreatedBy(admin);
            c1 = crimeRepository.save(c1);

            CrimeRecord c2 = new CrimeRecord();
            c2.setCaseId("CR-2026-0145");
            c2.setTitle("UPI Phishing & Unauthorized Account Transfer");
            c2.setCategory("Cybercrime");
            c2.setSeverity(SeverityLevel.MEDIUM);
            c2.setStatus(CaseStatus.OPEN);
            c2.setLocation("Central Business District");
            c2.setIncidentDate(LocalDate.of(2026, 12, 22));
            c2.setPenalSection("IT Act 66D / IPC 420");
            c2.setSuspectInfo("Beneficiary account traced to mule KYC profile");
            c2.setAssignedOfficer("Sub-Insp. Meera Nair");
            c2.setDescription("Victim received spoofed utility billing SMS resulting in unauthorized transfer of INR 48,500.");
            c2.setCreatedBy(admin);
            c2 = crimeRepository.save(c2);

            CrimeRecord c3 = new CrimeRecord();
            c3.setCaseId("CR-2026-0138");
            c3.setTitle("Two-Wheeler Theft Outside Metro Station");
            c3.setCategory("Auto Theft");
            c3.setSeverity(SeverityLevel.LOW);
            c3.setStatus(CaseStatus.CHARGESHEET_FILED);
            c3.setLocation("Westgate Metro Parking Lot B");
            c3.setIncidentDate(LocalDate.of(2026, 12, 9));
            c3.setPenalSection("IPC 379");
            c3.setSuspectInfo("Suspect apprehended during checkpoint inspection");
            c3.setAssignedOfficer("Insp. Vikram Rathore");
            c3.setDescription("Registered commuter scooter stolen between 09:00 and 18:30. Vehicle recovered intact and charge sheet filed.");
            c3.setCreatedBy(admin);
            c3 = crimeRepository.save(c3);

            FirRecord f1 = new FirRecord();
            f1.setFirNumber("FIR-2026-0881");
            f1.setCrimeRecord(c1);
            f1.setPoliceStation("Harbor Central Police Station");
            f1.setFiledByName("Suresh Mehta");
            f1.setOfficerInCharge("Insp. Rajesh Kulkarni");
            f1.setFiledDate(LocalDate.of(2026, 12, 18));
            f1.setStatus(CaseStatus.UNDER_INVESTIGATION);
            f1.setSummary("First Information Report registered upon receipt of inventory loss statement and CCTV footage.");
            firRepository.save(f1);

            FirRecord f2 = new FirRecord();
            f2.setFirNumber("FIR-2026-0874");
            f2.setCrimeRecord(c3);
            f2.setPoliceStation("Westgate Division Station");
            f2.setFiledByName("Rohan Verma");
            f2.setOfficerInCharge("Insp. Vikram Rathore");
            f2.setFiledDate(LocalDate.of(2026, 12, 10));
            f2.setStatus(CaseStatus.CHARGESHEET_FILED);
            f2.setSummary("Formal FIR logged for vehicle theft. Recovery memo attached prior to court submission.");
            firRepository.save(f2);

            Complaint cmp = new Complaint();
            cmp.setComplaintId("CMP-2026-0311");
            cmp.setSubmittedBy(citizen);
            cmp.setTitle("Repeated Trespassing & Property Damage on Oak Lane");
            cmp.setCategory("Property Damage");
            cmp.setLocation("22 Oak Lane, Greenfield");
            cmp.setIncidentDate(LocalDate.of(2026, 12, 26));
            cmp.setContactPhone("555-0194");
            cmp.setDescription("Rear boundary lock tampered with twice this week. Requesting patrol inspection and formal complaint logging.");
            cmp.setStatus(ComplaintStatus.SUBMITTED);
            complaintRepository.save(cmp);

            auditLogRepository.save(new AuditLog(
                admin.getEmail(), "ROLE_ADMIN", "SEED_RECORD", "CrimeRecord", c1.getCaseId(),
                "Initial crime record and FIR-2026-0881 initialized."
            ));
            auditLogRepository.save(new AuditLog(
                citizen.getEmail(), "ROLE_USER", "SUBMIT_COMPLAINT", "Complaint", cmp.getComplaintId(),
                "Citizen filed complaint for Oak Lane trespassing."
            ));
        };
    }
}
