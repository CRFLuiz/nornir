import { ChatOpenRouter } from "@langchain/openrouter";
import { env } from "../../config/env";

export function createLLM(options?: { model?: string; temperature?: number }) {
  return new ChatOpenRouter({
    model: options?.model ?? "anthropic/claude-sonnet-4",
    temperature: options?.temperature ?? 0,
    maxTokens: 2048,
    apiKey: env.OPENROUTER_API_KEY,
  });
}

export const PROMPTS = {
  EMAIL_CLASSIFY: `Classifique o email a seguir e extraia informacoes de evento.

Email:
De: {from}
Assunto: {subject}
Corpo: {body}

Retorne um JSON com:
- is_event: boolean (se o email contém um evento/compromisso)
- title: string (titulo do evento, se houver)
- date: string ISO (data do evento, se houver)
- time: string (horario, se houver)
- description: string (descricao resumida)
- priority: "critical" | "high" | "medium" | "low"

Se nao for um evento, retorne {"is_event": false}`,

  EVENT_CLASSIFY: `Classifique o evento a seguir na dimensao temporal norueguesa:

Evento: {title}
Data: {date}
Descricao: {description}

Classifique como:
- URD: se o evento ja passou (passado)
- VERDANDI: se o evento e hoje (presente)  
- SKULD: se o evento e futuro

Retorne um JSON com:
- dimension: "URD" | "VERDANDI" | "SKULD"
- reason: string (motivo da classificacao)`,

  ALERT_GENERATE: `Voce e um assistente de agenda inteligente. Analise o contexto e gere um alerta.

Contexto:
- Evento: {eventTitle}
- Data: {eventDate}
- Prioridade: {priority}
- Descricao: {description}
- Eventos proximos: {upcomingEvents}

Retorne um JSON com:
- should_alert: boolean (se deve gerar alerta)
- alert_type: "reminder" | "conflict" | "pattern_insight" | "email_summary"
- title: string (titulo do alerta)
- message: string (mensagem do alerta)
- priority: "critical" | "high" | "medium" | "low"
- delivery: "in_app" | "push" | "email"`,

  CONFLICT_DETECT: `Analise os eventos a seguir e detecte conflitos.

Eventos:
{eventsList}

Retorne um JSON com:
- has_conflicts: boolean
- conflicts: Array<{
    event1: string
    event2: string
    type: "overlap" | "travel_time" | "back_to_back"
    suggestion: string
  }>
- free_slots: Array<{
    start: string
    end: string
  }>`,
} as const;