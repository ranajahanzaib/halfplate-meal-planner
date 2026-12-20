import { portion } from "@/lib/nutrition";
import { z } from "zod";
const input = z.object({
  amount: z.number().nonnegative().nullable(),
  referenceGrams: z.number().positive(),
  grams: z.number().nonnegative(),
});
export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invalid quantities" }, { status: 400 });
  const { amount, referenceGrams, grams } = parsed.data;
  return Response.json({ amount: portion(amount, referenceGrams, grams) });
}
