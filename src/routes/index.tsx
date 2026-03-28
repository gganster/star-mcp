import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <div style={{ maxWidth: "600px", margin: "4rem auto", padding: "2rem", fontFamily: "system-ui" }}>
      <h1>star-mcp</h1>
      <p>MCP server for STAR public transit (Rennes, France). Provides real-time bus schedules to AI assistants.</p>
      <h2>Connect via HTTP (Streamable HTTP)</h2>
      <pre><code>npx mcp-remote http://localhost:3000/api/mcp</code></pre>
      <h2>Connect via stdio</h2>
      <pre><code>npx tsx src/stdio.ts</code></pre>
      <h2>Available tools</h2>
      <ul>
        <li><strong>search_stops</strong> -- Find bus stops by name</li>
        <li><strong>next_departures</strong> -- Get upcoming bus departures</li>
      </ul>
    </div>
  );
}
