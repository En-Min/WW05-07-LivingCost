import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export async function fetchTextCached(args: { url: string; cacheFilePath: string }): Promise<string> {
  try {
    return await fs.readFile(args.cacheFilePath, "utf-8");
  } catch (err) {
    if (!(err instanceof Error) || !("code" in err) || err.code !== "ENOENT") throw err;
  }

  const resp = await fetch(args.url, {
    headers: {
      "user-agent": "living-cost-explorer/0.1",
    },
  });
  if (!resp.ok) throw new Error(`Fetch failed (${resp.status}) for ${args.url}`);
  const text = await resp.text();

  await fs.mkdir(path.dirname(args.cacheFilePath), { recursive: true });
  await fs.writeFile(args.cacheFilePath, text, "utf-8");
  return text;
}

export async function downloadFileCached(args: { url: string; cacheFilePath: string }): Promise<string> {
  try {
    await fs.access(args.cacheFilePath);
    return args.cacheFilePath;
  } catch (err) {
    if (!(err instanceof Error) || !("code" in err) || err.code !== "ENOENT") throw err;
  }

  const resp = await fetch(args.url, {
    headers: {
      "user-agent": "living-cost-explorer/0.1",
    },
  });
  if (!resp.ok) throw new Error(`Download failed (${resp.status}) for ${args.url}`);
  if (!resp.body) throw new Error(`Download failed (no body) for ${args.url}`);

  await fs.mkdir(path.dirname(args.cacheFilePath), { recursive: true });
  await pipeline(Readable.fromWeb(resp.body as unknown as Parameters<typeof Readable.fromWeb>[0]), createWriteStream(args.cacheFilePath));

  return args.cacheFilePath;
}
