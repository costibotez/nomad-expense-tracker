export const CATEGORIES = [
  { id: "flights", label: "Flights" },
  { id: "accommodation", label: "Accommodation" },
  { id: "food", label: "Food" },
  { id: "transport", label: "Local transport" },
  { id: "activities", label: "Activities" },
  { id: "visas", label: "Visas and insurance" },
  { id: "shopping", label: "Shopping" },
  { id: "health", label: "Health" },
  { id: "other", label: "Other" },
] as const;

/** What a deposit can be for. It counts under the category with the same id. */
export const DEPOSIT_CATEGORIES = [
  { id: "accommodation", label: "Accommodation" },
  { id: "transport", label: "Motorbike or car rental" },
  { id: "other", label: "Something else" },
] as const;

export const DEPOSIT_CATEGORY_IDS: string[] = DEPOSIT_CATEGORIES.map((c) => c.id);

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_IDS: string[] = CATEGORIES.map((c) => c.id);

export function categoryOf(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const CURRENCIES = [
  { code: "EUR", name: "Euro" },
  { code: "USD", name: "United States dollar" },
  { code: "GBP", name: "British pound" },
  { code: "CHF", name: "Swiss franc" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "AUD", name: "Australian dollar" },
  { code: "RON", name: "Romanian leu" },
  { code: "THB", name: "Thai baht" },
  { code: "VND", name: "Vietnamese dong" },
  { code: "JPY", name: "Japanese yen" },
  { code: "CNY", name: "Chinese yuan" },
  { code: "UZS", name: "Uzbek som" },
  { code: "TJS", name: "Tajik somoni" },
  { code: "KGS", name: "Kyrgyz som" },
  { code: "KZT", name: "Kazakh tenge" },
] as const;

