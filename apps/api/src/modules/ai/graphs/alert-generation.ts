import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { HumanMessage } from "@langchain/core/messages";
import { createLLM, PROMPTS } from "../llm";
import { prisma } from "../../../config/prisma";

const AlertGenerationState = Annotation.Root({
  userId: Annotation<string>(),
  event: Annotation<{
    id: string;
    title: string;
    description: string | null;
    startTime: Date;
    endTime: Date | null;
    priority: string;
    temporalDimension: string;
  }>(),
  upcomingEvents: Annotation<Array<{ title: string; startTime: Date }>>(),
  alert: Annotation<{
    should_alert: boolean;
    alert_type?: string;
    title?: string;
    message?: string;
    priority?: string;
    delivery?: string;
  } | null>(),
  savedAlertId: Annotation<string | null>(),
});

async function fetchUpcomingEvents(state: typeof AlertGenerationState.State) {
  const upcoming = await prisma.event.findMany({
    where: {
      userId: state.userId,
      startTime: { gte: new Date() },
      temporalDimension: { in: ["VERDANDI", "SKULD"] },
    },
    orderBy: { startTime: "asc" },
    take: 5,
    select: { title: true, startTime: true },
  });

  return { upcomingEvents: upcoming };
}

async function generateAlert(state: typeof AlertGenerationState.State) {
  const llm = createLLM();
  const prompt = PROMPTS.ALERT_GENERATE.replace(
    "{eventTitle}",
    state.event.title
  )
    .replace("{eventDate}", state.event.startTime.toISOString())
    .replace("{priority}", state.event.priority)
    .replace("{description}", state.event.description ?? "Sem descricao")
    .replace(
      "{upcomingEvents}",
      state.upcomingEvents
        .map((e) => `${e.title} - ${e.startTime.toISOString()}`)
        .join("\n")
    );

  try {
    const response = await llm.invoke([new HumanMessage(prompt)]);
    const content = response.content as string;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const alert = jsonMatch
      ? JSON.parse(jsonMatch[0])
      : { should_alert: false };

    return { alert };
  } catch {
    return { alert: { should_alert: false } };
  }
}

async function persistAlert(state: typeof AlertGenerationState.State) {
  if (!state.alert?.should_alert) {
    return { savedAlertId: null };
  }

  const alert = await prisma.alert.create({
    data: {
      userId: state.userId,
      eventId: state.event.id,
      type: (state.alert.alert_type ?? "REMINDER").toUpperCase() as any,
      title: state.alert.title ?? "Alerta",
      message: state.alert.message ?? "",
      priority: (state.alert.priority ?? "MEDIUM").toUpperCase() as any,
    },
  });

  return { savedAlertId: alert.id };
}

function shouldPersist(state: typeof AlertGenerationState.State) {
  return state.alert?.should_alert ? "persistAlert" : END;
}

const graph = new StateGraph(AlertGenerationState)
  .addNode("fetchUpcoming", fetchUpcomingEvents)
  .addNode("generateAlert", generateAlert)
  .addNode("persistAlert", persistAlert)
  .addEdge(START, "fetchUpcoming")
  .addEdge("fetchUpcoming", "generateAlert")
  .addConditionalEdges("generateAlert", shouldPersist, ["persistAlert", END])
  .addEdge("persistAlert", END)
  .compile();

export const alertGenerationGraph = graph;