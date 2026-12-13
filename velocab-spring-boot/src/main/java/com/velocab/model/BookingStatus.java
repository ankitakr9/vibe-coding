package com.velocab.model;

public enum BookingStatus {
    REQUESTED("Requested"),
    DRIVER_ASSIGNED("Driver Assigned"),
    ARRIVING("Driver Arriving"),
    IN_PROGRESS("In Progress"),
    COMPLETED("Completed"),
    CANCELLED("Cancelled");

    private final String label;

    BookingStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public boolean isCancellableByRider() {
        return this == REQUESTED || this == DRIVER_ASSIGNED || this == ARRIVING;
    }

    public boolean isTerminal() {
        return this == COMPLETED || this == CANCELLED;
    }
}
