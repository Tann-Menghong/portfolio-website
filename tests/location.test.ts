import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { databaseLocation } from "@/db/location";

describe("where the data lives", () => {
  beforeEach(() => {
    for (const name of ["DATABASE_URL", "DATABASE_AUTH_TOKEN", "TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN", "VERCEL", "NETLIFY"]) vi.stubEnv(name, "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("is a file next to the site unless told otherwise", () => {
    expect(databaseLocation()).toEqual({ url: "file:./data/portfolio.db" });
  });

  it("is missing on a host that has no disk", () => {
    vi.stubEnv("VERCEL", "1");
    expect(databaseLocation()).toBeNull();
  });

  it("takes the names Vercel’s Turso connection sets, and prefers its own", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("TURSO_DATABASE_URL", "libsql://theirs");
    vi.stubEnv("TURSO_AUTH_TOKEN", "their-token");
    expect(databaseLocation()).toEqual({ url: "libsql://theirs", authToken: "their-token" });
    vi.stubEnv("DATABASE_URL", " libsql://mine ");
    vi.stubEnv("DATABASE_AUTH_TOKEN", "my-token");
    expect(databaseLocation()).toEqual({ url: "libsql://mine", authToken: "my-token" });
  });
});
