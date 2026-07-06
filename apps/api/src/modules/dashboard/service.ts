import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../middleware/errorHandler";

export class DashboardService {
  async list(userId: string) {
    return prisma.dashboard.findMany({
      where: { userId },
      include: { _count: { select: { events: true } } },
    });
  }

  async getById(userId: string, id: string) {
    const dashboard = await prisma.dashboard.findFirst({
      where: { id, userId },
      include: {
        events: {
          include: { event: true },
          orderBy: { event: { startTime: "asc" } },
        },
      },
    });
    if (!dashboard) throw new NotFoundError("Dashboard");
    return dashboard;
  }

  async getDefault(userId: string) {
    const dashboard = await prisma.dashboard.findFirst({
      where: { userId, isDefault: true },
      include: {
        events: {
          include: { event: true },
          orderBy: { event: { startTime: "asc" } },
        },
      },
    });
    if (!dashboard) throw new NotFoundError("Default dashboard");
    return dashboard;
  }

  async create(userId: string, data: { name: string; description?: string; filters?: any }) {
    return prisma.dashboard.create({
      data: {
        userId,
        name: data.name,
        description: data.description,
        filters: data.filters,
      },
    });
  }

  async update(
    userId: string,
    id: string,
    data: { name?: string; description?: string; filters?: any }
  ) {
    const dashboard = await prisma.dashboard.findFirst({
      where: { id, userId },
    });
    if (!dashboard) throw new NotFoundError("Dashboard");

    return prisma.dashboard.update({
      where: { id },
      data,
    });
  }

  async delete(userId: string, id: string) {
    const dashboard = await prisma.dashboard.findFirst({
      where: { id, userId },
    });
    if (!dashboard) throw new NotFoundError("Dashboard");
    if (dashboard.isDefault) throw new Error("Cannot delete default dashboard");

    await prisma.dashboard.delete({ where: { id } });
    return { success: true };
  }

  async addEvent(userId: string, dashboardId: string, eventId: string) {
    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, userId },
    });
    if (!dashboard) throw new NotFoundError("Dashboard");

    return prisma.dashboardEvent.create({
      data: { dashboardId, eventId },
    });
  }

  async removeEvent(userId: string, dashboardId: string, eventId: string) {
    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, userId },
    });
    if (!dashboard) throw new NotFoundError("Dashboard");

    await prisma.dashboardEvent.delete({
      where: { dashboardId_eventId: { dashboardId, eventId } },
    });
    return { success: true };
  }
}

export const dashboardService = new DashboardService();
