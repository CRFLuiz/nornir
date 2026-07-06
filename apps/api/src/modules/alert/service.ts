import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../middleware/errorHandler";
import { sendAlertToUser } from "./sse";

export class AlertService {
  async list(userId: string, unreadOnly = false) {
    const where: any = { userId };
    if (unreadOnly) where.readAt = null;

    return prisma.alert.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  async markAsRead(userId: string, id: string) {
    const alert = await prisma.alert.findFirst({
      where: { id, userId },
    });
    if (!alert) throw new NotFoundError("Alert");

    return prisma.alert.update({
      where: { id },
      data: { readAt: new Date(), deliveryStatus: "READ" },
    });
  }

  async markAllAsRead(userId: string) {
    await prisma.alert.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date(), deliveryStatus: "READ" },
    });
    return { success: true };
  }

  async getUnreadCount(userId: string) {
    return prisma.alert.count({
      where: { userId, readAt: null },
    });
  }

  async create(data: {
    userId: string;
    eventId?: string;
    type: string;
    title: string;
    message: string;
    priority?: string;
  }) {
    const alert = await prisma.alert.create({
      data: {
        userId: data.userId,
        eventId: data.eventId,
        type: data.type.toUpperCase() as any,
        title: data.title,
        message: data.message,
        priority: (data.priority?.toUpperCase() ?? "MEDIUM") as any,
      },
    });

    // Send real-time notification via SSE
    sendAlertToUser(data.userId, {
      type: "new_alert",
      alert,
    });

    return alert;
  }
}

export const alertService = new AlertService();