package com.crms.security;

import com.crms.service.AuditLogService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import java.io.IOException;

/**
 * Logs unauthorized RBAC access attempts to MySQL audit_logs via Hibernate
 * before forwarding to the 403 Thymeleaf view.
 */
@Component
public class CustomAccessDeniedHandler implements AccessDeniedHandler {

    private final AuditLogService auditLogService;

    public CustomAccessDeniedHandler(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException) throws IOException, ServletException {

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            String role = auth.getAuthorities().stream()
                .map(Object::toString)
                .findFirst()
                .orElse("UNKNOWN");
            auditLogService.record(
                auth.getName(),
                role,
                "ACCESS_DENIED",
                "Route",
                request.getRequestURI(),
                "Blocked unauthorized " + request.getMethod() + " request."
            );
        }

        response.sendRedirect(request.getContextPath() + "/error/403");
    }
}
