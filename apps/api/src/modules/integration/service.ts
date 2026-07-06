import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../middleware/errorHandler";

export class IntegrationService {
  async list(userId: string) {
    return prisma.integration.findMany({
      where: { userId },
      select: {
        id: true,
        provider: true,
        status: true,
        lastSyncAt: true,
        createdAt: true,
      },
    });
  }

  async getByProvider(userId: string, provider: string) {
    const integration = await prisma.integration.findUnique({
      where: { userId_provider: { userId, provider } },
    });
    return integration;
  }

  async connect(userId: string, provider: string, nangoConnectionId: string) {
    return prisma.integration.upsert({
      where: { userId_provider: { userId, provider } },
      update: {
        nangoConnectionId,
        status: "CONNECTED",
      },
      create: {
        userId,
        provider,
        nangoConnectionId,
        status: "CONNECTED",
      },
    });
  }

  async disconnect(userId: string, provider: string) {
    const integration = await prisma.integration.findUnique({
      where: { userId_provider: { userId, provider } },
    });
    if (!integration) throw new NotFoundError("Integration");

    return prisma.integration.update({
      where: { id: integration.id },
      data: { status: "DISCONNECTED" },
    });
  }

  async updateSyncStatus(id: string) {
    return prisma.integration.update({
      where: { id },
      data: { lastSyncAt: new Date() },
    });
  }
}

export const integrationService = new IntegrationService();
