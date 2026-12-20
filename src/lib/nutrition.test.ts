import { describe, expect, it } from "vitest";
import { aggregate, portion, remaining, toGrams } from "./nutrition";
describe("nutrition", () => {
  it("scales reference quantities", () =>
    expect(portion(12, 100, 150)).toBe(18));
  it("preserves missing data", () => {
    expect(portion(null, 100, 50)).toBeNull();
    expect(aggregate([3, null])).toBeNull();
  });
  it("rejects invalid quantities", () => {
    expect(() => portion(1, 0, 10)).toThrow();
    expect(() => remaining(-1, 0)).toThrow();
  });
  it("converts ounces and fractional grams", () => {
    expect(toGrams(1, "oz")).toBeCloseTo(28.3495);
    expect(toGrams(0.5, "g")).toBe(0.5);
  });
  it("deducts pantry stock without negative purchases", () => {
    expect(remaining(100, 40)).toBe(60);
    expect(remaining(10, 20)).toBe(0);
  });
});
