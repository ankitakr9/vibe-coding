package com.velocab.dto;

import com.velocab.model.VehicleClass;
import java.math.BigDecimal;
import java.util.Map;

public record FareEstimateResponse(
        BigDecimal distanceKm,
        int durationMin,
        BigDecimal baseFare,
        BigDecimal distanceCharge,
        BigDecimal timeCharge,
        BigDecimal totalFare,
        Map<VehicleClass, BigDecimal> faresByClass
) {}
