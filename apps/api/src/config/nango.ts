import { Nango } from "@nangohq/node";
import { env } from "./env";

const nango = env.NANGO_SECRET_KEY
  ? new Nango({ secretKey: env.NANGO_SECRET_KEY })
  : null;

export function getNango(): Nango {
  if (!nango) {
    throw new Error("Nango is not configured. Set NANGO_SECRET_KEY in .env");
  }
  return nango;
}

export const NANGO_PROVIDERS = {
  gmail: "gmail",
  google_calendar: "google-calendar",
  slack: "slack",
} as const;

export type NangoProvider = keyof typeof NANGO_PROVIDERS;

export function isValidProvider(p: string): p is NangoProvider {
  return (Object.keys(NANGO_PROVIDERS) as string[]).includes(p);
}