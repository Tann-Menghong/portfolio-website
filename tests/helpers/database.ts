import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, vi } from "vitest";

/** Import this first: it points the site at a brand-new database that is removed afterwards. */
const folder = mkdtempSync(path.join(tmpdir(), "portfolio-test-"));
process.env.DATABASE_URL = `file:${path.join(folder, "test.db")}`;

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), refresh: vi.fn() }));

afterAll(() => rmSync(folder, { recursive: true, force: true }));
