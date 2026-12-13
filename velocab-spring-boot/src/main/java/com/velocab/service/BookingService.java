package com.velocab.service;

import com.velocab.dto.BookingRequest;
import com.velocab.dto.FareEstimateResponse;
import com.velocab.model.*;
import com.velocab.repository.BookingRepository;
import com.velocab.repository.DriverRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final DriverRepository driverRepository;
    private final LocationPricingService pricingService;

    public BookingService(
            BookingRepository bookingRepository,
            DriverRepository driverRepository,
            LocationPricingService pricingService
    ) {
        this.bookingRepository = bookingRepository;
        this.driverRepository = driverRepository;
        this.pricingService = pricingService;
    }

    @Transactional
    public Booking createBooking(User rider, BookingRequest req) {
        FareEstimateResponse estimate = pricingService.estimateTrip(
                req.getPickupLat(),
                req.getPickupLng(),
                req.getDropoffLat(),
                req.getDropoffLng(),
                req.getVehicleClass()
        );

        Booking booking = new Booking();
        booking.setRider(rider);
        booking.setPickupAddress(req.getPickupAddress().trim());
        booking.setPickupLat(req.getPickupLat());
        booking.setPickupLng(req.getPickupLng());
        booking.setDropoffAddress(req.getDropoffAddress().trim());
        booking.setDropoffLat(req.getDropoffLat());
        booking.setDropoffLng(req.getDropoffLng());
        booking.setVehicleClass(req.getVehicleClass());
        booking.setDistanceKm(estimate.distanceKm());
        booking.setDurationMin(estimate.durationMin());
        booking.setEstimatedFare(estimate.totalFare());
        booking.setStatus(BookingStatus.REQUESTED);
        booking.setNotes(req.getNotes() == null ? "" : req.getNotes().trim());

        return bookingRepository.save(booking);
    }

    @Transactional(readOnly = true)
    public List<Booking> findForRider(User rider) {
        return bookingRepository.findByRiderOrderByCreatedAtDesc(rider);
    }

    @Transactional(readOnly = true)
    public List<Booking> findAllBookings() {
        return bookingRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public Booking getAuthorizedBooking(Long bookingId, User actor) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        boolean isOwner = booking.getRider().getId().equals(actor.getId());
        boolean isAdmin = actor.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new AccessDeniedException("You do not have permission to view this booking.");
        }
        return booking;
    }

    @Transactional
    public void cancelByRider(Long bookingId, User rider) {
        Booking booking = getAuthorizedBooking(bookingId, rider);
        if (!booking.getStatus().isCancellableByRider()) {
            throw new IllegalStateException("This booking can no longer be cancelled.");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        if (booking.getDriver() != null) {
            Driver driver = booking.getDriver();
            driver.setStatus(DriverStatus.AVAILABLE);
            driverRepository.save(driver);
        }
        bookingRepository.save(booking);
    }

    @Transactional
    public void assignDriver(Long bookingId, Long driverId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));
        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new IllegalArgumentException("Driver not found"));

        if (booking.getStatus().isTerminal()) {
            throw new IllegalStateException("Cannot assign a driver to a completed or cancelled booking.");
        }

        // Release previously assigned driver if reassigning
        if (booking.getDriver() != null && !booking.getDriver().getId().equals(driver.getId())) {
            Driver prev = booking.getDriver();
            prev.setStatus(DriverStatus.AVAILABLE);
            driverRepository.save(prev);
        }

        booking.setDriver(driver);
        booking.setStatus(BookingStatus.DRIVER_ASSIGNED);
        driver.setStatus(DriverStatus.ON_TRIP);

        driverRepository.save(driver);
        bookingRepository.save(booking);
    }

    @Transactional
    public void updateBookingStatusByAdmin(Long bookingId, BookingStatus nextStatus) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        booking.setStatus(nextStatus);
        if (booking.getDriver() != null) {
            Driver driver = booking.getDriver();
            if (nextStatus == BookingStatus.COMPLETED) {
                driver.setStatus(DriverStatus.AVAILABLE);
                driver.setTotalTrips(driver.getTotalTrips() + 1);
                driver.setCurrentLat(booking.getDropoffLat());
                driver.setCurrentLng(booking.getDropoffLng());
                driverRepository.save(driver);
            } else if (nextStatus == BookingStatus.CANCELLED) {
                driver.setStatus(DriverStatus.AVAILABLE);
                driverRepository.save(driver);
            }
        }
        bookingRepository.save(booking);
    }

    @Transactional(readOnly = true)
    public long countActiveBookings() {
        return bookingRepository.countByStatusIn(List.of(
                BookingStatus.REQUESTED,
                BookingStatus.DRIVER_ASSIGNED,
                BookingStatus.ARRIVING,
                BookingStatus.IN_PROGRESS
        ));
    }

    @Transactional(readOnly = true)
    public long countCompletedBookings() {
        return bookingRepository.countByStatus(BookingStatus.COMPLETED);
    }

    @Transactional(readOnly = true)
    public BigDecimal totalCompletedRevenue() {
        return bookingRepository.sumCompletedFares();
    }
}
