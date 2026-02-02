import { describe, expect, test } from "vitest";

import { fetchTextCached } from "./cache";

describe("cache", () => {
  test("fetchTextCached reuses existing cache file", async () => {
    const os = await import("node:os");
    const path = await import("node:path");
    const fs = await import("node:fs/promises");

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "living-cost-cache-"));
    const cacheFilePath = path.join(tmpDir, "cached.txt");

    const first = await fetchTextCached({
      url: "data:text/plain,hello%20world",
      cacheFilePath,
    });
    expect(first).toBe("hello world");

    const second = await fetchTextCached({
      url: "data:text/plain,CHANGED",
      cacheFilePath,
    });
    expect(second).toBe("hello world");
  });
});

