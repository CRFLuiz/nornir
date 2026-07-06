import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { HumanMessage } from "@langchain/core/messages";
import { createLLM, PROMPTS } from "../llm";
import { prisma } from "../../../config/prisma";

const ConflictDetectionState = Annotation.Root({
  userId: Annotation<string>(),
  date: Annotation<string>(),
  events: Annotation<
    Array<{
      id: string;
      title: string;
      startTime: Date;
      endTime: Date | null;
    }>
  >(),
  analysis: Annotation<{
    has_conflicts: boolean;
    conflicts: Array<{
      event1: string;
      event2: string;
      type: string;
      suggestion: string;
    }>;
    free_slots: Array<{ start: string; end: string }>;
  } | null>(),
});

async function fetchDayEvents(state: typeof ConflictDetectionState.State) {
  const date = new Date(state.date);
  const startOfDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  const events = await prisma.event.findMany({
    where: {
      userId: state.userId,
      startTime: { gte: startOfDay, lt: endOfDay },
    },
    orderBy: { startTime: "asc" },
    select: { id: true, title: true, startTime: true, endTime: true },
  });

  return { events };
}

async function analyzeConflicts(state: typeof ConflictDetectionState.State) {
  if (state.events.length < 2) {
    return {
      analysis: {
        has_conflicts: false,
        conflicts: [],
        free_slots: [],
      },
    };
  }

  const llm = createLLM();
  const eventsList = state.events
    .map(
      (e) =>
        `- ${e.title}: ${e.startTime.toISOString()}${
          e.endTime ? ` - ${e.endTime.toISOString()}` : ""
        }`
    )
    .join("\n");

  const prompt = PROMPTS.CONFLICT_DETECT.replace("{eventsList}", eventsList);

  try {
    const response = await llm.invoke([new HumanMessage(prompt)]);
    const content = response.content as string;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const analysis = jsonMatch
      ? JSON.parse(jsonMatch[0])
      : { has_conflicts: false, conflicts: [], free_slots: [] };

    return { analysis };
  } catch {
    return {
      analysis: { has_conflicts: false, conflicts: [], free_slots: [] },
    };
  }
}

const graph = new StateGraph(ConflictDetectionState)
  .addNode("fetchEvents", fetchDayEvents)
  .addNode("analyzeConflicts", analyzeConflicts)
  .addEdge(START, "fetchEvents")
  .addEdge("fetchEvents", "analyzeConflicts")
  .addEdge("analyzeConflicts", END)
  .compile();

export const conflictDetectionGraph = graph;