import { describe, it, expect } from "vitest";
import { cn } from "./utils";

describe("Utils", () => {
  it("cn should merge class names", () => {
    const result = cn("base", "extra");
    expect(result).toContain("base");
    expect(result).toContain("extra");
  });

  it("cn should handle conditional classes", () => {
    const result = cn("base", false && "hidden", "visible");
    expect(result).toContain("base");
    expect(result).toContain("visible");
    expect(result).not.toContain("hidden");
  });

  it("cn should deduplicate classes", () => {
    const result = cn("p-4", "p-4");
    expect(result).toBe("p-4");
  });
});