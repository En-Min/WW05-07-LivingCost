import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock the buildDataset module
vi.mock("../../../../../scripts/data/buildDataset", () => ({
  buildDataset: vi.fn().mockResolvedValue({
    version: 1,
    generatedAt: "2024-01-01T00:00:00Z",
    locations: [],
    items: [],
    series: [],
    sources: [],
  }),
}));

// Mock fs/promises
vi.mock("node:fs/promises", () => ({
  default: {
    mkdir: vi.fn().mockResolvedValue(undefined),
    writeFile: vi.fn().mockResolvedValue(undefined),
  },
}));

describe("POST /api/admin/refresh", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.clearAllMocks();
  });

  it("returns 500 when ADMIN_REFRESH_TOKEN is not set", async () => {
    delete process.env.ADMIN_REFRESH_TOKEN;

    const { POST } = await import("./route");
    const request = new Request("http://localhost/api/admin/refresh", {
      method: "POST",
      headers: { authorization: "Bearer some-token" },
    });

    const response = await POST(request);
    expect(response.status).toBe(500);

    const json = await response.json();
    expect(json.error).toContain("missing ADMIN_REFRESH_TOKEN");
  });

  it("returns 401 when no authorization header is provided", async () => {
    process.env.ADMIN_REFRESH_TOKEN = "secret";

    const { POST } = await import("./route");
    const request = new Request("http://localhost/api/admin/refresh", {
      method: "POST",
    });

    const response = await POST(request);
    expect(response.status).toBe(401);

    const json = await response.json();
    expect(json.error).toBe("Unauthorized");
  });

  it("returns 401 when authorization header doesn't use Bearer scheme", async () => {
    process.env.ADMIN_REFRESH_TOKEN = "secret";

    const { POST } = await import("./route");
    const request = new Request("http://localhost/api/admin/refresh", {
      method: "POST",
      headers: { authorization: "Basic dXNlcjpwYXNz" },
    });

    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it("returns 401 when token doesn't match", async () => {
    process.env.ADMIN_REFRESH_TOKEN = "correct-secret";

    const { POST } = await import("./route");
    const request = new Request("http://localhost/api/admin/refresh", {
      method: "POST",
      headers: { authorization: "Bearer wrong-token" },
    });

    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it("returns success with dataset info when token is valid", async () => {
    process.env.ADMIN_REFRESH_TOKEN = "correct-secret";

    const { POST } = await import("./route");
    const request = new Request("http://localhost/api/admin/refresh", {
      method: "POST",
      headers: { authorization: "Bearer correct-secret" },
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const json = await response.json();
    expect(json.ok).toBe(true);
    expect(json.generatedAt).toBe("2024-01-01T00:00:00Z");
    expect(json.files).toContain("public/data/v1.json");
  });
});
