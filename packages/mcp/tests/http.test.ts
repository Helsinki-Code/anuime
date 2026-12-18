import { describe, expect, it } from "vitest";

import { handleMcpRequest } from "../src/http.js";

const headers = {
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
};

function post(body: unknown) {
  return handleMcpRequest(
    new Request("https://anuime.com/mcp", { method: "POST", headers, body: JSON.stringify(body) }),
  );
}

describe("AnUIme MCP over Streamable HTTP", () => {
  it("answers initialize and tools/list with JSON", async () => {
    const init = await post({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "test", version: "1" },
      },
    });
    expect(init.status).toBe(200);
    expect(await init.json()).toMatchObject({ result: { serverInfo: { name: "anuime" } } });

    const tools = await post({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect(tools.status).toBe(200);
    const body = (await tools.json()) as { result: { tools: unknown[] } };
    expect(body.result.tools.length).toBeGreaterThan(0);
  });

  it("accepts the initialized notification", async () => {
    const response = await post({ jsonrpc: "2.0", method: "notifications/initialized" });
    expect(response.status).toBe(202);
  });

  it.each(["GET", "DELETE"])("answers %s with 405 so clients use POST", async (method) => {
    const response = await handleMcpRequest(
      new Request("https://anuime.com/mcp", { method, headers: { accept: "text/event-stream" } }),
    );
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });
});
