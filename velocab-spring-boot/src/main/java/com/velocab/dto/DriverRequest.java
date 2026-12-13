package com.velocab.dto;

import com.velocab.model.DriverStatus;
import com.velocab.model.VehicleClass;
import jakarta.validation.constraints.*;

public class DriverRequest {

    @NotBlank(message = "Driver name is required")
    @Size(min = 2, max = 80)
    private String fullName;

    @NotBlank(message = "Phone is required")
    @Size(min = 5, max = 30)
    private String phone;

    @NotNull(message = "Vehicle class is required")
    private VehicleClass vehicleClass = VehicleClass.COMFORT;

    @NotBlank(message = "Vehicle model is required")
    @Size(min = 2, max = 80)
    private String vehicleModel;

    @NotBlank(message = "Plate number is required")
    @Pattern(regexp = "^[A-Z0-9 -]{3,20}$", message = "Plate must be 3–20 uppercase letters, digits, spaces, or hyphens")
    private String plateNumber;

    @NotNull
    private DriverStatus status = DriverStatus.AVAILABLE;

    @NotNull
    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    private Double currentLat = 37.7749;

    @NotNull
    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    private Double currentLng = -122.4194;

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public VehicleClass getVehicleClass() { return vehicleClass; }
    public void setVehicleClass(VehicleClass vehicleClass) { this.vehicleClass = vehicleClass; }

    public String getVehicleModel() { return vehicleModel; }
    public void setVehicleModel(String vehicleModel) { this.vehicleModel = vehicleModel; }

    public String getPlateNumber() { return plateNumber; }
    public void setPlateNumber(String plateNumber) { this.plateNumber = plateNumber; }

    public DriverStatus getStatus() { return status; }
    public void setStatus(DriverStatus status) { this.status = status; }

    public Double getCurrentLat() { return currentLat; }
    public void setCurrentLat(Double currentLat) { this.currentLat = currentLat; }

    public Double getCurrentLng() { return currentLng; }
    public void setCurrentLng(Double currentLng) { this.currentLng = currentLng; }
}
