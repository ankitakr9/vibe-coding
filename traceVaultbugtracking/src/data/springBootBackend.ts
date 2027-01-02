import type { SourceFileEntry } from '../types';

export const SPRING_BOOT_BACKEND_FILES: SourceFileEntry[] = [
  {
    path: 'pom.xml',
    category: 'Build & Config',
    language: 'xml',
    summary: 'Maven dependencies for Spring Boot 3.2, Hibernate/JPA, MySQL, Thymeleaf, and Spring Security.',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.2.5</version>
        <relativePath/>
    </parent>

    <groupId>com.tracevault</groupId>
    <artifactId>bug-tracking-system</artifactId>
    <version>1.0.0</version>
    <name>TraceVault Bug Tracking System</name>
    <description>Bug tracking system built with Spring Boot, MySQL, Thymeleaf, Spring Security, and Hibernate ORM.</description>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-thymeleaf</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.thymeleaf.extras</groupId>
            <artifactId>thymeleaf-extras-springsecurity6</artifactId>
        </dependency>
        <dependency>
            <groupId>com.mysql</groupId>
            <artifactId>mysql-connector-j</artifactId>
            <scope>runtime</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>
`,
  },
  {
    path: 'src/main/resources/application.properties',
    category: 'Build & Config',
    language: 'properties',
    summary: 'MySQL datasource, Hibernate ORM dialect/DDL settings, and Thymeleaf configuration.',
    content: `# Server
server.port=8080

# MySQL Database Connection
spring.datasource.url=jdbc:mysql://localhost:3306/tracevault_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=\${DB_PASSWORD:your_mysql_password}
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

# Hibernate ORM / JPA
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.format_sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect
spring.jpa.open-in-view=false

# Schema Initialization
spring.sql.init.mode=always
spring.sql.init.schema-locations=classpath:schema.sql

# Thymeleaf
spring.thymeleaf.cache=false
spring.thymeleaf.encoding=UTF-8
`,
  },
  {
    path: 'README.md',
    category: 'Build & Config',
    language: 'markdown',
    summary: 'Setup guide to run this Maven project locally against MySQL 8.',
    content: `# TraceVault — Bug Tracking System

Tech stack: **Java 17**, **Spring Boot 3.2.5**, **MySQL 8**, **Thymeleaf**, **Spring Security 6**, **Hibernate ORM (Spring Data JPA)**.

## Prerequisites
- JDK 17+
- Apache Maven 3.9+
- MySQL Server 8.0+

## Quick Start
1. Create the MySQL database:
   \`\`\`sql
   CREATE DATABASE tracevault_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   \`\`\`
2. Configure your database credentials via environment variable or in \`src/main/resources/application.properties\`:
   \`\`\`bash
   export DB_PASSWORD=your_mysql_password
   \`\`\`
3. Run the application:
   \`\`\`bash
   mvn spring-boot:run
   \`\`\`
4. Open \`http://localhost:8080\`.

## Seeded Demo Accounts
| Role | Email | Password |
| --- | --- | --- |
| Admin | \`admin@tracevault.dev\` | \`Admin@123\` |
| Developer | \`maya.lin@tracevault.dev\` | \`Dev@1234\` |
| Reporter | \`jordan.kim@tracevault.dev\` | \`Rep@1234\` |
`,
  },
  {
    path: 'src/main/resources/schema.sql',
    category: 'SQL Schema',
    language: 'sql',
    summary: 'Normalized MySQL 8 schema for users, projects, bugs, comments, and audit history.',
    content: `CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL,
    job_title VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS projects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(16) NOT NULL UNIQUE,
    name VARCHAR(140) NOT NULL,
    description TEXT NOT NULL,
    lead_id BIGINT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_projects_lead FOREIGN KEY (lead_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bugs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bug_key VARCHAR(32) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    steps_to_reproduce TEXT NOT NULL,
    environment VARCHAR(120) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(24) NOT NULL DEFAULT 'MEDIUM',
    project_id BIGINT NOT NULL,
    reporter_id BIGINT NOT NULL,
    assignee_id BIGINT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_bugs_status (status),
    INDEX idx_bugs_priority (priority),
    INDEX idx_bugs_project (project_id),
    CONSTRAINT fk_bugs_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE RESTRICT,
    CONSTRAINT fk_bugs_reporter FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_bugs_assignee FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bug_comments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bug_id BIGINT NOT NULL,
    author_id BIGINT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_comments_bug FOREIGN KEY (bug_id) REFERENCES bugs(id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bug_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bug_id BIGINT NOT NULL,
    actor_name VARCHAR(120) NOT NULL,
    field_name VARCHAR(64) NOT NULL,
    old_value VARCHAR(255) NOT NULL,
    new_value VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_bug FOREIGN KEY (bug_id) REFERENCES bugs(id) ON DELETE CASCADE
) ENGINE=InnoDB;
`,
  },
  {
    path: 'src/main/java/com/tracevault/BugTrackerApplication.java',
    category: 'Build & Config',
    language: 'java',
    summary: 'Spring Boot application entry point.',
    content: `package com.tracevault;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class BugTrackerApplication {

    public static void main(String[] args) {
        SpringApplication.run(BugTrackerApplication.class, args);
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/Role.java',
    category: 'Entities',
    language: 'java',
    summary: 'Spring Security authority roles stored on users.',
    content: `package com.tracevault.entity;

public enum Role {
    ROLE_ADMIN,
    ROLE_DEVELOPER,
    ROLE_REPORTER
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/BugStatus.java',
    category: 'Entities',
    language: 'java',
    summary: 'Lifecycle states for tracked bugs.',
    content: `package com.tracevault.entity;

public enum BugStatus {
    OPEN("Open"),
    IN_PROGRESS("In Progress"),
    IN_REVIEW("In Review"),
    RESOLVED("Resolved"),
    CLOSED("Closed");

    private final String label;

    BugStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/BugPriority.java',
    category: 'Entities',
    language: 'java',
    summary: 'Severity / priority classifications for triage.',
    content: `package com.tracevault.entity;

public enum BugPriority {
    LOW("Low"),
    MEDIUM("Medium"),
    HIGH("High"),
    CRITICAL("Critical");

    private final String label;

    BugPriority(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/User.java',
    category: 'Entities',
    language: 'java',
    summary: 'Hibernate entity representing authenticated administrators, developers, and reporters.',
    content: `package com.tracevault.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Role role;

    @Column(name = "job_title", nullable = false, length = 100)
    private String jobTitle;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public String getJobTitle() { return jobTitle; }
    public void setJobTitle(String jobTitle) { this.jobTitle = jobTitle; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getCreatedAt() { return createdAt; }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/Project.java',
    category: 'Entities',
    language: 'java',
    summary: 'Hibernate entity for software projects managed by admins.',
    content: `package com.tracevault.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "projects")
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 16)
    private String code;

    @Column(nullable = false, length = 140)
    private String name;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lead_id")
    private User lead;

    @Column(nullable = false, length = 24)
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code.toUpperCase(); }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public User getLead() { return lead; }
    public void setLead(User lead) { this.lead = lead; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/Bug.java',
    category: 'Entities',
    language: 'java',
    summary: 'Core Hibernate entity with project, reporter, assignee, comments, and history relationships.',
    content: `package com.tracevault.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "bugs")
public class Bug {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "bug_key", nullable = false, unique = true, length = 32)
    private String bugKey;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "steps_to_reproduce", nullable = false, columnDefinition = "TEXT")
    private String stepsToReproduce;

    @Column(nullable = false, length = 120)
    private String environment;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private BugStatus status = BugStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private BugPriority priority = BugPriority.MEDIUM;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id", nullable = false)
    private User reporter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignee_id")
    private User assignee;

    @OneToMany(mappedBy = "bug", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC")
    private List<BugComment> comments = new ArrayList<>();

    @OneToMany(mappedBy = "bug", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt DESC")
    private List<BugHistory> history = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getBugKey() { return bugKey; }
    public void setBugKey(String bugKey) { this.bugKey = bugKey; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStepsToReproduce() { return stepsToReproduce; }
    public void setStepsToReproduce(String stepsToReproduce) { this.stepsToReproduce = stepsToReproduce; }
    public String getEnvironment() { return environment; }
    public void setEnvironment(String environment) { this.environment = environment; }
    public BugStatus getStatus() { return status; }
    public void setStatus(BugStatus status) { this.status = status; }
    public BugPriority getPriority() { return priority; }
    public void setPriority(BugPriority priority) { this.priority = priority; }
    public Project getProject() { return project; }
    public void setProject(Project project) { this.project = project; }
    public User getReporter() { return reporter; }
    public void setReporter(User reporter) { this.reporter = reporter; }
    public User getAssignee() { return assignee; }
    public void setAssignee(User assignee) { this.assignee = assignee; }
    public List<BugComment> getComments() { return comments; }
    public List<BugHistory> getHistory() { return history; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/BugComment.java',
    category: 'Entities',
    language: 'java',
    summary: 'Hibernate entity for discussion comments attached to a bug.',
    content: `package com.tracevault.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "bug_comments")
public class BugComment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bug_id", nullable = false)
    private Bug bug;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Bug getBug() { return bug; }
    public void setBug(Bug bug) { this.bug = bug; }
    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public Instant getCreatedAt() { return createdAt; }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/entity/BugHistory.java',
    category: 'Entities',
    language: 'java',
    summary: 'Immutable audit trail recording status, priority, and assignee transitions.',
    content: `package com.tracevault.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "bug_history")
public class BugHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bug_id", nullable = false)
    private Bug bug;

    @Column(name = "actor_name", nullable = false, length = 120)
    private String actorName;

    @Column(name = "field_name", nullable = false, length = 64)
    private String fieldName;

    @Column(name = "old_value", nullable = false)
    private String oldValue;

    @Column(name = "new_value", nullable = false)
    private String newValue;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public BugHistory() {}

    public BugHistory(Bug bug, String actorName, String fieldName, String oldValue, String newValue) {
        this.bug = bug;
        this.actorName = actorName;
        this.fieldName = fieldName;
        this.oldValue = oldValue;
        this.newValue = newValue;
    }

    public Long getId() { return id; }
    public Bug getBug() { return bug; }
    public String getActorName() { return actorName; }
    public String getFieldName() { return fieldName; }
    public String getOldValue() { return oldValue; }
    public String getNewValue() { return newValue; }
    public Instant getCreatedAt() { return createdAt; }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/repository/BugRepository.java',
    category: 'Repositories',
    language: 'java',
    summary: 'Spring Data JPA repository with parameterized JPQL search by ID, key, status, priority, and project.',
    content: `package com.tracevault.repository;

import com.tracevault.entity.Bug;
import com.tracevault.entity.BugPriority;
import com.tracevault.entity.BugStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface BugRepository extends JpaRepository<Bug, Long> {

    Optional<Bug> findByBugKeyIgnoreCase(String bugKey);

    long countByStatus(BugStatus status);

    long countByProjectId(Long projectId);

    @Query("""
        SELECT b FROM Bug b
        JOIN FETCH b.project p
        JOIN FETCH b.reporter r
        LEFT JOIN FETCH b.assignee a
        WHERE (:query IS NULL OR :query = ''
               OR LOWER(b.bugKey) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(b.title) LIKE LOWER(CONCAT('%', :query, '%'))
               OR CAST(b.id AS string) = :query)
          AND (:status IS NULL OR b.status = :status)
          AND (:priority IS NULL OR b.priority = :priority)
          AND (:projectId IS NULL OR p.id = :projectId)
        ORDER BY b.updatedAt DESC
        """)
    List<Bug> search(
        @Param("query") String query,
        @Param("status") BugStatus status,
        @Param("priority") BugPriority priority,
        @Param("projectId") Long projectId
    );
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/repository/ProjectRepository.java',
    category: 'Repositories',
    language: 'java',
    summary: 'Spring Data JPA repository for projects.',
    content: `package com.tracevault.repository;

import com.tracevault.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    Optional<Project> findByCodeIgnoreCase(String code);
    boolean existsByCodeIgnoreCase(String code);
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/repository/UserRepository.java',
    category: 'Repositories',
    language: 'java',
    summary: 'Spring Data JPA repository for users and role filtering.',
    content: `package com.tracevault.repository;

import com.tracevault.entity.Role;
import com.tracevault.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    List<User> findByRoleInAndActiveTrueOrderByFullNameAsc(List<Role> roles);
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/config/SecurityConfig.java',
    category: 'Security',
    language: 'java',
    summary: 'Spring Security 6 filter chain with BCrypt password hashing and role-based route protection.',
    content: `package com.tracevault.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/login", "/css/**", "/js/**").permitAll()
                .requestMatchers("/admin/**").hasRole("ADMIN")
                .requestMatchers("/bugs/*/assign").hasAnyRole("ADMIN", "DEVELOPER")
                .requestMatchers("/bugs/*/status").hasAnyRole("ADMIN", "DEVELOPER")
                .anyRequest().authenticated()
            )
            .formLogin(form -> form
                .loginPage("/login")
                .defaultSuccessUrl("/", true)
                .failureUrl("/login?error=true")
                .permitAll()
            )
            .logout(logout -> logout
                .logoutSuccessUrl("/login?logout=true")
                .invalidateHttpSession(true)
                .deleteCookies("JSESSIONID")
                .permitAll()
            );

        return http.build();
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/service/CustomUserDetailsService.java',
    category: 'Security',
    language: 'java',
    summary: 'Bridges Hibernate User entities into Spring Security authentication.',
    content: `package com.tracevault.service;

import com.tracevault.entity.User;
import com.tracevault.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));

        return org.springframework.security.core.userdetails.User
            .withUsername(user.getEmail())
            .password(user.getPasswordHash())
            .authorities(List.of(new SimpleGrantedAuthority(user.getRole().name())))
            .disabled(!user.isActive())
            .build();
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/config/DataInitializer.java',
    category: 'Security',
    language: 'java',
    summary: 'Idempotently seeds initial Admin, Developer, and Reporter accounts with BCrypt hashes.',
    content: `package com.tracevault.config;

import com.tracevault.entity.Project;
import com.tracevault.entity.Role;
import com.tracevault.entity.User;
import com.tracevault.repository.ProjectRepository;
import com.tracevault.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
        UserRepository userRepository,
        ProjectRepository projectRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) return;

        User admin = createUser("Elena Rostova", "admin@tracevault.dev", "Admin@123", Role.ROLE_ADMIN, "Engineering Director");
        User dev1 = createUser("Maya Lin", "maya.lin@tracevault.dev", "Dev@1234", Role.ROLE_DEVELOPER, "Staff Backend Engineer");
        createUser("Devon Brooks", "devon.brooks@tracevault.dev", "Dev@1234", Role.ROLE_DEVELOPER, "Platform Engineer");
        createUser("Jordan Kim", "jordan.kim@tracevault.dev", "Rep@1234", Role.ROLE_REPORTER, "QA Analyst");

        Project core = new Project();
        core.setCode("CORE");
        core.setName("Core Ledger API");
        core.setDescription("Primary payment processing and transaction reconciliation services.");
        core.setLead(dev1);
        projectRepository.save(core);

        Project web = new Project();
        web.setCode("PORTAL");
        web.setName("Customer Portal");
        web.setDescription("Web application for account statements, billing controls, and team access.");
        web.setLead(admin);
        projectRepository.save(web);
    }

    private User createUser(String name, String email, String rawPassword, Role role, String title) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setJobTitle(title);
        return userRepository.save(u);
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/service/BugService.java',
    category: 'Services',
    language: 'java',
    summary: 'Transactional Hibernate service handling bug CRUD, assignment, status transitions, comments, and audit trail.',
    content: `package com.tracevault.service;

import com.tracevault.entity.*;
import com.tracevault.repository.BugRepository;
import com.tracevault.repository.ProjectRepository;
import com.tracevault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class BugService {

    private final BugRepository bugRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

    public BugService(BugRepository bugRepository, ProjectRepository projectRepository, UserRepository userRepository) {
        this.bugRepository = bugRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<Bug> search(String query, BugStatus status, BugPriority priority, Long projectId) {
        return bugRepository.search(query == null ? null : query.trim(), status, priority, projectId);
    }

    @Transactional(readOnly = true)
    public Bug getById(Long id) {
        return bugRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Bug not found: " + id));
    }

    @Transactional
    public Bug createBug(
        Long projectId,
        String title,
        String description,
        String stepsToReproduce,
        String environment,
        BugPriority priority,
        Long assigneeId,
        User reporter
    ) {
        Project project = projectRepository.findById(projectId)
            .orElseThrow(() -> new IllegalArgumentException("Project not found"));

        long seq = bugRepository.count() + 101;
        Bug bug = new Bug();
        bug.setBugKey(project.getCode() + "-" + seq);
        bug.setProject(project);
        bug.setTitle(title);
        bug.setDescription(description);
        bug.setStepsToReproduce(stepsToReproduce);
        bug.setEnvironment(environment);
        bug.setPriority(priority);
        bug.setStatus(BugStatus.OPEN);
        bug.setReporter(reporter);

        if (assigneeId != null) {
            User assignee = userRepository.findById(assigneeId).orElse(null);
            bug.setAssignee(assignee);
        }

        Bug saved = bugRepository.save(bug);
        saved.getHistory().add(new BugHistory(saved, reporter.getFullName(), "Created", "-", saved.getBugKey()));
        return saved;
    }

    @Transactional
    public Bug updateStatus(Long bugId, BugStatus newStatus, User actor) {
        Bug bug = getById(bugId);
        if (bug.getStatus() != newStatus) {
            String previous = bug.getStatus().getLabel();
            bug.setStatus(newStatus);
            bug.getHistory().add(new BugHistory(bug, actor.getFullName(), "Status", previous, newStatus.getLabel()));
        }
        return bugRepository.save(bug);
    }

    @Transactional
    public Bug assignDeveloper(Long bugId, Long assigneeId, User actor) {
        Bug bug = getById(bugId);
        String previous = bug.getAssignee() == null ? "Unassigned" : bug.getAssignee().getFullName();
        User next = assigneeId == null ? null : userRepository.findById(assigneeId).orElse(null);
        bug.setAssignee(next);
        String nextLabel = next == null ? "Unassigned" : next.getFullName();
        if (!previous.equals(nextLabel)) {
            bug.getHistory().add(new BugHistory(bug, actor.getFullName(), "Assignee", previous, nextLabel));
        }
        return bugRepository.save(bug);
    }

    @Transactional
    public void addComment(Long bugId, String body, User author) {
        Bug bug = getById(bugId);
        BugComment comment = new BugComment();
        comment.setBug(bug);
        comment.setAuthor(author);
        comment.setBody(body);
        bug.getComments().add(comment);
        bugRepository.save(bug);
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/service/ProjectService.java',
    category: 'Services',
    language: 'java',
    summary: 'Admin project management service enforcing unique project codes.',
    content: `package com.tracevault.service;

import com.tracevault.entity.Project;
import com.tracevault.entity.User;
import com.tracevault.repository.ProjectRepository;
import com.tracevault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

    public ProjectService(ProjectRepository projectRepository, UserRepository userRepository) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<Project> listAll() {
        return projectRepository.findAll();
    }

    @Transactional
    public Project create(String code, String name, String description, Long leadId) {
        String normalized = code.trim().toUpperCase();
        if (projectRepository.existsByCodeIgnoreCase(normalized)) {
            throw new IllegalArgumentException("Project code already exists: " + normalized);
        }
        Project p = new Project();
        p.setCode(normalized);
        p.setName(name.trim());
        p.setDescription(description.trim());
        if (leadId != null) {
            User lead = userRepository.findById(leadId).orElse(null);
            p.setLead(lead);
        }
        return projectRepository.save(p);
    }

    @Transactional
    public Project toggleArchive(Long id) {
        Project p = projectRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Project not found"));
        p.setStatus("ACTIVE".equals(p.getStatus()) ? "ARCHIVED" : "ACTIVE");
        return projectRepository.save(p);
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/controller/BugController.java',
    category: 'Controllers',
    language: 'java',
    summary: 'MVC controller serving bug list, search, creation form, status updates, and developer assignment.',
    content: `package com.tracevault.controller;

import com.tracevault.entity.*;
import com.tracevault.repository.UserRepository;
import com.tracevault.service.BugService;
import com.tracevault.service.ProjectService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@Controller
@RequestMapping("/bugs")
public class BugController {

    private final BugService bugService;
    private final ProjectService projectService;
    private final UserRepository userRepository;

    public BugController(BugService bugService, ProjectService projectService, UserRepository userRepository) {
        this.bugService = bugService;
        this.projectService = projectService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public String listBugs(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) BugStatus status,
        @RequestParam(required = false) BugPriority priority,
        @RequestParam(required = false) Long projectId,
        Model model
    ) {
        model.addAttribute("bugs", bugService.search(q, status, priority, projectId));
        model.addAttribute("projects", projectService.listAll());
        model.addAttribute("statuses", BugStatus.values());
        model.addAttribute("priorities", BugPriority.values());
        model.addAttribute("q", q);
        model.addAttribute("selectedStatus", status);
        model.addAttribute("selectedPriority", priority);
        model.addAttribute("selectedProjectId", projectId);
        return "bugs/list";
    }

    @GetMapping("/new")
    public String newBugForm(Model model) {
        model.addAttribute("projects", projectService.listAll());
        model.addAttribute("priorities", BugPriority.values());
        model.addAttribute("developers", userRepository.findByRoleInAndActiveTrueOrderByFullNameAsc(
            List.of(Role.ROLE_ADMIN, Role.ROLE_DEVELOPER)));
        return "bugs/form";
    }

    @PostMapping
    public String createBug(
        @RequestParam Long projectId,
        @RequestParam String title,
        @RequestParam String description,
        @RequestParam String stepsToReproduce,
        @RequestParam String environment,
        @RequestParam BugPriority priority,
        @RequestParam(required = false) Long assigneeId,
        @AuthenticationPrincipal UserDetails principal
    ) {
        User reporter = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        Bug saved = bugService.createBug(projectId, title, description, stepsToReproduce, environment, priority, assigneeId, reporter);
        return "redirect:/bugs/" + saved.getId();
    }

    @GetMapping("/{id}")
    public String viewBug(@PathVariable Long id, Model model) {
        model.addAttribute("bug", bugService.getById(id));
        model.addAttribute("statuses", BugStatus.values());
        model.addAttribute("developers", userRepository.findByRoleInAndActiveTrueOrderByFullNameAsc(
            List.of(Role.ROLE_ADMIN, Role.ROLE_DEVELOPER)));
        return "bugs/detail";
    }

    @PostMapping("/{id}/status")
    public String updateStatus(
        @PathVariable Long id,
        @RequestParam BugStatus status,
        @AuthenticationPrincipal UserDetails principal
    ) {
        User actor = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        bugService.updateStatus(id, status, actor);
        return "redirect:/bugs/" + id;
    }

    @PostMapping("/{id}/assign")
    public String assignDeveloper(
        @PathVariable Long id,
        @RequestParam(required = false) Long assigneeId,
        @AuthenticationPrincipal UserDetails principal
    ) {
        User actor = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        bugService.assignDeveloper(id, assigneeId, actor);
        return "redirect:/bugs/" + id;
    }

    @PostMapping("/{id}/comments")
    public String addComment(
        @PathVariable Long id,
        @RequestParam String body,
        @AuthenticationPrincipal UserDetails principal
    ) {
        User author = userRepository.findByEmailIgnoreCase(principal.getUsername()).orElseThrow();
        bugService.addComment(id, body, author);
        return "redirect:/bugs/" + id;
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/controller/AdminProjectController.java',
    category: 'Controllers',
    language: 'java',
    summary: 'Admin-only MVC controller for creating and archiving software projects.',
    content: `package com.tracevault.controller;

import com.tracevault.entity.Role;
import com.tracevault.repository.UserRepository;
import com.tracevault.service.ProjectService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@Controller
@RequestMapping("/admin/projects")
@PreAuthorize("hasRole('ADMIN')")
public class AdminProjectController {

    private final ProjectService projectService;
    private final UserRepository userRepository;

    public AdminProjectController(ProjectService projectService, UserRepository userRepository) {
        this.projectService = projectService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public String listProjects(Model model) {
        model.addAttribute("projects", projectService.listAll());
        model.addAttribute("leads", userRepository.findByRoleInAndActiveTrueOrderByFullNameAsc(
            List.of(Role.ROLE_ADMIN, Role.ROLE_DEVELOPER)));
        return "admin/projects";
    }

    @PostMapping
    public String createProject(
        @RequestParam String code,
        @RequestParam String name,
        @RequestParam String description,
        @RequestParam(required = false) Long leadId
    ) {
        projectService.create(code, name, description, leadId);
        return "redirect:/admin/projects";
    }

    @PostMapping("/{id}/toggle")
    public String toggleProjectStatus(@PathVariable Long id) {
        projectService.toggleArchive(id);
        return "redirect:/admin/projects";
    }
}
`,
  },
  {
    path: 'src/main/java/com/tracevault/controller/AuthController.java',
    category: 'Controllers',
    language: 'java',
    summary: 'Renders login page and dashboard summary.',
    content: `package com.tracevault.controller;

import com.tracevault.entity.BugStatus;
import com.tracevault.repository.BugRepository;
import com.tracevault.repository.ProjectRepository;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class AuthController {

    private final BugRepository bugRepository;
    private final ProjectRepository projectRepository;

    public AuthController(BugRepository bugRepository, ProjectRepository projectRepository) {
        this.bugRepository = bugRepository;
        this.projectRepository = projectRepository;
    }

    @GetMapping("/login")
    public String login() {
        return "auth/login";
    }

    @GetMapping("/")
    public String dashboard(Model model) {
        model.addAttribute("totalBugs", bugRepository.count());
        model.addAttribute("openCount", bugRepository.countByStatus(BugStatus.OPEN));
        model.addAttribute("inProgressCount", bugRepository.countByStatus(BugStatus.IN_PROGRESS));
        model.addAttribute("resolvedCount", bugRepository.countByStatus(BugStatus.RESOLVED));
        model.addAttribute("projectCount", projectRepository.count());
        model.addAttribute("recentBugs", bugRepository.search(null, null, null, null));
        return "dashboard";
    }
}
`,
  },
];
