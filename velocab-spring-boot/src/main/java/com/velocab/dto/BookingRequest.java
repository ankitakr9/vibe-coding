package com.velocab.dto;

import com.velocab.model.VehicleClass;
import jakarta.validation.constraints.*;

public class BookingRequest {

    @NotBlank(message = "Pickup address is required")
    @Size(min = 2, max = 240)
    private String pickupAddress;

    @NotNull(message = "Pickup latitude is required")
    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    private Double pickupLat;

    @NotNull(message = "Pickup longitude is required")
    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    private Double pickupLng;

    @NotBlank(message = "Drop-off address is required")
    @Size(min = 2, max = 240)
    private String dropoffAddress;

    @NotNull(message = "Drop-off latitude is required")
    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    private Double dropoffLat;

    @NotNull(message = "Drop-off longitude is required")
    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    private Double dropoffLng;

    @NotNull(message = "Choose a vehicle class")
    private VehicleClass vehicleClass = VehicleClass.COMFORT;

    @Size(max = 200)
    private String notes = "";

    public String getPickupAddress() { return pickupAddress; }
    public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }

    public Double getPickupLat() { return pickupLat; }
    public void setPickupLat(Double pickupLat) { this.pickupLat = pickupLat; }

    public Double getPickupLng() { return pickupLng; }
    public void setPickupLng(Double pickupLng) { this.pickupLng = pickupLng; }

    public String getDropoffAddress() { return dropoffAddress; }
    public void setDropoffAddress(String dropoffAddress) { this.dropoffAddress = dropoffAddress; }

    public Double getDropoffLat() { return dropoffLat; }
    public void setDropoffLat(Double dropoffLat) { this.dropoffLat = dropoffLat; }

    public Double getDropoffLng() { return dropoffLng; }
    public void setDropoffLng(Double dropoffLng) { this.dropoffLng = dropoffLng; }

    public VehicleClass getVehicleClass() { return vehicleClass; }
    public void setVehicleClass(VehicleClass vehicleClass) { this.vehicleClass = vehicleClass; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
