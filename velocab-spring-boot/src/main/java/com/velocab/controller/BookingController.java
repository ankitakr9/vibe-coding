package com.velocab.controller;

import com.velocab.dto.BookingRequest;
import com.velocab.dto.FareEstimateResponse;
import com.velocab.model.Booking;
import com.velocab.model.BookingStatus;
import com.velocab.model.User;
import com.velocab.model.VehicleClass;
import com.velocab.service.BookingService;
import com.velocab.service.DriverService;
import com.velocab.service.LocationPricingService;
import com.velocab.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.security.Principal;
import java.util.List;

@Controller
public class BookingController {

    private final BookingService bookingService;
    private final DriverService driverService;
    private final UserService userService;
    private final LocationPricingService pricingService;

    public BookingController(
            BookingService bookingService,
            DriverService driverService,
            UserService userService,
            LocationPricingService pricingService
    ) {
        this.bookingService = bookingService;
        this.driverService = driverService;
        this.userService = userService;
        this.pricingService = pricingService;
    }

    @GetMapping("/book")
    public String showBookingPage(Model model) {
        BookingRequest defaults = new BookingRequest();
        defaults.setPickupLat(37.7749);
        defaults.setPickupLng(-122.4194);
        defaults.setDropoffLat(37.7955);
        defaults.setDropoffLng(-122.3937);
        model.addAttribute("bookingRequest", defaults);
        model.addAttribute("vehicleClasses", VehicleClass.values());
        model.addAttribute("availableDriverCount", driverService.countAvailable());
        return "book";
    }

    @PostMapping("/book")
    public String submitBooking(
            @Valid @ModelAttribute("bookingRequest") BookingRequest req,
            BindingResult bindingResult,
            Principal principal,
            Model model,
            RedirectAttributes redirectAttributes
    ) {
        if (bindingResult.hasErrors()) {
            model.addAttribute("vehicleClasses", VehicleClass.values());
            model.addAttribute("availableDriverCount", driverService.countAvailable());
            return "book";
        }
        User rider = userService.getByEmail(principal.getName());
        Booking created = bookingService.createBooking(rider, req);
        redirectAttributes.addFlashAttribute("successMessage", "Booking #" + created.getId() + " confirmed.");
        return "redirect:/bookings/" + created.getId();
    }

    @GetMapping("/api/estimate")
    @ResponseBody
    public ResponseEntity<FareEstimateResponse> estimateFare(
            @RequestParam double pickupLat,
            @RequestParam double pickupLng,
            @RequestParam double dropoffLat,
            @RequestParam double dropoffLng,
            @RequestParam(defaultValue = "COMFORT") VehicleClass vehicleClass
    ) {
        if (pickupLat < -90 || pickupLat > 90 || dropoffLat < -90 || dropoffLat > 90
                || pickupLng < -180 || pickupLng > 180 || dropoffLng < -180 || dropoffLng > 180) {
            return ResponseEntity.badRequest().build();
        }
        FareEstimateResponse estimate = pricingService.estimateTrip(
                pickupLat, pickupLng, dropoffLat, dropoffLng, vehicleClass
        );
        return ResponseEntity.ok(estimate);
    }

    @GetMapping("/bookings")
    public String listMyBookings(Principal principal, Model model) {
        User rider = userService.getByEmail(principal.getName());
        List<Booking> bookings = bookingService.findForRider(rider);
        model.addAttribute("bookings", bookings);
        return "bookings";
    }

    @GetMapping("/bookings/{id}")
    public String trackBooking(@PathVariable Long id, Principal principal, Model model) {
        User actor = userService.getByEmail(principal.getName());
        Booking booking = bookingService.getAuthorizedBooking(id, actor);
        FareEstimateResponse breakdown = pricingService.estimateTrip(
                booking.getPickupLat(),
                booking.getPickupLng(),
                booking.getDropoffLat(),
                booking.getDropoffLng(),
                booking.getVehicleClass()
        );
        model.addAttribute("booking", booking);
        model.addAttribute("breakdown", breakdown);
        model.addAttribute("steps", List.of(
                BookingStatus.REQUESTED,
                BookingStatus.DRIVER_ASSIGNED,
                BookingStatus.ARRIVING,
                BookingStatus.IN_PROGRESS,
                BookingStatus.COMPLETED
        ));
        return "booking-track";
    }

    @PostMapping("/bookings/{id}/cancel")
    public String cancelBooking(
            @PathVariable Long id,
            Principal principal,
            RedirectAttributes redirectAttributes
    ) {
        User rider = userService.getByEmail(principal.getName());
        try {
            bookingService.cancelByRider(id, rider);
            redirectAttributes.addFlashAttribute("successMessage", "Booking #" + id + " was cancelled.");
        } catch (IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/bookings/" + id;
    }
}
