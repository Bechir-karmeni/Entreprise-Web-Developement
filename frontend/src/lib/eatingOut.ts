/**
 * Typical restaurant and take-away dishes with rough values for one usual portion. Real portions vary a lot,
 * so the app labels these as estimates and offers small / regular / large.
 */
export type DishCategory = "FAST_FOOD" | "ITALIAN" | "ASIAN" | "GERMAN" | "OTHER" | "BAKERY" | "DRINKS";

export interface Dish {
  key: string;
  en: string;
  de: string;
  category: DishCategory;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export const DISHES: Dish[] = [
  { key: "pizza", en: "Pizza Margherita (whole)", de: "Pizza Margherita (ganz)", category: "ITALIAN", kcal: 850, protein: 35, carbs: 110, fat: 28, fiber: 6 },
  { key: "pasta-bolognese", en: "Spaghetti Bolognese", de: "Spaghetti Bolognese", category: "ITALIAN", kcal: 650, protein: 30, carbs: 80, fat: 20, fiber: 6 },
  { key: "lasagne", en: "Lasagne", de: "Lasagne", category: "ITALIAN", kcal: 700, protein: 35, carbs: 55, fat: 37, fiber: 4 },
  { key: "doner", en: "Döner kebab", de: "Döner Kebab", category: "FAST_FOOD", kcal: 650, protein: 35, carbs: 60, fat: 28, fiber: 4 },
  { key: "doner-box", en: "Döner box with fries", de: "Dönerbox mit Pommes", category: "FAST_FOOD", kcal: 850, protein: 38, carbs: 70, fat: 45, fiber: 6 },
  { key: "burger", en: "Burger", de: "Burger", category: "FAST_FOOD", kcal: 550, protein: 28, carbs: 45, fat: 28, fiber: 2 },
  { key: "fries", en: "Fries (medium)", de: "Pommes (mittel)", category: "FAST_FOOD", kcal: 340, protein: 4, carbs: 44, fat: 16, fiber: 4 },
  { key: "falafel-wrap", en: "Falafel wrap", de: "Falafel-Wrap", category: "FAST_FOOD", kcal: 550, protein: 18, carbs: 65, fat: 24, fiber: 9 },
  { key: "burrito", en: "Burrito", de: "Burrito", category: "OTHER", kcal: 750, protein: 32, carbs: 90, fat: 27, fiber: 10 },
  { key: "poke", en: "Poke bowl", de: "Poke Bowl", category: "OTHER", kcal: 600, protein: 30, carbs: 70, fat: 20, fiber: 6 },
  { key: "caesar", en: "Caesar salad with chicken", de: "Caesar Salad mit Hähnchen", category: "OTHER", kcal: 450, protein: 30, carbs: 20, fat: 28, fiber: 4 },
  { key: "gyros", en: "Gyros plate with fries", de: "Gyrosteller mit Pommes", category: "OTHER", kcal: 900, protein: 45, carbs: 70, fat: 48, fiber: 6 },
  { key: "sushi-8", en: "Sushi, 8 maki pieces", de: "Sushi, 8 Maki", category: "ASIAN", kcal: 300, protein: 10, carbs: 55, fat: 4, fiber: 2 },
  { key: "sushi-12", en: "Sushi, 12 mixed pieces", de: "Sushi, 12 gemischte Stücke", category: "ASIAN", kcal: 520, protein: 24, carbs: 90, fat: 7, fiber: 3 },
  { key: "pad-thai", en: "Pad Thai", de: "Pad Thai", category: "ASIAN", kcal: 650, protein: 25, carbs: 80, fat: 25, fiber: 4 },
  { key: "curry", en: "Chicken curry with rice", de: "Hähnchencurry mit Reis", category: "ASIAN", kcal: 700, protein: 35, carbs: 85, fat: 22, fiber: 5 },
  { key: "ramen", en: "Ramen", de: "Ramen", category: "ASIAN", kcal: 600, protein: 28, carbs: 70, fat: 22, fiber: 4 },
  { key: "fried-rice", en: "Fried rice", de: "Gebratener Reis", category: "ASIAN", kcal: 600, protein: 18, carbs: 85, fat: 20, fiber: 3 },
  { key: "currywurst", en: "Currywurst with fries", de: "Currywurst mit Pommes", category: "GERMAN", kcal: 800, protein: 25, carbs: 70, fat: 45, fiber: 5 },
  { key: "schnitzel", en: "Schnitzel with fries", de: "Schnitzel mit Pommes", category: "GERMAN", kcal: 950, protein: 45, carbs: 75, fat: 50, fiber: 5 },
  { key: "bratwurst", en: "Bratwurst in a bun", de: "Bratwurst im Brötchen", category: "GERMAN", kcal: 450, protein: 18, carbs: 30, fat: 28, fiber: 2 },
  { key: "brezel", en: "Butter pretzel", de: "Butterbrezel", category: "BAKERY", kcal: 320, protein: 8, carbs: 50, fat: 10, fiber: 2 },
  { key: "croissant", en: "Croissant", de: "Croissant", category: "BAKERY", kcal: 230, protein: 5, carbs: 26, fat: 12, fiber: 1 },
  { key: "strudel", en: "Apple strudel", de: "Apfelstrudel", category: "BAKERY", kcal: 350, protein: 4, carbs: 45, fat: 16, fiber: 2 },
  { key: "ice-cream", en: "Ice cream, 2 scoops", de: "Eis, 2 Kugeln", category: "BAKERY", kcal: 280, protein: 5, carbs: 32, fat: 14, fiber: 0 },
  { key: "cappuccino", en: "Cappuccino", de: "Cappuccino", category: "DRINKS", kcal: 110, protein: 6, carbs: 9, fat: 5, fiber: 0 },
  { key: "latte", en: "Latte macchiato", de: "Latte macchiato", category: "DRINKS", kcal: 150, protein: 8, carbs: 12, fat: 7, fiber: 0 },
  { key: "cola", en: "Cola, 0.5 L", de: "Cola, 0,5 L", category: "DRINKS", kcal: 210, protein: 0, carbs: 53, fat: 0, fiber: 0 },
  { key: "beer", en: "Beer, 0.5 L", de: "Bier, 0,5 L", category: "DRINKS", kcal: 215, protein: 2, carbs: 18, fat: 0, fiber: 0 },
];

export const PORTIONS = [
  { key: "small", factor: 0.75 },
  { key: "regular", factor: 1 },
  { key: "large", factor: 1.3 },
] as const;

/** Values for one dish at a portion size, rounded like food labels. */
export function scaleDish(dish: Dish, factor: number) {
  const round1 = (value: number) => Math.round(value * factor * 10) / 10;
  return { kcal: Math.round(dish.kcal * factor), protein: round1(dish.protein), carbs: round1(dish.carbs), fat: round1(dish.fat), fiber: round1(dish.fiber) };
}

/** Dishes whose English or German name contains the search text. */
export function searchDishes(query: string, category: DishCategory | "ALL"): Dish[] {
  const q = query.trim().toLowerCase();
  return DISHES.filter((dish) => (category === "ALL" || dish.category === category) && (!q || dish.en.toLowerCase().includes(q) || dish.de.toLowerCase().includes(q)));
}
