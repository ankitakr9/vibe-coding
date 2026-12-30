package com.crms.controller;

import com.crms.model.*;
import com.crms.service.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final CrimeRecordService crimeRecordService;
    private final FirRecordService firRecordService;
    private final ComplaintService complaintService;
    private final AuditLogService auditLogService;
    private final UserService userService;

    public AdminController(CrimeRecordService crimeRecordService,
                           FirRecordService firRecordService,
                           ComplaintService complaintService,
                           AuditLogService auditLogService,
                           UserService userService) {
        this.crimeRecordService = crimeRecordService;
        this.firRecordService = firRecordService;
        this.complaintService = complaintService;
        this.auditLogService = auditLogService;
        this.userService = userService;
    }

    @GetMapping("/dashboard")
    public String dashboard(Model model) {
        model.addAttribute("totalCrimes", crimeRecordService.findAll().size());
        model.addAttribute("openCrimes", crimeRecordService.countByStatus(CaseStatus.OPEN));
        model.addAttribute("totalFirs", firRecordService.findAll().size());
        model.addAttribute("pendingComplaints", complaintService.countByStatus(ComplaintStatus.SUBMITTED));
        model.addAttribute("recentCrimes", crimeRecordService.findAll().stream().limit(6).toList());
        model.addAttribute("recentLogs", auditLogService.findRecent().stream().limit(6).toList());
        return "admin/dashboard";
    }

    @GetMapping("/crimes")
    public String listCrimes(Model model) {
        model.addAttribute("crimes", crimeRecordService.findAll());
        return "admin/crimes";
    }

    @GetMapping("/crimes/new")
    public String newCrimeForm(Model model) {
        model.addAttribute("crime", new CrimeRecord());
        model.addAttribute("severities", SeverityLevel.values());
        model.addAttribute("statuses", CaseStatus.values());
        model.addAttribute("isEdit", false);
        return "admin/crime-form";
    }

    @PostMapping("/crimes")
    public String createCrime(@Valid @ModelAttribute("crime") CrimeRecord crime,
                              BindingResult result,
                              @AuthenticationPrincipal UserDetails principal,
                              Model model,
                              RedirectAttributes redirectAttributes) {
        if (result.hasErrors()) {
            model.addAttribute("severities", SeverityLevel.values());
            model.addAttribute("statuses", CaseStatus.values());
            model.addAttribute("isEdit", false);
            return "admin/crime-form";
        }
        try {
            User actor = userService.getByEmail(principal.getUsername());
            crimeRecordService.create(crime, actor);
            redirectAttributes.addFlashAttribute("success", "Crime record created.");
            return "redirect:/admin/crimes";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("error", ex.getMessage());
            model.addAttribute("severities", SeverityLevel.values());
            model.addAttribute("statuses", CaseStatus.values());
            model.addAttribute("isEdit", false);
            return "admin/crime-form";
        }
    }

    @GetMapping("/crimes/{id}/edit")
    public String editCrimeForm(@PathVariable Long id, Model model) {
        model.addAttribute("crime", crimeRecordService.findById(id));
        model.addAttribute("severities", SeverityLevel.values());
        model.addAttribute("statuses", CaseStatus.values());
        model.addAttribute("isEdit", true);
        return "admin/crime-form";
    }

    @PostMapping("/crimes/{id}")
    public String updateCrime(@PathVariable Long id,
                              @Valid @ModelAttribute("crime") CrimeRecord crime,
                              BindingResult result,
                              @AuthenticationPrincipal UserDetails principal,
                              Model model,
                              RedirectAttributes redirectAttributes) {
        if (result.hasErrors()) {
            model.addAttribute("severities", SeverityLevel.values());
            model.addAttribute("statuses", CaseStatus.values());
            model.addAttribute("isEdit", true);
            return "admin/crime-form";
        }
        User actor = userService.getByEmail(principal.getUsername());
        crimeRecordService.update(id, crime, actor);
        redirectAttributes.addFlashAttribute("success", "Crime record updated.");
        return "redirect:/admin/crimes";
    }

    @PostMapping("/crimes/{id}/delete")
    public String deleteCrime(@PathVariable Long id,
                              @AuthenticationPrincipal UserDetails principal,
                              RedirectAttributes redirectAttributes) {
        User actor = userService.getByEmail(principal.getUsername());
        crimeRecordService.delete(id, actor);
        redirectAttributes.addFlashAttribute("success", "Crime record deleted.");
        return "redirect:/admin/crimes";
    }

    @GetMapping("/firs")
    public String listFirs(Model model) {
        model.addAttribute("firs", firRecordService.findAll());
        return "admin/firs";
    }

    @GetMapping("/firs/new")
    public String newFirForm(Model model) {
        model.addAttribute("fir", new FirRecord());
        model.addAttribute("crimes", crimeRecordService.findAll());
        model.addAttribute("statuses", CaseStatus.values());
        return "admin/fir-form";
    }

    @PostMapping("/firs")
    public String createFir(@Valid @ModelAttribute("fir") FirRecord fir,
                            BindingResult result,
                            @RequestParam Long crimeRecordId,
                            @AuthenticationPrincipal UserDetails principal,
                            Model model,
                            RedirectAttributes redirectAttributes) {
        if (result.hasErrors()) {
            model.addAttribute("crimes", crimeRecordService.findAll());
            model.addAttribute("statuses", CaseStatus.values());
            return "admin/fir-form";
        }
        try {
            User actor = userService.getByEmail(principal.getUsername());
            firRecordService.create(fir, crimeRecordId, actor);
            redirectAttributes.addFlashAttribute("success", "FIR registered successfully.");
            return "redirect:/admin/firs";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("error", ex.getMessage());
            model.addAttribute("crimes", crimeRecordService.findAll());
            model.addAttribute("statuses", CaseStatus.values());
            return "admin/fir-form";
        }
    }

    @PostMapping("/firs/{id}/delete")
    public String deleteFir(@PathVariable Long id,
                            @AuthenticationPrincipal UserDetails principal,
                            RedirectAttributes redirectAttributes) {
        User actor = userService.getByEmail(principal.getUsername());
        firRecordService.delete(id, actor);
        redirectAttributes.addFlashAttribute("success", "FIR deleted.");
        return "redirect:/admin/firs";
    }

    @GetMapping("/complaints")
    public String listComplaints(Model model) {
        model.addAttribute("complaints", complaintService.findAll());
        model.addAttribute("statuses", ComplaintStatus.values());
        return "admin/complaints";
    }

    @PostMapping("/complaints/{id}/status")
    public String updateComplaintStatus(@PathVariable Long id,
                                        @RequestParam ComplaintStatus status,
                                        @RequestParam(required = false) String remarks,
                                        @AuthenticationPrincipal UserDetails principal,
                                        RedirectAttributes redirectAttributes) {
        User admin = userService.getByEmail(principal.getUsername());
        complaintService.updateStatus(id, status, remarks, admin);
        redirectAttributes.addFlashAttribute("success", "Complaint status updated.");
        return "redirect:/admin/complaints";
    }

    @PostMapping("/complaints/{id}/convert-fir")
    public String convertComplaintToFir(@PathVariable Long id,
                                        @RequestParam(defaultValue = "Central Division Station") String policeStation,
                                        @AuthenticationPrincipal UserDetails principal,
                                        RedirectAttributes redirectAttributes) {
        User admin = userService.getByEmail(principal.getUsername());
        FirRecord fir = complaintService.convertToFir(id, policeStation, admin);
        redirectAttributes.addFlashAttribute("success", "Complaint escalated to " + fir.getFirNumber());
        return "redirect:/admin/complaints";
    }

    @GetMapping("/audit-logs")
    public String auditLogs(Model model) {
        model.addAttribute("logs", auditLogService.findRecent());
        return "admin/audit-logs";
    }
}
