import { defineTool } from "mcp-tanstack-start";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchStops } from "../../services/star-api.js";
import { logToolCall } from "../../services/logger.js";

const TOOL_NAME = "search_stops";
const TOOL_DESCRIPTION =
  "Search for bus stops by name on the STAR network (Rennes, France). Returns matching stops with their ID, name, commune, and coordinates.";
const TOOL_PARAMS = z.object({
  query: z.string().describe("Full or partial stop name to search for"),
});

async function executeSearchStops(query: string): Promise<string> {
  const startTime = Date.now();
  try {
    const stops = await searchStops(query);
    logToolCall(TOOL_NAME, { query }, startTime, true);

    if (stops.length === 0) {
      return `No stops found matching "${query}".`;
    }

    const lines = stops.map(
      (s) =>
        `- [${s.code}] ${s.nom} (${s.nomcommune})${s.coordonnees ? ` — lat: ${s.coordonnees.lat}, lon: ${s.coordonnees.lon}` : ""}`
    );

    return `Found ${stops.length} stop(s) matching "${query}":\n\n${lines.join("\n")}`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logToolCall(TOOL_NAME, { query }, startTime, false, message);
    throw new Error(`Error searching stops: ${message}`);
  }
}

export const searchStopsTool = defineTool({
  name: TOOL_NAME,
  description: TOOL_DESCRIPTION,
  parameters: TOOL_PARAMS,
  execute: async ({ query }) => executeSearchStops(query),
});

export function registerSearchStops(server: McpServer): void {
  server.tool(
    TOOL_NAME,
    TOOL_DESCRIPTION,
    { query: z.string().describe("Full or partial stop name to search for") },
    async ({ query }) => {
      try {
        const text = await executeSearchStops(query);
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
