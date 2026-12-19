package com.postvault.email.service;

import com.postvault.email.model.Role;
import com.postvault.email.model.UserAccount;
import com.postvault.email.repository.UserAccountRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class UserService {

    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserService(
            UserAccountRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public boolean hasAnyUsers() {
        return userRepository.count() > 0;
    }

    @Transactional(readOnly = true)
    public Optional<UserAccount> findByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email);
    }

    @Transactional(readOnly = true)
    public List<UserAccount> listAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public UserAccount registerAccount(String fullName, String email, String rawPassword, Role role) {
        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("An account with that email address already exists.");
        }
        UserAccount user = new UserAccount(
                fullName.trim(),
                normalizedEmail,
                passwordEncoder.encode(rawPassword),
                role
        );
        UserAccount saved = userRepository.save(user);
        auditLogService.record(normalizedEmail, "ACCOUNT_CREATED", "Created account with role " + role.name());
        return saved;
    }

    @Transactional
    public void toggleAccountEnabled(String actorEmail, Long targetUserId) {
        UserAccount target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        if (target.getEmail().equalsIgnoreCase(actorEmail)) {
            throw new IllegalArgumentException("Administrators cannot disable their own account.");
        }
        target.setEnabled(!target.isEnabled());
        userRepository.save(target);
        auditLogService.record(
                actorEmail,
                target.isEnabled() ? "ACCOUNT_ENABLED" : "ACCOUNT_DISABLED",
                "Updated status for " + target.getEmail()
        );
    }

    @Transactional
    public void updateAccountRole(String actorEmail, Long targetUserId, Role nextRole) {
        UserAccount target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        if (target.getEmail().equalsIgnoreCase(actorEmail) && nextRole != Role.ADMIN) {
            throw new IllegalArgumentException("Administrators cannot remove their own ADMIN role.");
        }
        target.setRole(nextRole);
        userRepository.save(target);
        auditLogService.record(
                actorEmail,
                "ROLE_UPDATED",
                "Changed role for " + target.getEmail() + " to " + nextRole.name()
        );
    }
}
