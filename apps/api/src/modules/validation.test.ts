import { describe, it, expect } from "vitest";
import { z } from "zod";

describe("Validation Schemas", () => {
  const createEventSchema = z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    startTime: z.string().datetime(),
    endTime: z.string().datetime().optional(),
    source: z.enum(["gmail", "google_calendar", "slack", "manual"]),
    temporalDimension: z.enum(["urd", "verdandi", "skuld"]),
    priority: z.enum(["critical", "high", "medium", "low"]).default("medium"),
  });

  it("should validate a valid event", () => {
    const result = createEventSchema.safeParse({
      title: "Meeting",
      startTime: "2025-01-15T10:00:00Z",
      source: "manual",
      temporalDimension: "verdandi",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.priority).toBe("medium");
    }
  });

  it("should reject event without title", () => {
    const result = createEventSchema.safeParse({
      startTime: "2025-01-15T10:00:00Z",
      source: "manual",
      temporalDimension: "verdandi",
    });
    expect(result.success).toBe(false);
  });

  it("should reject invalid source", () => {
    const result = createEventSchema.safeParse({
      title: "Meeting",
      startTime: "2025-01-15T10:00:00Z",
      source: "invalid_source",
      temporalDimension: "verdandi",
    });
    expect(result.success).toBe(false);
  });

  it("should reject invalid temporal dimension", () => {
    const result = createEventSchema.safeParse({
      title: "Meeting",
      startTime: "2025-01-15T10:00:00Z",
      source: "manual",
      temporalDimension: "invalid",
    });
    expect(result.success).toBe(false);
  });

  const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(1),
  });

  it("should validate registration data", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "123456",
      name: "Test User",
    });
    expect(result.success).toBe(true);
  });

  it("should reject invalid email", () => {
    const result = registerSchema.safeParse({
      email: "not-an-email",
      password: "123456",
      name: "Test",
    });
    expect(result.success).toBe(false);
  });

  it("should reject short password", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      password: "12345",
      name: "Test",
    });
    expect(result.success).toBe(false);
  });
});