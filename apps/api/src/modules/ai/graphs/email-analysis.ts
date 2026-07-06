import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { HumanMessage } from "@langchain/core/messages";
import { createLLM, PROMPTS } from "../llm";

const EmailAnalysisState = Annotation.Root({
  email: Annotation<{
    id: string;
    from: string;
    subject: string;
    body: string;
    date: string;
  }>(),
  classification: Annotation<{
    is_event: boolean;
    title?: string;
    date?: string;
    time?: string;
    description?: string;
    priority?: string;
  } | null>(),
  temporalDimension: Annotation<"URD" | "VERDANDI" | "SKULD" | null>(),
  error: Annotation<string | null>(),
});

async function classifyEmail(state: typeof EmailAnalysisState.State) {
  const llm = createLLM();
  const prompt = PROMPTS.EMAIL_CLASSIFY.replace("{from}", state.email.from)
    .replace("{subject}", state.email.subject)
    .replace("{body}", state.email.body.substring(0, 1000));

  try {
    const response = await llm.invoke([new HumanMessage(prompt)]);
    const content = response.content as string;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const classification = jsonMatch
      ? JSON.parse(jsonMatch[0])
      : { is_event: false };

    return { classification };
  } catch (e: any) {
    return { error: e.message, classification: { is_event: false } };
  }
}

async function classifyTemporalDimension(
  state: typeof EmailAnalysisState.State
) {
  if (!state.classification?.is_event || !state.classification.date) {
    return { temporalDimension: null };
  }

  const llm = createLLM();
  const prompt = PROMPTS.EVENT_CLASSIFY.replace(
    "{title}",
    state.classification.title ?? ""
  )
    .replace("{date}", state.classification.date)
    .replace("{description}", state.classification.description ?? "");

  try {
    const response = await llm.invoke([new HumanMessage(prompt)]);
    const content = response.content as string;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const result = jsonMatch
      ? JSON.parse(jsonMatch[0])
      : { dimension: "SKULD" };

    return {
      temporalDimension: result.dimension as "URD" | "VERDANDI" | "SKULD",
    };
  } catch {
    return { temporalDimension: "SKULD" as const };
  }
}

function routeAfterClassification(state: typeof EmailAnalysisState.State) {
  return state.classification?.is_event ? "classifyDimension" : END;
}

const graph = new StateGraph(EmailAnalysisState)
  .addNode("classifyEmail", classifyEmail)
  .addNode("classifyDimension", classifyTemporalDimension)
  .addEdge(START, "classifyEmail")
  .addConditionalEdges("classifyEmail", routeAfterClassification, [
    "classifyDimension",
    END,
  ])
  .addEdge("classifyDimension", END)
  .compile();

export const emailAnalysisGraph = graph;