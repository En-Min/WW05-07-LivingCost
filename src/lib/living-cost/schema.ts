import { z } from "zod";

const YearMonthSchema = z.string().regex(/^\d{4}-\d{2}$/);
const YearSchema = z.string().regex(/^\d{4}$/);

export const LocationSchema = z.object({
  id: z.string(),
  label: z.string(),
  country: z.string(),
  currency: z.string(),
});

export const ItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  aspect: z.string(),
  kind: z.enum(["price", "index"]),
  unit: z.string(),
});

export const SourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().url(),
  accessedAt: z.string(),
  notes: z.string().optional(),
});

const PricePointSchema = z.object({
  date: YearMonthSchema,
  valueLocal: z.number(),
  valueUSD: z.number(),
  fxToUSD: z.number(),
});

const IndexPointSchema = z.object({
  date: z.union([YearMonthSchema, YearSchema]),
  index: z.number(),
  yoyPct: z.number().nullable(),
});

const BaseSeriesSchema = z.object({
  id: z.string(),
  locationId: z.string(),
  itemId: z.string(),
  method: z.enum(["observed", "estimated", "official"]),
  currency: z.string().nullable(),
  unit: z.string(),
  coverage: z.string(),
  sourceIds: z.array(z.string()),
});

export const SeriesSchema = z.discriminatedUnion("kind", [
  BaseSeriesSchema.extend({
    kind: z.literal("price"),
    points: z.array(PricePointSchema).nonempty(),
  }),
  BaseSeriesSchema.extend({
    kind: z.literal("index"),
    points: z.array(IndexPointSchema).nonempty(),
  }),
]);

export const DatasetSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  locations: z.array(LocationSchema),
  items: z.array(ItemSchema),
  series: z.array(SeriesSchema),
  sources: z.array(SourceSchema),
});

export type Dataset = z.infer<typeof DatasetSchema>;

