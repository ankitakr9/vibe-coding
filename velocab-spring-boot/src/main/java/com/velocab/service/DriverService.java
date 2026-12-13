package com.velocab.service;

import com.velocab.dto.DriverRequest;
import com.velocab.model.Driver;
import com.velocab.model.DriverStatus;
import com.velocab.repository.DriverRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class DriverService {

    private final DriverRepository driverRepository;

    public DriverService(DriverRepository driverRepository) {
        this.driverRepository = driverRepository;
    }

    @Transactional(readOnly = true)
    public List<Driver> findAll() {
        return driverRepository.findAllByOrderByFullNameAsc();
    }

    @Transactional(readOnly = true)
    public List<Driver> findAvailable() {
        return driverRepository.findByStatusOrderByFullNameAsc(DriverStatus.AVAILABLE);
    }

    @Transactional(readOnly = true)
    public long countAvailable() {
        return driverRepository.countByStatus(DriverStatus.AVAILABLE);
    }

    @Transactional
    public Driver createDriver(DriverRequest req) {
        String plate = req.getPlateNumber().trim().toUpperCase();
        if (driverRepository.existsByPlateNumberIgnoreCase(plate)) {
            throw new IllegalArgumentException("A vehicle with plate number " + plate + " is already registered.");
        }
        Driver driver = new Driver();
        driver.setFullName(req.getFullName().trim());
        driver.setPhone(req.getPhone().trim());
        driver.setVehicleClass(req.getVehicleClass());
        driver.setVehicleModel(req.getVehicleModel().trim());
        driver.setPlateNumber(plate);
        driver.setStatus(req.getStatus());
        driver.setRating(new BigDecimal("5.0"));
        driver.setTotalTrips(0);
        driver.setCurrentLat(req.getCurrentLat());
        driver.setCurrentLng(req.getCurrentLng());
        return driverRepository.save(driver);
    }

    @Transactional
    public void updateStatus(Long driverId, DriverStatus status) {
        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new IllegalArgumentException("Driver not found"));
        driver.setStatus(status);
        driverRepository.save(driver);
    }

    @Transactional
    public void deleteDriver(Long driverId) {
        driverRepository.deleteById(driverId);
    }
}
