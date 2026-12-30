package com.crms.controller;

import com.crms.model.Complaint;
import com.crms.model.User;
import com.crms.security.CustomUserDetails;
import com.crms.service.ComplaintService;
import com.crms.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/citizen")
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class CitizenController {

    private final ComplaintService complaintService;
    private final UserService userService;

    public CitizenController(ComplaintService complaintService, UserService userService) {
        this.complaintService = complaintService;
        this.userService = userService;
    }

    @GetMapping("/dashboard")
    public String dashboard(@AuthenticationPrincipal CustomUserDetails principal, Model model) {
        User user = userService.getByEmail(principal.getUsername());
        model.addAttribute("complaints", complaintService.findByUser(user));
        model.addAttribute("currentUser", user);
        return "citizen/dashboard";
    }

    @GetMapping("/complaints/new")
    public String newComplaintForm(Model model) {
        model.addAttribute("complaint", new Complaint());
        return "citizen/complaint-form";
    }

    @PostMapping("/complaints")
    public String submitComplaint(@Valid @ModelAttribute("complaint") Complaint complaint,
                                  BindingResult result,
                                  @AuthenticationPrincipal CustomUserDetails principal,
                                  RedirectAttributes redirectAttributes) {
        if (result.hasErrors()) {
            return "citizen/complaint-form";
        }
        User citizen = userService.getByEmail(principal.getUsername());
        Complaint saved = complaintService.submit(complaint, citizen);
        redirectAttributes.addFlashAttribute("success", "Complaint submitted under ID " + saved.getComplaintId());
        return "redirect:/citizen/dashboard";
    }

    @GetMapping("/complaints/{id}")
    public String complaintDetail(@PathVariable Long id,
                                  @AuthenticationPrincipal CustomUserDetails principal,
                                  Model model) {
        Complaint complaint = complaintService.findById(id);
        // Strict ownership enforcement: ROLE_USER can only view their own complaints
        if (!principal.isAdmin() && !complaint.getSubmittedBy().getId().equals(principal.getUserId())) {
            throw new AccessDeniedException("You are not authorized to view this complaint.");
        }
        model.addAttribute("complaint", complaint);
        return "citizen/complaint-detail";
    }
}
