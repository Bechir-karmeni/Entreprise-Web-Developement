package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "fridge_items")
public class FridgeItem {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, length = 100)
    private String name;

    /** Best-before or use-by date. Null when the user did not set one. */
    @Column(name = "expires_on")
    private LocalDate expiresOn;

    @Column(name = "added_on", nullable = false, updatable = false)
    private LocalDate addedOn;

    protected FridgeItem() {
        // required by JPA
    }

    public FridgeItem(UUID userId, String name, LocalDate expiresOn, LocalDate addedOn) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.name = name;
        this.expiresOn = expiresOn;
        this.addedOn = addedOn;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getName() { return name; }
    public LocalDate getExpiresOn() { return expiresOn; }
    public LocalDate getAddedOn() { return addedOn; }

    public void setExpiresOn(LocalDate expiresOn) {
        this.expiresOn = expiresOn;
    }
}
