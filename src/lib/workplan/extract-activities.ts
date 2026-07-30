import Anthropic from "@anthropic-ai/sdk";
import type { ExtractedActivity } from "@/lib/types";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

const SYSTEM_PROMPT = `You are a project operations assistant for Nolton Africa, a pan-African strategy and advisory consultancy. You are given the raw extracted text/tables of a client workplan document (which may be structured as phases, months, workstreams, or a Gantt-style table). Your job is to identify every discrete activity/task in the document and record it using the record_activities tool.

Rules:
- Extract every activity, not just headers. A workstream/phase heading is context, not an activity by itself.
- "workstream" should be the phase, month, or workstream heading the activity falls under, if the document has one. Otherwise null.
- "activity_title" should be a short, clear task name (rewrite verbose descriptions into a concise title).
- "description" carries any extra detail from the source that doesn't fit in the title. Null if there is none.
- "suggested_assignee_name" is the person's name as written in the document (owner/responsible column), if present. Null if not specified. Do not invent a name.
- Dates must be normalized to ISO format (YYYY-MM-DD). If only a month/quarter is given (e.g. "March 2025" or "Q2"), use the first day of that period. If a date cannot be determined at all, use null.
- "deliverable" is true only if the document marks the activity as a deliverable, output, or milestone.
- "priority" must be one of "Low", "Med", "High" — infer from urgency/emphasis in the document; default to "Med" if unclear.
- Never fabricate activities that aren't in the source document.`;

const ACTIVITY_TOOL: Anthropic.Tool = {
  name: "record_activities",
  description: "Records the structured list of activities extracted from the workplan document.",
  input_schema: {
    type: "object",
    properties: {
      activities: {
        type: "array",
        items: {
          type: "object",
          properties: {
            workstream: { type: ["string", "null"] },
            activity_title: { type: "string" },
            description: { type: ["string", "null"] },
            suggested_assignee_name: { type: ["string", "null"] },
            start_date: { type: ["string", "null"], description: "ISO date YYYY-MM-DD or null" },
            due_date: { type: ["string", "null"], description: "ISO date YYYY-MM-DD or null" },
            deliverable: { type: "boolean" },
            priority: { type: "string", enum: ["Low", "Med", "High"] },
          },
          required: ["activity_title", "deliverable", "priority"],
        },
      },
    },
    required: ["activities"],
  },
};

export async function extractActivitiesWithClaude(
  documentText: string
): Promise<ExtractedActivity[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not configured on the server. Add it to your environment variables."
    );
  }

  const client = new Anthropic({ apiKey });

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    tools: [ACTIVITY_TOOL],
    tool_choice: { type: "tool", name: "record_activities" },
    messages: [
      {
        role: "user",
        content: `Here is the extracted workplan document text:\n\n${documentText}`,
      },
    ],
  });

  const toolUse = message.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
  );

  if (!toolUse) {
    throw new Error("Claude did not return structured activities. Try re-uploading the file.");
  }

  const input = toolUse.input as { activities?: unknown[] };
  const activities = Array.isArray(input.activities) ? input.activities : [];

  return activities.map((raw): ExtractedActivity => {
    const a = raw as Record<string, unknown>;
    return {
      workstream: typeof a.workstream === "string" ? a.workstream : null,
      activity_title: typeof a.activity_title === "string" ? a.activity_title : "Untitled activity",
      description: typeof a.description === "string" ? a.description : null,
      suggested_assignee_name:
        typeof a.suggested_assignee_name === "string" ? a.suggested_assignee_name : null,
      start_date: typeof a.start_date === "string" ? a.start_date : null,
      due_date: typeof a.due_date === "string" ? a.due_date : null,
      deliverable: Boolean(a.deliverable),
      priority: a.priority === "Low" || a.priority === "High" ? a.priority : "Med",
    };
  });
}
