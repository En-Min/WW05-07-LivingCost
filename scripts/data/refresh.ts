import fs from "node:fs/promises";
import path from "node:path";

import { DatasetSchema } from "../../src/lib/living-cost/schema";
import { buildDataset } from "./buildDataset";

async function main() {
  const mode = (process.env.LIVING_COST_MODE ?? "live") as "fixtures" | "live";
  const dataset = await buildDataset({ mode });
  const parsed = DatasetSchema.parse(dataset);

  const outDir = path.join(process.cwd(), "public", "data");
  await fs.mkdir(outDir, { recursive: true });

  await fs.writeFile(path.join(outDir, "v1.json"), JSON.stringify(parsed, null, 2), "utf-8");
  await fs.writeFile(path.join(outDir, "sources.json"), JSON.stringify(parsed.sources, null, 2), "utf-8");

  // eslint-disable-next-line no-console
  console.log(`Wrote ${path.join(outDir, "v1.json")}`);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exitCode = 1;
});

