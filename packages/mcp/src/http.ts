import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { createAnuimeMcpServer } from "./server.js";

// The server is stateless (no sessions), so there is no standalone SSE stream
// to open on GET and no session to end on DELETE. The MCP Streamable HTTP spec
// says such servers answer 405, which tells clients to use POST only. Opening
// an SSE stream here would hand clients a stream that closes immediately.
function methodNotAllowed(): Response {
  return Response.json(
    {
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed. Send JSON-RPC requests with POST." },
      id: null,
    },
    { status: 405, headers: { allow: "POST" } },
  );
}

export async function handleMcpRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") return methodNotAllowed();

  const server = createAnuimeMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);

  try {
    return await transport.handleRequest(request);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown MCP transport error.";
    return Response.json(
      {
        jsonrpc: "2.0",
        error: { code: -32603, message },
        id: null,
      },
      { status: 500 },
    );
  } finally {
    await server.close();
  }
}
