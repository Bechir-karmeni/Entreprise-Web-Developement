/**
 * Regional produce in Germany by month (fresh from the field or from regional storage), simplified from
 * common German seasonal calendars. match is the English word used to find recipe ingredients.
 */
export interface Produce {
  key: string;
  en: string;
  de: string;
  kind: "VEGETABLE" | "FRUIT";
  months: number[];
  match: string;
}

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const PRODUCE: Produce[] = [
  { key: "apple", en: "Apples", de: "Äpfel", kind: "FRUIT", months: [1, 2, 3, 4, 5, 8, 9, 10, 11, 12], match: "apple" },
  { key: "pear", en: "Pears", de: "Birnen", kind: "FRUIT", months: [8, 9, 10, 11], match: "pear" },
  { key: "strawberry", en: "Strawberries", de: "Erdbeeren", kind: "FRUIT", months: [5, 6, 7], match: "strawberr" },
  { key: "cherry", en: "Cherries", de: "Kirschen", kind: "FRUIT", months: [6, 7, 8], match: "cherr" },
  { key: "plum", en: "Plums", de: "Pflaumen", kind: "FRUIT", months: [7, 8, 9, 10], match: "plum" },
  { key: "raspberry", en: "Raspberries", de: "Himbeeren", kind: "FRUIT", months: [6, 7, 8, 9], match: "raspberr" },
  { key: "blueberry", en: "Blueberries", de: "Heidelbeeren", kind: "FRUIT", months: [7, 8, 9], match: "blueberr" },
  { key: "rhubarb", en: "Rhubarb", de: "Rhabarber", kind: "VEGETABLE", months: [4, 5, 6], match: "rhubarb" },
  { key: "asparagus", en: "Asparagus", de: "Spargel", kind: "VEGETABLE", months: [4, 5, 6], match: "asparagus" },
  { key: "spinach", en: "Spinach", de: "Spinat", kind: "VEGETABLE", months: [3, 4, 5, 6, 9, 10, 11], match: "spinach" },
  { key: "lettuce", en: "Lettuce", de: "Kopfsalat", kind: "VEGETABLE", months: [5, 6, 7, 8, 9, 10], match: "lettuce" },
  { key: "lambs-lettuce", en: "Lamb's lettuce", de: "Feldsalat", kind: "VEGETABLE", months: [1, 2, 3, 10, 11, 12], match: "lamb's lettuce" },
  { key: "kale", en: "Kale", de: "Grünkohl", kind: "VEGETABLE", months: [1, 2, 11, 12], match: "kale" },
  { key: "brussels", en: "Brussels sprouts", de: "Rosenkohl", kind: "VEGETABLE", months: [1, 2, 3, 10, 11, 12], match: "brussels" },
  { key: "red-cabbage", en: "Red cabbage", de: "Rotkohl", kind: "VEGETABLE", months: [1, 2, 3, 8, 9, 10, 11, 12], match: "red cabbage" },
  { key: "white-cabbage", en: "White cabbage", de: "Weißkohl", kind: "VEGETABLE", months: [1, 2, 3, 6, 7, 8, 9, 10, 11, 12], match: "cabbage" },
  { key: "carrot", en: "Carrots", de: "Karotten", kind: "VEGETABLE", months: [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12], match: "carrot" },
  { key: "potato", en: "Potatoes", de: "Kartoffeln", kind: "VEGETABLE", months: ALL, match: "potato" },
  { key: "onion", en: "Onions", de: "Zwiebeln", kind: "VEGETABLE", months: ALL, match: "onion" },
  { key: "leek", en: "Leeks", de: "Lauch", kind: "VEGETABLE", months: [1, 2, 3, 4, 8, 9, 10, 11, 12], match: "leek" },
  { key: "beetroot", en: "Beetroot", de: "Rote Bete", kind: "VEGETABLE", months: [1, 2, 3, 7, 8, 9, 10, 11, 12], match: "beet" },
  { key: "pumpkin", en: "Pumpkin", de: "Kürbis", kind: "VEGETABLE", months: [8, 9, 10, 11], match: "pumpkin" },
  { key: "zucchini", en: "Zucchini", de: "Zucchini", kind: "VEGETABLE", months: [6, 7, 8, 9], match: "zucchini" },
  { key: "tomato", en: "Tomatoes", de: "Tomaten", kind: "VEGETABLE", months: [7, 8, 9, 10], match: "tomato" },
  { key: "cucumber", en: "Cucumbers", de: "Gurken", kind: "VEGETABLE", months: [6, 7, 8, 9], match: "cucumber" },
  { key: "pepper", en: "Bell peppers", de: "Paprika", kind: "VEGETABLE", months: [7, 8, 9, 10], match: "pepper" },
  { key: "broccoli", en: "Broccoli", de: "Brokkoli", kind: "VEGETABLE", months: [6, 7, 8, 9, 10], match: "broccoli" },
  { key: "cauliflower", en: "Cauliflower", de: "Blumenkohl", kind: "VEGETABLE", months: [6, 7, 8, 9, 10], match: "cauliflower" },
  { key: "green-beans", en: "Green beans", de: "Grüne Bohnen", kind: "VEGETABLE", months: [7, 8, 9], match: "green bean" },
  { key: "peas", en: "Peas", de: "Erbsen", kind: "VEGETABLE", months: [6, 7, 8], match: "pea" },
  { key: "radish", en: "Radishes", de: "Radieschen", kind: "VEGETABLE", months: [4, 5, 6, 7, 8, 9], match: "radish" },
  { key: "kohlrabi", en: "Kohlrabi", de: "Kohlrabi", kind: "VEGETABLE", months: [5, 6, 7, 8, 9, 10], match: "kohlrabi" },
  { key: "celeriac", en: "Celeriac", de: "Knollensellerie", kind: "VEGETABLE", months: [1, 2, 3, 9, 10, 11, 12], match: "celer" },
  { key: "parsnip", en: "Parsnips", de: "Pastinaken", kind: "VEGETABLE", months: [1, 2, 3, 10, 11, 12], match: "parsnip" },
  { key: "corn", en: "Sweet corn", de: "Mais", kind: "VEGETABLE", months: [8, 9, 10], match: "corn" },
  { key: "mushroom", en: "Mushrooms", de: "Champignons", kind: "VEGETABLE", months: ALL, match: "mushroom" },
];

/** Produce in season in a month (1-12). "isNew" marks what was not in season the month before. */
export function inSeason(month: number): (Produce & { isNew: boolean })[] {
  const previous = month === 1 ? 12 : month - 1;
  return PRODUCE.filter((item) => item.months.includes(month)).map((item) => ({ ...item, isNew: !item.months.includes(previous) }));
}

/** The produce a recipe uses, from its ingredient names. "pea" must not match "peanut". */
export function seasonalIngredients(ingredientNames: string[], month: number): Produce[] {
  const names = ingredientNames.map((name) => name.toLowerCase());
  return inSeason(month).filter((item) =>
    names.some((name) => {
      const index = name.indexOf(item.match);
      if (index < 0) return false;
      const next = name.charAt(index + item.match.length);
      return item.key !== "peas" || next === "" || next === "s" || next === " " || next === ",";
    }),
  );
}
