import fs from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

import { DatasetSchema } from "@/lib/living-cost/schema";

export const runtime = "nodejs";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function POST(request: Request) {
  const token = process.env.ADMIN_REFRESH_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "Server not configured (missing ADMIN_REFRESH_TOKEN)" },
      { status: 500 },
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return unauthorized();
  const provided = authHeader.slice("Bearer ".length).trim();
  if (provided !== token) return unauthorized();

  const { buildDataset } = await import("../../../../../scripts/data/buildDataset");
  const dataset = await buildDataset({ mode: "live" });
  const parsed = DatasetSchema.parse(dataset);

  const outDir = path.join(process.cwd(), "public", "data");
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(path.join(outDir, "v1.json"), JSON.stringify(parsed, null, 2), "utf-8");
  await fs.writeFile(path.join(outDir, "sources.json"), JSON.stringify(parsed.sources, null, 2), "utf-8");

  return NextResponse.json({
    ok: true,
    generatedAt: parsed.generatedAt,
    files: ["public/data/v1.json", "public/data/sources.json"],
  });
}

