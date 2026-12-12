package com.meridian.supplychain.service;

import com.meridian.supplychain.model.Role;
import com.meridian.supplychain.model.User;
import com.meridian.supplychain.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User getByEmailOrThrow(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("User account not found."));
    }

    @Transactional
    public User registerBuyer(String displayName, String email, String department, String rawPassword) {
        String cleanEmail = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }
        if (rawPassword == null || rawPassword.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }

        User user = new User();
        user.setDisplayName(displayName.trim());
        user.setEmail(cleanEmail);
        user.setDepartment(department != null && !department.isBlank() ? department.trim() : "Procurement");
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(Role.ROLE_USER);
        user.setEnabled(true);
        return userRepository.save(user);
    }
}
