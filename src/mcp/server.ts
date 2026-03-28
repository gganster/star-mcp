import { createMcpServer } from "mcp-tanstack-start";
import { searchStopsTool } from "./tools/search-stops";
import { nextDeparturesTool } from "./tools/next-departures";

export const mcp = createMcpServer({
  name: "star-mcp",
  version: "1.0.0",
  instructions:
    "MCP server for STAR public transit in Rennes, France. Use search_stops to find stops, then next_departures to get real-time bus schedules.",
  tools: [searchStopsTool, nextDeparturesTool],
});
