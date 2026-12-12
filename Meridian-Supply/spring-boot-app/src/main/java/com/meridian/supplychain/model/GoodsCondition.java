package com.meridian.supplychain.model;

public enum GoodsCondition {
    INTACT("Intact"),
    MINOR_PACKAGING_WEAR("Minor Packaging Wear"),
    DAMAGED("Damaged"),
    SHORT_SHIPMENT("Short Shipment");

    private final String label;

    GoodsCondition(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
