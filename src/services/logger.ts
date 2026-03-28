interface LogEntry {
  timestamp: string;
  tool: string;
  params: Record<string, unknown>;
  durationMs: number;
  success: boolean;
  error?: string;
}

export function logToolCall(
  tool: string,
  params: Record<string, unknown>,
  startTime: number,
  success: boolean,
  error?: string
): void {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    tool,
    params,
    durationMs: Date.now() - startTime,
    success,
    error,
  };
  console.log(JSON.stringify(entry));
}
