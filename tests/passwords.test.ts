import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/server/passwords";

describe("passwords", () => {
  it("accepts the right one only", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored).not.toContain("horse");
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("correct horse batterY", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("never stores the same password the same way twice", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("refuses anything that isn’t one of its own hashes", async () => {
    for (const stored of ["", "plain", "md5$1$2$3$4$5"]) expect(await verifyPassword("x", stored)).toBe(false);
  });
});
