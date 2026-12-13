package com.velocab.controller;

import com.velocab.dto.DriverRequest;
import com.velocab.model.BookingStatus;
import com.velocab.model.DriverStatus;
import com.velocab.model.VehicleClass;
import com.velocab.service.BookingService;
import com.velocab.service.DriverService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final BookingService bookingService;
    private final DriverService driverService;

    public AdminController(BookingService bookingService, DriverService driverService) {
        this.bookingService = bookingService;
        this.driverService = driverService;
    }

    @GetMapping
    public String dashboard(Model model) {
        populateAdminModel(model);
        if (!model.containsAttribute("driverRequest")) {
            model.addAttribute("driverRequest", new DriverRequest());
        }
        return "admin-dashboard";
    }

    @PostMapping("/bookings/{bookingId}/assign")
    public String assignDriver(
            @PathVariable Long bookingId,
            @RequestParam Long driverId,
            RedirectAttributes redirectAttributes
    ) {
        try {
            bookingService.assignDriver(bookingId, driverId);
            redirectAttributes.addFlashAttribute("successMessage", "Driver assigned to booking #" + bookingId + ".");
        } catch (RuntimeException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin";
    }

    @PostMapping("/bookings/{bookingId}/status")
    public String updateBookingStatus(
            @PathVariable Long bookingId,
            @RequestParam BookingStatus status,
            RedirectAttributes redirectAttributes
    ) {
        try {
            bookingService.updateBookingStatusByAdmin(bookingId, status);
            redirectAttributes.addFlashAttribute("successMessage",
                    "Booking #" + bookingId + " updated to " + status.getLabel() + ".");
        } catch (RuntimeException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin";
    }

    @PostMapping("/drivers")
    public String addDriver(
            @Valid @ModelAttribute("driverRequest") DriverRequest req,
            BindingResult bindingResult,
            Model model,
            RedirectAttributes redirectAttributes
    ) {
        if (bindingResult.hasErrors()) {
            populateAdminModel(model);
            return "admin-dashboard";
        }
        try {
            driverService.createDriver(req);
            redirectAttributes.addFlashAttribute("successMessage", "Driver " + req.getFullName() + " added to fleet.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/admin";
    }

    @PostMapping("/drivers/{driverId}/status")
    public String updateDriverStatus(
            @PathVariable Long driverId,
            @RequestParam DriverStatus status,
            RedirectAttributes redirectAttributes
    ) {
        driverService.updateStatus(driverId, status);
        redirectAttributes.addFlashAttribute("successMessage", "Driver status updated.");
        return "redirect:/admin";
    }

    @PostMapping("/drivers/{driverId}/delete")
    public String deleteDriver(@PathVariable Long driverId, RedirectAttributes redirectAttributes) {
        driverService.deleteDriver(driverId);
        redirectAttributes.addFlashAttribute("successMessage", "Driver removed from fleet.");
        return "redirect:/admin";
    }

    private void populateAdminModel(Model model) {
        model.addAttribute("bookings", bookingService.findAllBookings());
        model.addAttribute("drivers", driverService.findAll());
        model.addAttribute("availableDrivers", driverService.findAvailable());
        model.addAttribute("activeBookingsCount", bookingService.countActiveBookings());
        model.addAttribute("availableDriversCount", driverService.countAvailable());
        model.addAttribute("completedBookingsCount", bookingService.countCompletedBookings());
        model.addAttribute("totalRevenue", bookingService.totalCompletedRevenue());
        model.addAttribute("vehicleClasses", VehicleClass.values());
        model.addAttribute("driverStatuses", DriverStatus.values());
    }
}
