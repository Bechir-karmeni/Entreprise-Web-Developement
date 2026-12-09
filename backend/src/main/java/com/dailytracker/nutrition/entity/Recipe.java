package com.dailytracker.nutrition.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "recipes")
public class Recipe {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false)
    private int servings;

    @Column(name = "prep_minutes", nullable = false)
    private int prepMinutes;

    /** Comma-separated tags, for example VEGETARIAN,QUICK. */
    @Column(nullable = false, length = 200)
    private String tags;

    /** One step per line. */
    @Column(nullable = false, length = 3000)
    private String steps;

    @OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<RecipeIngredient> ingredients = new ArrayList<>();

    /** The user who created the recipe; null for the app's starter recipes, which everyone sees. */
    @Column(name = "owner_user_id")
    private UUID ownerUserId;

    protected Recipe() {
        // required by JPA
    }

    /** A recipe created by a user. Ingredients are added with replaceIngredients. */
    public Recipe(UUID ownerUserId, String name, String description, int servings, int prepMinutes, String tags, String steps) {
        this.id = UUID.randomUUID();
        this.ownerUserId = ownerUserId;
        update(name, description, servings, prepMinutes, tags, steps);
    }

    public void update(String name, String description, int servings, int prepMinutes, String tags, String steps) {
        this.name = name;
        this.description = description;
        this.servings = servings;
        this.prepMinutes = prepMinutes;
        this.tags = tags;
        this.steps = steps;
    }

    /** Replaces all ingredients, keeping the given order. */
    public void replaceIngredients(List<Food> foods, List<Double> grams) {
        ingredients.clear();
        for (int i = 0; i < foods.size(); i++) {
            ingredients.add(new RecipeIngredient(this, foods.get(i), grams.get(i), i));
        }
    }

    public UUID getOwnerUserId() { return ownerUserId; }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public int getServings() { return servings; }
    public int getPrepMinutes() { return prepMinutes; }
    public String getTags() { return tags; }
    public String getSteps() { return steps; }
    public List<RecipeIngredient> getIngredients() { return ingredients; }
}
