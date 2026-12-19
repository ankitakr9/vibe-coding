package com.postvault.email.security;

import com.postvault.email.model.Role;
import com.postvault.email.model.UserAccount;
import com.postvault.email.repository.UserAccountRepository;
import com.postvault.email.service.AuditLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    @Bean
    public ApplicationRunner seedAdminFromEnvironment(
            UserAccountRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            @Value("${app.security.admin-bootstrap.email:}") String adminEmail,
            @Value("${app.security.admin-bootstrap.password:}") String adminPassword,
            @Value("${app.security.admin-bootstrap.display-name:System Administrator}") String adminName
    ) {
        return args -> {
            if (userRepository.count() > 0) {
                return;
            }
            if (adminEmail.isBlank() || adminPassword.isBlank()) {
                log.info("No users found. Visit /setup to create the initial administrator account.");
                return;
            }
            String normalizedEmail = adminEmail.trim().toLowerCase();
            UserAccount admin = new UserAccount(
                    adminName.trim(),
                    normalizedEmail,
                    passwordEncoder.encode(adminPassword),
                    Role.ADMIN
            );
            userRepository.save(admin);
            auditLogService.record(normalizedEmail, "ADMIN_BOOTSTRAPPED", "Initial administrator created from environment variables.");
            log.info("Initial administrator account created for {}", normalizedEmail);
        };
    }
}
