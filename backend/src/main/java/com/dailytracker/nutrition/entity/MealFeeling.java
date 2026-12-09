package com.dailytracker.nutrition.entity;

import com.dailytracker.nutrition.food.MealType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

/** How full and how energetic the user felt after one meal (1 to 5), with an optional note. */
@Entity
@Table(name = "meal_feelings")
@IdClass(MealFeeling.Key.class)
public class MealFeeling {

    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Id
    @Column(name = "log_date", nullable = false)
    private LocalDate logDate;

    @Id
    @Enumerated(EnumType.STRING)
    @Column(name = "meal_type", nullable = false, length = 20)
    private MealType mealType;

    @Column(nullable = false)
    private short fullness;

    @Column(nullable = false)
    private short energy;

    @Column(length = 200)
    private String note;

    protected MealFeeling() {
        // required by JPA
    }

    public MealFeeling(UUID userId, LocalDate logDate, MealType mealType) {
        this.userId = userId;
        this.logDate = logDate;
        this.mealType = mealType;
    }

    public void set(int fullness, int energy, String note) {
        this.fullness = (short) fullness;
        this.energy = (short) energy;
        this.note = note;
    }

    public LocalDate getLogDate() { return logDate; }
    public MealType getMealType() { return mealType; }
    public int getFullness() { return fullness; }
    public int getEnergy() { return energy; }
    public String getNote() { return note; }

    public static class Key implements Serializable {
        private UUID userId;
        private LocalDate logDate;
        private MealType mealType;

        public Key() {
        }

        public Key(UUID userId, LocalDate logDate, MealType mealType) {
            this.userId = userId;
            this.logDate = logDate;
            this.mealType = mealType;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(userId, key.userId) && Objects.equals(logDate, key.logDate)
                    && mealType == key.mealType;
        }

        @Override
        public int hashCode() {
            return Objects.hash(userId, logDate, mealType);
        }
    }
}
