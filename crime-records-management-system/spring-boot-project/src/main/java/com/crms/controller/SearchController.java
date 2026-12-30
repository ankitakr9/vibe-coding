package com.crms.controller;

import com.crms.model.CaseStatus;
import com.crms.service.CrimeRecordService;
import com.crms.service.FirRecordService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import java.time.LocalDate;
import java.util.Collections;

@Controller
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class SearchController {

    private final CrimeRecordService crimeRecordService;
    private final FirRecordService firRecordService;

    public SearchController(CrimeRecordService crimeRecordService, FirRecordService firRecordService) {
        this.crimeRecordService = crimeRecordService;
        this.firRecordService = firRecordService;
    }

    @GetMapping("/search")
    public String search(
            @RequestParam(name = "caseId", required = false, defaultValue = "") String caseId,
            @RequestParam(name = "suspect", required = false, defaultValue = "") String suspect,
            @RequestParam(name = "q", required = false, defaultValue = "") String keyword,
            @RequestParam(name = "fromDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(name = "toDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(name = "status", required = false) CaseStatus status,
            @RequestParam(name = "type", required = false, defaultValue = "ALL") String recordType,
            Model model) {

        String normalizedType = recordType == null ? "ALL" : recordType.trim().toUpperCase();
        boolean includeCrimes = "ALL".equals(normalizedType) || "CRIMES".equals(normalizedType);
        boolean includeFirs = "ALL".equals(normalizedType) || "FIRS".equals(normalizedType);

        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            model.addAttribute("error", "From date cannot be later than To date.");
            model.addAttribute("crimeResults", Collections.emptyList());
            model.addAttribute("firResults", Collections.emptyList());
        } else {
            model.addAttribute("crimeResults", includeCrimes
                ? crimeRecordService.dynamicSearch(caseId, suspect, keyword, fromDate, toDate, status)
                : Collections.emptyList());
            model.addAttribute("firResults", includeFirs
                ? firRecordService.dynamicSearch(caseId, suspect, keyword, fromDate, toDate, status)
                : Collections.emptyList());
        }

        model.addAttribute("caseId", caseId.trim());
        model.addAttribute("suspect", suspect.trim());
        model.addAttribute("query", keyword.trim());
        model.addAttribute("fromDate", fromDate);
        model.addAttribute("toDate", toDate);
        model.addAttribute("selectedStatus", status);
        model.addAttribute("recordType", normalizedType);
        model.addAttribute("statuses", CaseStatus.values());
        return "search/results";
    }
}
