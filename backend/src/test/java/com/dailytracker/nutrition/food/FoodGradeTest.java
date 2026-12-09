package com.dailytracker.nutrition.food;

import com.dailytracker.nutrition.entity.Food;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class FoodGradeTest {

    private static String grade(String name, FoodCategory category, double size, String unit, int kcal, double protein, double carbs, double fat, double fiber) {
        return FoodGrade.of(new Food(name, category, size, unit, kcal, protein, carbs, fat, fiber));
    }

    @Test
    void gradesTypicalFoodsSensibly() {
        assertThat(grade("Broccoli", FoodCategory.VEGETABLE, 100, "g", 35, 2.4, 7, 0.4, 3.3)).isEqualTo("A");
        assertThat(grade("Chicken breast", FoodCategory.PROTEIN, 100, "g", 165, 31, 0, 3.6, 0)).isEqualTo("A");
        assertThat(grade("Rice", FoodCategory.GRAIN, 100, "g", 130, 2.7, 28, 0.3, 0.4)).isEqualTo("B");
        assertThat(grade("Peanut butter", FoodCategory.NUTS_AND_SEEDS, 100, "g", 588, 25, 20, 50, 6)).isEqualTo("C");
        assertThat(grade("Olive oil", FoodCategory.FAT, 100, "g", 884, 0, 0, 100, 0)).isEqualTo("E");
    }

    @Test
    void usesPer100GramsWhateverTheServingSize() {
        assertThat(grade("Oil, tablespoon", FoodCategory.FAT, 10, "g", 88, 0, 0, 10, 0)).isEqualTo("E");
    }

    @Test
    void noGradeForPieces() {
        assertThat(grade("Apple", FoodCategory.FRUIT, 1, "piece", 95, 0.5, 25, 0.3, 4)).isNull();
    }
}
