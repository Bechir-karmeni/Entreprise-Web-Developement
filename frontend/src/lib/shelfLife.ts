import { localDateIso } from "./foodLog";

/**
 * Typical days a food keeps in the fridge after buying, used to suggest an expiry date.
 * Rough guidance only: the date on the package always wins. Names in English and German.
 */
const SHELF_DAYS: [string[], number][] = [
  [["fish", "salmon", "tuna steak", "fisch", "lachs", "shrimp", "garnelen"], 1],
  [["minced", "mince", "ground beef", "hack"], 1],
  [["chicken", "hähnchen", "huhn", "turkey", "pute"], 2],
  [["beef", "pork", "steak", "rind", "schwein", "lamb", "lamm"], 3],
  [["spinach", "spinat", "salad", "lettuce", "salat", "rucola", "arugula", "berries", "beeren", "strawberr", "erdbeer", "raspberr", "himbeer"], 3],
  [["mushroom", "pilz", "champignon", "avocado", "banana", "banane", "bread", "brot", "herbs", "kräuter"], 4],
  [["milk", "milch", "cream", "sahne", "tofu", "ham", "schinken", "sausage", "wurst", "cooked", "leftover", "reste"], 5],
  [["broccoli", "brokkoli", "zucchini", "courgette", "tomato", "tomate", "cucumber", "gurke", "pepper", "paprika", "green beans", "bohnen"], 5],
  [["yogurt", "yoghurt", "joghurt", "quark", "skyr", "mozzarella", "feta", "cottage"], 7],
  [["cheese", "käse", "butter", "eggs", "egg", "eier", "ei"], 21],
  [["carrot", "karotte", "möhre", "cabbage", "kohl", "apple", "apfel", "orange", "lemon", "zitrone", "celery", "sellerie"], 14],
  [["potato", "kartoffel", "onion", "zwiebel", "garlic", "knoblauch"], 21],
];

/** Days the food usually keeps, or null when it is not a known perishable food. */
export function suggestShelfDays(name: string): number | null {
  const lower = name.trim().toLowerCase();
  if (!lower) return null;
  const words = lower.split(/[^\p{L}]+/u);
  for (const [keys, days] of SHELF_DAYS) {
    for (const key of keys) {
      // Short keys ("ei", "egg") must be a whole word; longer ones may be part of a word ("chicken breast", "Vollmilch").
      if (key.length <= 3 ? words.includes(key) : lower.includes(key)) return days;
    }
  }
  return null;
}

/** ISO date (YYYY-MM-DD) for today plus the given number of days, in the user's time zone. */
export function addDays(days: number, from: Date = new Date()): string {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return localDateIso(date);
}
