import { z } from "zod";

// Polymarket Gamma API events (GET https://gamma-api.polymarket.com/events?id=...), as observed
// on 2026-12-18 (fixtures/polymarket/). The response is an array with the one event. Only the
// fields Electa uses are checked; the rest pass through.

// `outcomes`, `outcomePrices` and `clobTokenIds` arrive as JSON text inside a string
// ("[\"Yes\", \"No\"]"), so they are parsed a second time.
const jsonStringArray = z
  .string()
  .transform((text, ctx) => {
    try {
      const parsed: unknown = JSON.parse(text);
      return parsed;
    } catch {
      ctx.addIssue({ code: "custom", message: "Expected a JSON array in a string" });
      return z.NEVER;
    }
  })
  .pipe(z.array(z.string()));

const priceList = jsonStringArray.pipe(
  z.array(
    z
      .string()
      .regex(/^\d*\.?\d+$/)
      .transform(Number)
      .pipe(z.number().min(0).max(1)),
  ),
);

// Market volume is a decimal string; event volume is a number.
const decimalString = z
  .string()
  .regex(/^\d*\.?\d+$/)
  .transform(Number);

const PolymarketMarketSchema = z.looseObject({
  id: z.string().min(1),
  question: z.string(),
  groupItemTitle: z.string().optional(),
  outcomes: jsonStringArray.optional(),
  // Placeholder markets ("Person AF") have no prices at all.
  outcomePrices: priceList.optional(),
  clobTokenIds: jsonStringArray.optional(),
  volume: decimalString.optional(),
  active: z.boolean().default(false),
  closed: z.boolean().default(false),
  acceptingOrders: z.boolean().default(false),
  updatedAt: z.string().optional(),
});

const PolymarketEventSchema = z.looseObject({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  active: z.boolean(),
  closed: z.boolean(),
  updatedAt: z.string().optional(),
  volume: z.number().nonnegative().optional(),
  markets: z.array(PolymarketMarketSchema),
});

export const PolymarketEventsSchema = z.array(PolymarketEventSchema);

export type PolymarketEvent = z.infer<typeof PolymarketEventSchema>;
export type PolymarketMarket = z.infer<typeof PolymarketMarketSchema>;

// Price history (GET https://data-api.polymarket.com/v2/prices-history?token_id=...), as observed
// on 2026-12-18. The older CLOB history endpoint answers 410 Gone and isn't used.
export const PolymarketPriceHistorySchema = z.looseObject({
  data: z.array(
    z.looseObject({
      // Unix seconds at the start of the bucket; the last point is the current price.
      timestamp: z.number().int().nonnegative(),
      price: z.number().min(0).max(1),
    }),
  ),
});

export type PolymarketPriceHistory = z.infer<typeof PolymarketPriceHistorySchema>;
