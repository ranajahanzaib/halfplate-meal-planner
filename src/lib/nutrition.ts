export function portion(
  amount: number | null | undefined,
  referenceGrams: number,
  grams: number,
): number | null {
  if (amount == null) return null;
  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    !Number.isFinite(referenceGrams) ||
    referenceGrams <= 0 ||
    !Number.isFinite(grams) ||
    grams < 0
  )
    throw new RangeError("Invalid nutrient quantities");
  return (amount * grams) / referenceGrams;
}
export function toGrams(
  quantity: number,
  unit: "g" | "oz",
  gramsPerServing?: number,
): number {
  if (!Number.isFinite(quantity) || quantity < 0)
    throw new RangeError("Invalid quantity");
  if (unit === "g") return quantity;
  if (unit === "oz") return quantity * 28.349523125;
  if (gramsPerServing && gramsPerServing > 0) return quantity * gramsPerServing;
  throw new RangeError("Unsupported unit");
}
export function aggregate(values: (number | null)[]): number | null {
  return values.some((v) => v === null)
    ? null
    : values.reduce<number>((a, v) => a + (v ?? 0), 0);
}
export function remaining(required: number, available: number) {
  if (
    !Number.isFinite(required) ||
    !Number.isFinite(available) ||
    required < 0 ||
    available < 0
  )
    throw new RangeError("Invalid inventory");
  return Math.max(0, required - available);
}
