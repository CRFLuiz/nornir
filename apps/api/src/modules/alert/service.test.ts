import { describe, it, expect, vi } from "vitest";

vi.mock("../../config/prisma", () => ({
  prisma: {
    alert: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      create: vi.fn().mockResolvedValue({
        id: "test-alert-id",
        userId: "user-1",
        type: "REMINDER",
        title: "Test Alert",
        message: "Test message",
        priority: "MEDIUM",
        deliveryStatus: "PENDING",
        createdAt: new Date(),
      }),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      findFirst: vi.fn().mockResolvedValue(null),
    },
  },
}));

vi.mock("./sse", () => ({
  sendAlertToUser: vi.fn(),
}));

import { AlertService } from "./service";

describe("AlertService", () => {
  const service = new AlertService();

  it("should list alerts", async () => {
    const alerts = await service.list("user-1");
    expect(Array.isArray(alerts)).toBe(true);
  });

  it("should get unread count", async () => {
    const count = await service.getUnreadCount("user-1");
    expect(typeof count).toBe("number");
  });

  it("should create alert", async () => {
    const alert = await service.create({
      userId: "user-1",
      type: "reminder",
      title: "Test Alert",
      message: "Test message",
    });
    expect(alert.id).toBe("test-alert-id");
    expect(alert.title).toBe("Test Alert");
  });
});