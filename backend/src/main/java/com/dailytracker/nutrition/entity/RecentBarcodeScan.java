package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** A product the user found by barcode. Scanning the same food again updates the barcode and time. */
@Entity
@Table(name = "recent_barcode_scans")
@IdClass(RecentBarcodeScan.Key.class)
public class RecentBarcodeScan {

    @Id
    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Id
    @Column(name = "food_id", nullable = false, updatable = false)
    private UUID foodId;

    @Column(nullable = false, length = 14)
    private String barcode;

    @Column(name = "scanned_at", nullable = false)
    private Instant scannedAt;

    protected RecentBarcodeScan() {
        // required by JPA
    }

    public RecentBarcodeScan(UUID userId, UUID foodId, String barcode) {
        this.userId = userId;
        this.foodId = foodId;
        touch(barcode);
    }

    public void touch(String barcode) {
        this.barcode = barcode;
        this.scannedAt = Instant.now();
    }

    public UUID getUserId() { return userId; }
    public UUID getFoodId() { return foodId; }
    public String getBarcode() { return barcode; }
    public Instant getScannedAt() { return scannedAt; }

    /** The composite key: user and food. */
    public static class Key implements Serializable {

        private UUID userId;
        private UUID foodId;

        protected Key() {
            // required by JPA
        }

        public Key(UUID userId, UUID foodId) {
            this.userId = userId;
            this.foodId = foodId;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof Key key)) return false;
            return Objects.equals(userId, key.userId) && Objects.equals(foodId, key.foodId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(userId, foodId);
        }
    }
}
