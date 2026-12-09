package com.dailytracker.nutrition.food;

import com.dailytracker.nutrition.entity.Food;

import java.util.EnumSet;
import java.util.Set;

/**
 * A simplified food grade from A (best) to E, calculated per 100 g or 100 ml. It follows the idea of the
 * Nutri-Score (energy and fat count against, protein, fiber and vegetables/fruit/legumes count for) but is NOT the
 * official Nutri-Score, which also needs sugars, saturated fat and salt. The app labels it as simplified.
 */
public final class FoodGrade {

    private static final Set<FoodCategory> PRODUCE = EnumSet.of(FoodCategory.VEGETABLE, FoodCategory.FRUIT, FoodCategory.LEGUME);

    private FoodGrade() {
    }

    /** The grade, or null when the serving is not in grams or millilitres (for example "1 piece"). */
    public static String of(Food food) {
        Integer score = score(food.getServingUnit(), food.getServingSize(), food.getCalories(), food.getFat(),
                food.getProtein(), food.getFiber(), food.getCategory());
        return score == null ? null : letter(score);
    }

    static Integer score(String unit, double servingSize, double calories, double fat, double protein, double fiber, FoodCategory category) {
        String u = unit == null ? "" : unit.trim().toLowerCase();
        if (!(u.equals("g") || u.equals("ml")) || servingSize <= 0) {
            return null;
        }
        double per100 = 100 / servingSize;
        int negative = Math.min(10, (int) (calories * per100 / 80)) + Math.min(10, (int) (fat * per100 / 3));
        int positive = Math.min(5, (int) (protein * per100 / 1.6)) + Math.min(5, (int) (fiber * per100 / 0.9))
                + (category != null && PRODUCE.contains(category) ? 5 : 0);
        return negative - positive;
    }

    static String letter(int score) {
        if (score <= -1) return "A";
        if (score <= 2) return "B";
        if (score <= 10) return "C";
        if (score <= 18) return "D";
        return "E";
    }

    /** Lower is better: A = 0, E = 4. */
    public static int rank(String grade) {
        return grade == null ? 5 : grade.charAt(0) - 'A';
    }
}
