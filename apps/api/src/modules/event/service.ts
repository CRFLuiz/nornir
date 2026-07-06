import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../middleware/errorHandler";
import { TemporalDimension, EventSource, EventPriority } from "@repo/shared";

interface CreateEventData {
  title: string;
  description?: string;
  startTime: string;
  endTime?: string;
  source: EventSource;
  temporalDimension: TemporalDimension;
  priority?: EventPriority;
}

interface QueryEventsParams {
  dimension?: TemporalDimension;
  startDate?: string;
  endDate?: string;
  limit: number;
  offset: number;
}

export class EventService {
  async create(userId: string, data: CreateEventData) {
    return prisma.event.create({
      data: {
        userId,
        title: data.title,
        description: data.description,
        startTime: new Date(data.startTime),
        endTime: data.endTime ? new Date(data.endTime) : null,
        source: data.source.toUpperCase() as any,
        temporalDimension: data.temporalDimension.toUpperCase() as any,
        priority: (data.priority?.toUpperCase() ?? "MEDIUM") as any,
      },
    });
  }

  async list(userId: string, params: QueryEventsParams) {
    const where: any = { userId };

    if (params.dimension) {
      where.temporalDimension = params.dimension.toUpperCase();
    }
    if (params.startDate || params.endDate) {
      where.startTime = {};
      if (params.startDate) where.startTime.gte = new Date(params.startDate);
      if (params.endDate) where.startTime.lte = new Date(params.endDate);
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { startTime: "asc" },
        take: params.limit,
        skip: params.offset,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total };
  }

  async getById(userId: string, id: string) {
    const event = await prisma.event.findFirst({
      where: { id, userId },
    });
    if (!event) throw new NotFoundError("Event");
    return event;
  }

  async delete(userId: string, id: string) {
    const event = await prisma.event.findFirst({
      where: { id, userId },
    });
    if (!event) throw new NotFoundError("Event");

    await prisma.event.delete({ where: { id } });
    return { success: true };
  }

  async getToday(userId: string) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    return prisma.event.findMany({
      where: {
        userId,
        temporalDimension: "VERDANDI",
        startTime: { gte: startOfDay, lt: endOfDay },
      },
      orderBy: { startTime: "asc" },
    });
  }

  async getUpcoming(userId: string, limit = 10) {
    return prisma.event.findMany({
      where: {
        userId,
        temporalDimension: "SKULD",
        startTime: { gte: new Date() },
      },
      orderBy: { startTime: "asc" },
      take: limit,
    });
  }

  async getPast(userId: string, limit = 20) {
    return prisma.event.findMany({
      where: {
        userId,
        temporalDimension: "URD",
        startTime: { lt: new Date() },
      },
      orderBy: { startTime: "desc" },
      take: limit,
    });
  }
}

export const eventService = new EventService();
