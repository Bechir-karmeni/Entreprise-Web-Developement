package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/** A friend request. Once ACCEPTED, both users see each other on the leaderboard. */
@Entity
@Table(name = "friendships")
public class Friendship {

    public enum Status { PENDING, ACCEPTED }

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "requester_id", nullable = false, updatable = false)
    private UUID requesterId;

    @Column(name = "addressee_id", nullable = false, updatable = false)
    private UUID addresseeId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Friendship() {
        // required by JPA
    }

    public Friendship(UUID requesterId, UUID addresseeId) {
        this.id = UUID.randomUUID();
        this.requesterId = requesterId;
        this.addresseeId = addresseeId;
        this.status = Status.PENDING;
        this.createdAt = Instant.now();
    }

    public void accept() {
        this.status = Status.ACCEPTED;
    }

    /** The other user in this friendship, seen from the given user. */
    public UUID other(UUID userId) {
        return requesterId.equals(userId) ? addresseeId : requesterId;
    }

    public boolean involves(UUID userId) {
        return requesterId.equals(userId) || addresseeId.equals(userId);
    }

    public UUID getId() { return id; }
    public UUID getRequesterId() { return requesterId; }
    public UUID getAddresseeId() { return addresseeId; }
    public Status getStatus() { return status; }
}
