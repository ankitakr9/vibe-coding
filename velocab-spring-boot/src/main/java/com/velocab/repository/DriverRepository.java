package com.velocab.repository;

import com.velocab.model.Driver;
import com.velocab.model.DriverStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DriverRepository extends JpaRepository<Driver, Long> {
    List<Driver> findByStatusOrderByFullNameAsc(DriverStatus status);
    List<Driver> findAllByOrderByFullNameAsc();
    long countByStatus(DriverStatus status);
    boolean existsByPlateNumberIgnoreCase(String plateNumber);
}
