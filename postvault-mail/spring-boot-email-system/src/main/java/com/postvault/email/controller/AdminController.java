package com.postvault.email.controller;

import com.postvault.email.dto.RegisterForm;
import com.postvault.email.model.Role;
import com.postvault.email.service.AuditLogService;
import com.postvault.email.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserService userService;
    private final AuditLogService auditLogService;

    public AdminController(UserService userService, AuditLogService auditLogService) {
        this.userService = userService;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/users")
    public String listUsers(Model model) {
        model.addAttribute("users", userService.listAllUsers());
        model.addAttribute("auditLogs", auditLogService.recentLogs());
        model.addAttribute("newUserForm", new RegisterForm());
        return "admin/users";
    }

    @PostMapping("/users/create")
    public String createUser(
            @Valid @ModelAttribute("newUserForm") RegisterForm form,
            BindingResult bindingResult,
            @RequestParam(value = "role", defaultValue = "USER") Role role,
            Model model,
            RedirectAttributes redirectAttributes
    ) {
        if (bindingResult.hasErrors()) {
            model.addAttribute("users", userService.listAllUsers());
            model.addAttribute("auditLogs", auditLogService.recentLogs());
            return "admin/users";
        }
        try {
            userService.registerAccount(form.getFullName(), form.getEmail(), form.getPassword(), role);
            redirectAttributes.addFlashAttribute("statusMessage", "Account created for " + form.getEmail());
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/users";
    }

    @PostMapping("/users/{id}/toggle")
    public String toggleUser(
            @PathVariable Long id,
            Authentication authentication,
            RedirectAttributes redirectAttributes
    ) {
        try {
            userService.toggleAccountEnabled(authentication.getName(), id);
            redirectAttributes.addFlashAttribute("statusMessage", "Account status updated.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/users";
    }

    @PostMapping("/users/{id}/role")
    public String updateRole(
            @PathVariable Long id,
            @RequestParam("role") Role role,
            Authentication authentication,
            RedirectAttributes redirectAttributes
    ) {
        try {
            userService.updateAccountRole(authentication.getName(), id, role);
            redirectAttributes.addFlashAttribute("statusMessage", "Account role updated to " + role.name() + ".");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin/users";
    }
}
