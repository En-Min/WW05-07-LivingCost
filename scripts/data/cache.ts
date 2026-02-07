import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

export async function fetchTextCached(args: {
  url: string;
  cacheFilePath: string;
  timeoutMs?: number;
}): Promise<string> {
  try {
    return await fs.readFile(args.cacheFilePath, "utf-8");
  } catch (err) {
    if (!(err instanceof Error) || !("code" in err) || err.code !== "ENOENT") throw err;
  }

  const timeoutMs = args.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(args.url, {
      headers: {
        "user-agent": "living-cost-explorer/0.1",
      },
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error(`Fetch failed (${resp.status}) for ${args.url}`);
    const text = await resp.text();

    await fs.mkdir(path.dirname(args.cacheFilePath), { recursive: true });
    await fs.writeFile(args.cacheFilePath, text, "utf-8");
    return text;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`Fetch timed out after ${timeoutMs}ms for ${args.url}`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function downloadFileCached(args: {
  url: string;
  cacheFilePath: string;
  timeoutMs?: number;
}): Promise<string> {
  try {
    await fs.access(args.cacheFilePath);
    return args.cacheFilePath;
  } catch (err) {
    if (!(err instanceof Error) || !("code" in err) || err.code !== "ENOENT") throw err;
  }

  const timeoutMs = args.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(args.url, {
      headers: {
        "user-agent": "living-cost-explorer/0.1",
      },
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error(`Download failed (${resp.status}) for ${args.url}`);
    if (!resp.body) throw new Error(`Download failed (no body) for ${args.url}`);

    await fs.mkdir(path.dirname(args.cacheFilePath), { recursive: true });
    // Type assertion required: fetch's ReadableStream doesn't match Node's WebStream types exactly
    const webStream = resp.body as Parameters<typeof Readable.fromWeb>[0];
    await pipeline(Readable.fromWeb(webStream), createWriteStream(args.cacheFilePath));

    return args.cacheFilePath;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`Download timed out after ${timeoutMs}ms for ${args.url}`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
