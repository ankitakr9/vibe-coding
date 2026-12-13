package com.velocab.service;

import com.velocab.dto.FareEstimateResponse;
import com.velocab.model.VehicleClass;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumMap;
import java.util.Map;

@Service
public class LocationPricingService {

    private static final double EARTH_RADIUS_KM = 6371.0;
    // Urban road network detours average ~1.28x straight-line Haversine distance
    private static final double ROAD_CURVATURE_FACTOR = 1.28;
    // Typical urban average cab speed in km/h
    private static final double AVG_CITY_SPEED_KMH = 30.0;

    public FareEstimateResponse estimateTrip(
            double pickupLat,
            double pickupLng,
            double dropoffLat,
            double dropoffLng,
            VehicleClass vehicleClass
    ) {
        double straightKm = haversineKm(pickupLat, pickupLng, dropoffLat, dropoffLng);
        double roadKm = Math.max(0.5, straightKm * ROAD_CURVATURE_FACTOR);
        BigDecimal distanceKm = BigDecimal.valueOf(roadKm).setScale(2, RoundingMode.HALF_UP);

        int durationMin = Math.max(3, (int) Math.round((roadKm / AVG_CITY_SPEED_KMH) * 60.0) + 2);

        Map<VehicleClass, BigDecimal> faresByClass = new EnumMap<>(VehicleClass.class);
        for (VehicleClass vc : VehicleClass.values()) {
            faresByClass.put(vc, computeTotalFare(vc, distanceKm, durationMin));
        }

        BigDecimal baseFare = vehicleClass.getBaseFare();
        BigDecimal distanceCharge = distanceKm.multiply(vehicleClass.getPerKmRate()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal timeCharge = BigDecimal.valueOf(durationMin)
                .multiply(vehicleClass.getPerMinRate())
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalFare = faresByClass.get(vehicleClass);

        return new FareEstimateResponse(
                distanceKm,
                durationMin,
                baseFare,
                distanceCharge,
                timeCharge,
                totalFare,
                faresByClass
        );
    }

    public BigDecimal computeTotalFare(VehicleClass vc, BigDecimal distanceKm, int durationMin) {
        BigDecimal distCost = distanceKm.multiply(vc.getPerKmRate());
        BigDecimal timeCost = BigDecimal.valueOf(durationMin).multiply(vc.getPerMinRate());
        BigDecimal raw = vc.getBaseFare().add(distCost).add(timeCost).setScale(2, RoundingMode.HALF_UP);
        return raw.compareTo(vc.getMinimumFare()) < 0 ? vc.getMinimumFare() : raw;
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }
}
