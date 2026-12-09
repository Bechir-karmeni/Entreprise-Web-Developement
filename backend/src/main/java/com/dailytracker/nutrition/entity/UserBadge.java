package com.dailytracker.nutrition.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

/** A badge a user earned, kept so the earned date does not change when old logs are edited. */
@Entity
@Table(name = "user_badges")
@IdClass(UserBadge.Key.class)
public class UserBadge {

    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Id
    @Column(name = "badge_key", nullable = false, length = 40)
    private String badgeKey;

    @Column(name = "earned_on", nullable = false)
    private LocalDate earnedOn;

    protected UserBadge() {
        // required by JPA
    }

    public UserBadge(UUID userId, String badgeKey, LocalDate earnedOn) {
        this.userId = userId;
        this.badgeKey = badgeKey;
        this.earnedOn = earnedOn;
    }

    public String getBadgeKey() { return badgeKey; }
    public LocalDate getEarnedOn() { return earnedOn; }

    public static class Key implements Serializable {
        private UUID userId;
        private String badgeKey;

        public Key() {
        }

        public Key(UUID userId, String badgeKey) {
            this.userId = userId;
            this.badgeKey = badgeKey;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(userId, key.userId) && Objects.equals(badgeKey, key.badgeKey);
        }

        @Override
        public int hashCode() {
            return Objects.hash(userId, badgeKey);
        }
    }
}
