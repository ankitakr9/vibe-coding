package com.meridian.supplychain.controller;

import com.meridian.supplychain.service.UserService;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/")
    public String home(Authentication authentication) {
        if (authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {
            return "redirect:/admin/dashboard";
        }
        return "redirect:/buyer/catalog";
    }

    @GetMapping("/login")
    public String loginPage() {
        return "auth/login";
    }

    @GetMapping("/register")
    public String registerPage() {
        return "auth/register";
    }

    @PostMapping("/register")
    public String registerBuyer(
            @RequestParam String displayName,
            @RequestParam String email,
            @RequestParam(required = false, defaultValue = "Procurement") String department,
            @RequestParam String password,
            Model model,
            RedirectAttributes redirectAttributes) {
        try {
            userService.registerBuyer(displayName, email, department, password);
            redirectAttributes.addFlashAttribute("successMessage", "Account created. Please sign in.");
            return "redirect:/login";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("errorMessage", ex.getMessage());
            model.addAttribute("displayName", displayName);
            model.addAttribute("email", email);
            model.addAttribute("department", department);
            return "auth/register";
        }
    }
}
