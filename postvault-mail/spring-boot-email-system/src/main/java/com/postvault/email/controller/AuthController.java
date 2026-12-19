package com.postvault.email.controller;

import com.postvault.email.dto.RegisterForm;
import com.postvault.email.model.Role;
import com.postvault.email.service.UserService;
import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
public class AuthController {

    private final UserService userService;
    private final Object setupLock = new Object();

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/")
    public String home() {
        if (!userService.hasAnyUsers()) {
            return "redirect:/setup";
        }
        return "redirect:/mail/inbox";
    }

    @GetMapping("/setup")
    public String showSetupForm(Model model) {
        if (userService.hasAnyUsers()) {
            return "redirect:/login";
        }
        model.addAttribute("registerForm", new RegisterForm());
        return "auth/setup";
    }

    @PostMapping("/setup")
    public String processSetup(
            @Valid @ModelAttribute("registerForm") RegisterForm form,
            BindingResult bindingResult,
            RedirectAttributes redirectAttributes
    ) {
        if (bindingResult.hasErrors()) {
            return "auth/setup";
        }
        synchronized (setupLock) {
            if (userService.hasAnyUsers()) {
                return "redirect:/login";
            }
            userService.registerAccount(form.getFullName(), form.getEmail(), form.getPassword(), Role.ADMIN);
        }
        redirectAttributes.addFlashAttribute("statusMessage", "Administrator account created. Please sign in.");
        return "redirect:/login";
    }

    @GetMapping("/login")
    public String showLoginPage() {
        if (!userService.hasAnyUsers()) {
            return "redirect:/setup";
        }
        return "auth/login";
    }

    @GetMapping("/register")
    public String showRegisterForm(Model model) {
        if (!userService.hasAnyUsers()) {
            return "redirect:/setup";
        }
        model.addAttribute("registerForm", new RegisterForm());
        return "auth/register";
    }

    @PostMapping("/register")
    public String processRegister(
            @Valid @ModelAttribute("registerForm") RegisterForm form,
            BindingResult bindingResult,
            Model model,
            RedirectAttributes redirectAttributes
    ) {
        if (bindingResult.hasErrors()) {
            return "auth/register";
        }
        try {
            userService.registerAccount(form.getFullName(), form.getEmail(), form.getPassword(), Role.USER);
            redirectAttributes.addFlashAttribute("statusMessage", "Account registered successfully. Sign in to access your mailbox.");
            return "redirect:/login";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("errorMessage", ex.getMessage());
            return "auth/register";
        }
    }
}
