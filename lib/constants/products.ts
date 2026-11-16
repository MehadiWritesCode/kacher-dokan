export const UNIT_KEYS = [
  "kg",
  "g",
  "l",
  "ml",
  "piece",
  "dozen",
  "pack",
] as const;
export type UnitKey = (typeof UNIT_KEYS)[number];

export const CATEGORY_KEYS = [
  "grocery",
  "vegetables",
  "fruits",
  "meat_fish",
  "dairy",
  "bakery",
  "snacks",
  "beverages",
  "household",
  "personal_care",
  "medicine",
  "stationery",
  "other",
] as const;
export type CategoryKey = (typeof CATEGORY_KEYS)[number];
