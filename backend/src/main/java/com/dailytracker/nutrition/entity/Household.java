package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/** People who share one fridge, shopping list and meal plan. The shared data is stored under the owner's id. */
@Entity
@Table(name = "households")
public class Household {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(name = "owner_user_id", nullable = false, updatable = false)
    private UUID ownerUserId;

    @Column(name = "invite_code", nullable = false, length = 12)
    private String inviteCode;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Household() {
        // required by JPA
    }

    public Household(String name, UUID ownerUserId, String inviteCode) {
        this.id = UUID.randomUUID();
        this.name = name;
        this.ownerUserId = ownerUserId;
        this.inviteCode = inviteCode;
        this.createdAt = Instant.now();
    }

    public void setInviteCode(String inviteCode) { this.inviteCode = inviteCode; }
    public void setName(String name) { this.name = name; }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public UUID getOwnerUserId() { return ownerUserId; }
    public String getInviteCode() { return inviteCode; }
}
