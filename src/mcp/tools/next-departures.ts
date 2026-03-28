import { defineTool } from "mcp-tanstack-start";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getNextDepartures } from "../../services/star-api.js";
import { logToolCall } from "../../services/logger.js";

const TOOL_NAME = "next_departures";
const TOOL_DESCRIPTION =
  "Get next bus departures at a stop on the STAR network (Rennes, France). Returns upcoming departures grouped by line and destination. When multiple physical stops share the same name, departures from all platforms are included — the AI should use idarret to disambiguate if the user asks about a specific platform.";
const TOOL_PARAMS = z.object({
  stopName: z.string().describe("Full or partial stop name"),
  line: z
    .string()
    .optional()
    .describe("Filter by line short name, e.g. C1, 53"),
});

async function executeNextDepartures(
  stopName: string,
  line?: string
): Promise<string> {
  const startTime = Date.now();
  try {
    const departures = await getNextDepartures(stopName, line);
    logToolCall("next_departures", { stopName, line }, startTime, true);

    if (departures.length === 0) {
      return `No upcoming departures found at "${stopName}"${line ? ` for line ${line}` : ""}.`;
    }

    const platformMap = new Map<string, Set<string>>();
    for (const d of departures) {
      if (!platformMap.has(d.idarret)) {
        platformMap.set(d.idarret, new Set());
      }
      platformMap.get(d.idarret)!.add(d.nomcourtligne);
    }

    let disambiguationNote = "";
    if (platformMap.size > 1) {
      const platformLines = Array.from(platformMap.entries())
        .map(
          ([id, lines]) =>
            `  Platform ${id}: lines ${Array.from(lines).join(", ")}`
        )
        .join("\n");
      disambiguationNote = `Note: "${stopName}" has ${platformMap.size} physical platforms:\n${platformLines}\n\n`;
    }

    const grouped = new Map<string, typeof departures>();
    for (const d of departures) {
      const key = `${d.nomcourtligne} -> ${d.destination}`;
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(d);
    }

    const now = Date.now();
    const sections = Array.from(grouped.entries()).map(([key, deps]) => {
      const times = deps
        .map((d) => {
          const dt = new Date(d.depart);
          const time = dt.toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          });
          const waitMs = dt.getTime() - now;
          const waitMin = Math.max(0, Math.round(waitMs / 60000));
          const tag =
            d.precision === "Temps réel" ? " (real-time)" : " (scheduled)";
          return `    ${time} — in ${waitMin} min${tag}`;
        })
        .join("\n");
      return `  ${key}\n${times}`;
    });

    return `${disambiguationNote}Departures at "${stopName}"${line ? ` (line ${line})` : ""}:\n\n${sections.join("\n\n")}`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logToolCall("next_departures", { stopName, line }, startTime, false, message);
    throw new Error(`Error fetching departures: ${message}`);
  }
}

export const nextDeparturesTool = defineTool({
  name: TOOL_NAME,
  description: TOOL_DESCRIPTION,
  parameters: TOOL_PARAMS,
  execute: async ({ stopName, line }) => executeNextDepartures(stopName, line),
});

export function registerNextDepartures(server: McpServer): void {
  server.tool(
    TOOL_NAME,
    TOOL_DESCRIPTION,
    {
      stopName: z.string().describe("Full or partial stop name"),
      line: z
        .string()
        .optional()
        .describe("Filter by line short name, e.g. C1, 53"),
    },
    async ({ stopName, line }) => {
      try {
        const text = await executeNextDepartures(stopName, line);
        return { content: [{ type: "text" as const, text }] };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return {
          isError: true,
          content: [{ type: "text" as const, text: message }],
        };
      }
    }
  );
}
