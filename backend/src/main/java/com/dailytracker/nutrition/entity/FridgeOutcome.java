package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.util.UUID;

/** What happened to an item that left the fridge: eaten (USED) or thrown away (WASTED). */
@Entity
@Table(name = "fridge_outcomes")
public class FridgeOutcome {

    public enum Kind { USED, WASTED }

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Kind outcome;

    @Column(name = "recorded_on", nullable = false)
    private LocalDate recordedOn;

    protected FridgeOutcome() {
        // required by JPA
    }

    public FridgeOutcome(UUID userId, String name, Kind outcome, LocalDate recordedOn) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.name = name;
        this.outcome = outcome;
        this.recordedOn = recordedOn;
    }

    public UUID getId() { return id; }
    public Kind getOutcome() { return outcome; }
    public LocalDate getRecordedOn() { return recordedOn; }
}
