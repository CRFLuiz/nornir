export type TemporalDimension = "urd" | "verdandi" | "skuld";

export interface EventData {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime?: Date;
  source: EventSource;
  temporalDimension: TemporalDimension;
  priority: EventPriority;
  metadata?: Record<string, unknown>;
}

export type EventSource = "gmail" | "google_calendar" | "slack" | "manual";
export type EventPriority = "critical" | "high" | "medium" | "low";

export interface IntegrationData {
  id: string;
  provider: string;
  status: "connected" | "disconnected" | "error";
  lastSyncAt?: Date;
}

export interface AlertData {
  id: string;
  type: AlertType;
  title: string;
  message: string;
  priority: EventPriority;
  read: boolean;
  createdAt: Date;
}

export type AlertType =
  | "reminder"
  | "conflict"
  | "pattern_insight"
  | "email_summary";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
