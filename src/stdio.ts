import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerSearchStops } from "./mcp/tools/search-stops.js";
import { registerNextDepartures } from "./mcp/tools/next-departures.js";

const server = new McpServer({
  name: "star-mcp",
  version: "1.0.0",
});

registerSearchStops(server);
registerNextDepartures(server);

const transport = new StdioServerTransport();
await server.connect(transport);
