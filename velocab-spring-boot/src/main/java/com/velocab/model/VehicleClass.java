package com.velocab.model;

import java.math.BigDecimal;

public enum VehicleClass {
    ECONOMY("VeloCab Go", "Compact hatchback for everyday city rides", 4,
            new BigDecimal("3.50"), new BigDecimal("1.35"), new BigDecimal("0.25"), new BigDecimal("7.00")),
    COMFORT("VeloCab Comfort", "Quiet mid-size sedan with generous legroom", 4,
            new BigDecimal("5.00"), new BigDecimal("1.75"), new BigDecimal("0.35"), new BigDecimal("10.00")),
    SUV("VeloCab XL", "Spacious 6-seat SUV for groups and airport trips", 6,
            new BigDecimal("7.50"), new BigDecimal("2.35"), new BigDecimal("0.45"), new BigDecimal("15.00")),
    PREMIER("VeloCab Premier", "Executive saloon with top-rated chauffeurs", 4,
            new BigDecimal("11.00"), new BigDecimal("3.10"), new BigDecimal("0.60"), new BigDecimal("22.00"));

    private final String displayName;
    private final String description;
    private final int seats;
    private final BigDecimal baseFare;
    private final BigDecimal perKmRate;
    private final BigDecimal perMinRate;
    private final BigDecimal minimumFare;

    VehicleClass(String displayName, String description, int seats,
                 BigDecimal baseFare, BigDecimal perKmRate, BigDecimal perMinRate, BigDecimal minimumFare) {
        this.displayName = displayName;
        this.description = description;
        this.seats = seats;
        this.baseFare = baseFare;
        this.perKmRate = perKmRate;
        this.perMinRate = perMinRate;
        this.minimumFare = minimumFare;
    }

    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
    public int getSeats() { return seats; }
    public BigDecimal getBaseFare() { return baseFare; }
    public BigDecimal getPerKmRate() { return perKmRate; }
    public BigDecimal getPerMinRate() { return perMinRate; }
    public BigDecimal getMinimumFare() { return minimumFare; }
}
