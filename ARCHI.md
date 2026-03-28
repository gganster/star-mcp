# Technical Architecture: Star MCP

## Architecture Overview

**Philosophy**: Minimal, stateless MCP server acting as a typed proxy between AI assistants and the STAR public transit API. No database, no auth, no frontend — just two MCP tools that do one thing well. Architecture inspired by [jherr/ts-mcp](https://github.com/jherr/ts-mcp) with dual transport support (stdio for local dev, SSE/HTTP for production).

**Tech Stack Summary**:
- Framework: TanStack Start (Vite + Vinxi)
- MCP SDK: `@modelcontextprotocol/sdk`
- Transport: stdio (local) + SSE/HTTP (prod)
- Deployment: Firebase App Hosting
- Database: None (stateless proxy)
- Authentication: None (anonymous, forever)

## Backend Architecture

### MCP Server Layer
- **SDK**: `@modelcontextprotocol/sdk`
  - **Why**: Official MCP SDK, standard tool/resource definitions, built-in transport classes
  - **Trade-off**: Only option — it IS the protocol SDK

- **Server instance**: Single `McpServer` shared between transports
  - Tools registered once, served via stdio OR SSE depending on entry point

### Transport Layer

**Local (stdio)**:
- Entry point: `src/stdio.ts` — standalone script
- Uses `StdioServerTransport` from MCP SDK
- Claude Desktop config points to this script
- Run via: `npx tsx src/stdio.ts`

**Production (SSE/HTTP)**:
- Served by TanStack Start via file-based routes
- `GET /api/sse` — SSE connection endpoint (creates `SSEServerTransport`, stores session)
- `POST /api/messages?sessionId=xxx` — message handler (routes JSON-RPC to server)
- Clients connect via: `npx mcp-remote https://your-domain/api/sse`

### API Layer
- **Pattern**: Server Routes (TanStack Start file-based API routes)
  - **Why**: Only 2 HTTP endpoints needed (`/api/sse` + `/api/messages`), no need for server functions
  - **Trade-off**: Simple but sufficient — MCP handles all the RPC complexity

- **Validation**: Zod (via MCP SDK tool input schemas)
  - **Why**: MCP SDK uses Zod-style schemas natively for tool parameters
  - **Trade-off**: None — it's built into the SDK

- **Security**: STAR API key stored in env variable, never exposed to MCP clients

### STAR API Client
- **HTTP Client**: Native `fetch` (no axios/ky needed)
  - **Why**: 2 endpoints, simple GET requests, no interceptors needed
  - **Trade-off**: Less features than axios but zero dependencies

- **Base URL**: `https://data.explore.star.fr/api/explore/v2.1/catalog/datasets/`
- **Auth**: `Authorization: Apikey ${STAR_API_KEY}` header
- **Datasets**:
  - Passages temps reel: `tco-bus-circulation-passages-tr`
  - Arrets: dataset TBD (a valider avec la doc STAR)

### Logging Service
- **Pattern**: Centralized service (`src/services/logger.ts`)
  - Appelé manuellement dans chaque tool handler
  - MVP: `console.log` structured (tool name, params, response time, success/error)
  - Future: doublé d'un write Firestore pour persistence
  - **Why**: Permet de tracker la metric principale (nombre de requetes) sans DB
  - **Trade-off**: Pas de persistence en MVP — les logs disparaissent au restart

## MCP Tools

### Tool 1: `search_stops`
- **Input**: `{ query: string }` — nom partiel d'arret (ex: "republique", "gare")
- **Output**: Liste d'arrets `[{ id, name, lines }]`
- **API call**: GET dataset arrets, filtre `where=nomarret LIKE "%query%"`

### Tool 2: `next_departures`
- **Input**: `{ stopId: string, line?: string }` — identifiant arret, optionnellement une ligne
- **Output**: Liste de passages `[{ line, destination, arrivalTime, waitMinutes }]`
- **API call**: GET `tco-bus-circulation-passages-tr/records?where=idarret LIKE "${stopId}"`

## Infrastructure & Deployment

- **Platform**: Firebase App Hosting
  - **Why**: Choix utilisateur, supporte Node.js long-lived (necessaire pour SSE)
  - **Trade-off**: Plus lourd qu'un simple Node server, mais managed

- **Environment Variables**:
  - `STAR_API_KEY` — cle API STAR (obligatoire)

- **Region Strategy**: Single region (Europe — proche des utilisateurs Rennais)
- **Background Jobs**: Not needed
- **Monitoring**: Console logs (MVP), Firebase monitoring (future)

## Folder Structure

```
star-mcp/
├── src/
│   ├── routes/
│   │   ├── __root.tsx              # Root layout (minimal)
│   │   ├── index.tsx               # Landing page (usage instructions)
│   │   ├── api.sse.ts              # GET /api/sse — SSE transport
│   │   └── api.messages.ts         # POST /api/messages — message handler
│   ├── mcp/
│   │   ├── server.ts               # McpServer instance + tool registration
│   │   └── tools/
│   │       ├── search-stops.ts     # search_stops tool definition
│   │       └── next-departures.ts  # next_departures tool definition
│   ├── services/
│   │   ├── star-api.ts             # STAR API client (fetch wrapper)
│   │   └── logger.ts               # Logging service (console, future Firestore)
│   ├── stdio.ts                    # Stdio entry point (local dev)
│   ├── client.tsx                  # Client entry
│   ├── router.tsx                  # Router setup
│   └── ssr.tsx                     # SSR entry
├── .env                            # STAR_API_KEY
├── app.config.ts                   # TanStack Start config
├── package.json
├── tsconfig.json
├── PRD.md
└── ARCHI.md
```

## Architecture Decision Records

### ADR-001: TanStack Start over plain Node.js/Express
- **Context**: Need an HTTP server for SSE transport in production
- **Decision**: TanStack Start (via Vinxi/Vite)
- **Alternatives**: Express, Fastify, Hono, plain Node.js http
- **Rationale**: User preference, file-based routing for clean API structure, Vite-powered DX, matches jherr/ts-mcp pattern proven to work with MCP
- **Consequences**: Heavier than Express for a pure API, but provides a minimal landing page and better DX

### ADR-002: Dual transport (stdio + SSE)
- **Context**: MCP clients use different transports — Claude Desktop uses stdio locally, remote clients need HTTP
- **Decision**: Support both via shared McpServer instance
- **Alternatives**: SSE only (force `mcp-remote` even locally), stdio only (no remote)
- **Rationale**: stdio is the standard for local MCP, SSE is required for cloud deployment. Same server logic, different transport wrappers
- **Consequences**: Two entry points to maintain, but transport code is <20 lines each

### ADR-003: No database in MVP
- **Context**: Need to track request metrics (PRD success criteria)
- **Decision**: Console.log structured logging, no DB
- **Alternatives**: SQLite, Firestore from day 1
- **Rationale**: 2-day timeline, stateless proxy pattern, logs sufficient for initial tracking. Logger service designed for future Firestore integration
- **Consequences**: Metrics lost on restart — acceptable for MVP, Firestore planned for v2

### ADR-004: Native fetch over HTTP client libraries
- **Context**: Need to call STAR API (2 REST endpoints)
- **Decision**: Native `fetch()`
- **Alternatives**: axios, ky, got
- **Rationale**: Only 2 simple GET calls with one header. Zero dependencies > convenience wrappers for this scale
- **Consequences**: Manual error handling, but trivial at this scale

## Cost Estimation

### Monthly at Scale
- Firebase App Hosting: $0 (free tier covers low traffic)
- STAR API: $0 (public API, free access)
- Domain: $0 (not needed — MCP clients connect via URL)
- **Total**: ~$0/month for MVP scale

### Free Tier Limits
- Firebase App Hosting: Generous free tier for low-traffic Node.js apps
- STAR API: Rate limits TBD (a verifier dans la doc)

## Implementation Priority

### Phase 1: Foundation (Jour 1 matin)
1. Init TanStack Start project (Vinxi + Vite + TypeScript)
2. Install `@modelcontextprotocol/sdk`
3. Create McpServer instance (`src/mcp/server.ts`)
4. Setup SSE routes (`api.sse.ts` + `api.messages.ts`)
5. Setup stdio entry point (`src/stdio.ts`)
6. Create logger service (`src/services/logger.ts`)

### Phase 2: Core Features (Jour 1 aprem + Jour 2 matin)
1. Create STAR API client (`src/services/star-api.ts`)
2. Implement `search_stops` tool
3. Implement `next_departures` tool
4. Test via Claude Desktop (stdio)

### Phase 3: Polish (Jour 2 aprem)
1. Error handling (API down, invalid stop, rate limits)
2. Minimal landing page (usage instructions)
3. README avec instructions d'installation
4. Deploy sur Firebase App Hosting
