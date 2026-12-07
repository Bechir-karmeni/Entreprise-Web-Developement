import type { FoodItem } from "../types/food";

export const RECENT_SCANS_LIMIT = 8;

/** A scanned product with the barcode it was found by. Barcode is null for entries saved before barcodes were kept. */
export type RecentScan = FoodItem & { barcode: string | null };

/** Attaches the barcode a product was scanned or typed with. */
export function withBarcode(food: FoodItem, barcode: string): RecentScan {
  return { ...food, barcode };
}

/** Puts a scanned product first and drops an older copy of the same food. Keeps at most `limit` items. */
export function addRecentScan(current: RecentScan[], scan: RecentScan, limit = RECENT_SCANS_LIMIT): RecentScan[] {
  return [scan, ...current.filter((item) => item.id !== scan.id)].slice(0, limit);
}
