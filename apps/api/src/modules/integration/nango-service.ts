import { getNango, NANGO_PROVIDERS, NangoProvider } from "../../config/nango";
import { prisma } from "../../config/prisma";

export class NangoService {
  async createSession(userId: string, provider: NangoProvider) {
    const nango = getNango();
    const providerConfigKey = NANGO_PROVIDERS[provider];

    const token = await nango.createConnectSession({
      end_user: { id: userId },
      allowed_integrations: [providerConfigKey],
    });

    return { sessionToken: token.data?.token ?? "" };
  }

  async handleConnection(
    userId: string,
    provider: NangoProvider,
    connectionId: string
  ) {
    const providerConfigKey = NANGO_PROVIDERS[provider];

    await prisma.integration.upsert({
      where: {
        userId_provider: { userId, provider: providerConfigKey },
      },
      update: {
        nangoConnectionId: connectionId,
        status: "CONNECTED",
      },
      create: {
        userId,
        provider: providerConfigKey,
        nangoConnectionId: connectionId,
        status: "CONNECTED",
      },
    });
  }

  async syncGmailEvents(userId: string) {
    const integration = await prisma.integration.findUnique({
      where: {
        userId_provider: { userId, provider: NANGO_PROVIDERS.gmail },
      },
    });
    if (!integration || !integration.nangoConnectionId) {
      throw new Error("Gmail not connected");
    }

    const nango = getNango();

    const messages = await nango.get({
      endpoint: "/gmail/v1/users/me/messages",
      providerConfigKey: NANGO_PROVIDERS.gmail,
      connectionId: integration.nangoConnectionId,
      params: { maxResults: "20" },
    });

    const messageList = (messages.data as any)?.messages ?? [];

    for (const msg of messageList) {
      const detail = await nango.get({
        endpoint: `/gmail/v1/users/me/messages/${msg.id}`,
        providerConfigKey: NANGO_PROVIDERS.gmail,
        connectionId: integration.nangoConnectionId,
        params: { format: "metadata", metadataHeaders: "Subject,Date,From" },
      });

      const headers = (detail.data as any)?.payload?.headers ?? [];
      const subject = headers.find((h: any) => h.name === "Subject")?.value ?? "";
      const from = headers.find((h: any) => h.name === "From")?.value ?? "";
      const date = headers.find((h: any) => h.name === "Date")?.value;

      const existing = await prisma.event.findFirst({
        where: { userId, externalId: msg.id, source: "GMAIL" },
      });
      if (existing) continue;

      await prisma.event.create({
        data: {
          userId,
          integrationId: integration.id,
          externalId: msg.id,
          title: subject || "Email sem assunto",
          description: `De: ${from}`,
          startTime: date ? new Date(date) : new Date(),
          source: "GMAIL",
          temporalDimension: "VERDANDI",
          priority: "MEDIUM",
          metadata: { gmailId: msg.id, from },
        },
      });
    }

    await prisma.integration.update({
      where: { id: integration.id },
      data: { lastSyncAt: new Date() },
    });

    return { synced: messageList.length };
  }

  async syncCalendarEvents(userId: string) {
    const integration = await prisma.integration.findUnique({
      where: {
        userId_provider: {
          userId,
          provider: NANGO_PROVIDERS.google_calendar,
        },
      },
    });
    if (!integration || !integration.nangoConnectionId) {
      throw new Error("Google Calendar not connected");
    }

    const nango = getNango();
    const now = new Date();
    const timeMin = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const timeMax = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const response = await nango.get({
      endpoint: "/calendar/v3/calendars/primary/events",
      providerConfigKey: NANGO_PROVIDERS.google_calendar,
      connectionId: integration.nangoConnectionId,
      params: { timeMin, timeMax, singleEvents: "true", orderBy: "startTime" },
    });

    const events = (response.data as any)?.items ?? [];

    for (const calEvent of events) {
      const existing = await prisma.event.findFirst({
        where: {
          userId,
          externalId: calEvent.id,
          source: "GOOGLE_CALENDAR",
        },
      });
      if (existing) continue;

      const startTime = calEvent.start?.dateTime || calEvent.start?.date;
      const endTime = calEvent.end?.dateTime || calEvent.end?.date;

      if (!startTime) continue;

      const eventDate = new Date(startTime);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

      let temporalDimension: "URD" | "VERDANDI" | "SKULD" = "SKULD";
      if (eventDate < today) temporalDimension = "URD";
      else if (eventDate >= today && eventDate < tomorrow)
        temporalDimension = "VERDANDI";

      await prisma.event.create({
        data: {
          userId,
          integrationId: integration.id,
          externalId: calEvent.id,
          title: calEvent.summary || "Evento sem titulo",
          description: calEvent.description || null,
          startTime: eventDate,
          endTime: endTime ? new Date(endTime) : null,
          source: "GOOGLE_CALENDAR",
          temporalDimension,
          priority: "MEDIUM",
          metadata: { calendarEventId: calEvent.id },
        },
      });
    }

    await prisma.integration.update({
      where: { id: integration.id },
      data: { lastSyncAt: new Date() },
    });

    return { synced: events.length };
  }

  async syncSlackConversations(userId: string) {
    const integration = await prisma.integration.findUnique({
      where: {
        userId_provider: { userId, provider: NANGO_PROVIDERS.slack },
      },
    });
    if (!integration || !integration.nangoConnectionId) {
      throw new Error("Slack not connected");
    }

    const nango = getNango();

    const channelsResp = await nango.get({
      endpoint: "/api/conversations.list",
      providerConfigKey: NANGO_PROVIDERS.slack,
      connectionId: integration.nangoConnectionId,
      params: { types: "public_channel,private_channel", limit: "20" },
    });

    const channels = (channelsResp.data as any)?.channels ?? [];
    let totalSynced = 0;

    for (const channel of channels.slice(0, 5)) {
      const messagesResp = await nango.get({
        endpoint: "/api/conversations.history",
        providerConfigKey: NANGO_PROVIDERS.slack,
        connectionId: integration.nangoConnectionId,
        params: { channel: channel.id, limit: "20" },
      });

      const messages = (messagesResp.data as any)?.messages ?? [];

      for (const msg of messages) {
        if (!msg.ts || msg.subtype) continue;

        const existing = await prisma.event.findFirst({
          where: { userId, externalId: msg.ts, source: "SLACK" },
        });
        if (existing) continue;

        const msgDate = new Date(parseFloat(msg.ts) * 1000);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

        let temporalDimension: "URD" | "VERDANDI" | "SKULD" = "URD";
        if (msgDate >= today && msgDate < tomorrow)
          temporalDimension = "VERDANDI";

        await prisma.event.create({
          data: {
            userId,
            integrationId: integration.id,
            externalId: msg.ts,
            title: `Slack: #${channel.name}`,
            description: msg.text?.substring(0, 500) || null,
            startTime: msgDate,
            source: "SLACK",
            temporalDimension,
            priority: "LOW",
            metadata: { channelId: channel.id, channelName: channel.name },
          },
        });
        totalSynced++;
      }
    }

    await prisma.integration.update({
      where: { id: integration.id },
      data: { lastSyncAt: new Date() },
    });

    return { synced: totalSynced };
  }

  async syncAll(userId: string) {
    const results: Record<string, { synced: number } | { error: string }> = {};

    const integrationGmail = await prisma.integration.findUnique({
      where: {
        userId_provider: { userId, provider: NANGO_PROVIDERS.gmail },
      },
    });
    if (integrationGmail?.status === "CONNECTED") {
      try {
        results.gmail = await this.syncGmailEvents(userId);
      } catch (e: any) {
        results.gmail = { error: e.message };
      }
    }

    const integrationCal = await prisma.integration.findUnique({
      where: {
        userId_provider: {
          userId,
          provider: NANGO_PROVIDERS.google_calendar,
        },
      },
    });
    if (integrationCal?.status === "CONNECTED") {
      try {
        results.google_calendar = await this.syncCalendarEvents(userId);
      } catch (e: any) {
        results.google_calendar = { error: e.message };
      }
    }

    const integrationSlack = await prisma.integration.findUnique({
      where: {
        userId_provider: { userId, provider: NANGO_PROVIDERS.slack },
      },
    });
    if (integrationSlack?.status === "CONNECTED") {
      try {
        results.slack = await this.syncSlackConversations(userId);
      } catch (e: any) {
        results.slack = { error: e.message };
      }
    }

    return results;
  }
}

export const nangoService = new NangoService();