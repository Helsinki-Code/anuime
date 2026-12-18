import { createFileRoute } from "@tanstack/react-router";

import { handleMcpRequest } from "../../packages/mcp/src/http";
import { configureMascotBackend } from "../../packages/mcp/src/mascot-tools";
import { configureAnuimeRepository } from "../../packages/mcp/src/repository";
import { gateMcp } from "../account/oauth.server";
import { createMascotBackend } from "../lib/anuime/mascot/backend.server";
import { productionMcpRepository } from "../lib/anuime/mcp-repository.server";

configureAnuimeRepository(productionMcpRepository);
configureMascotBackend(createMascotBackend());

// The signed-in MCP endpoint: no bearer answers 401 with the OAuth metadata link, which makes
// Claude, Cursor and VS Code open AnUIme's sign-in page in the browser.
const mcpHandler = ({ request }: { request: Request }) =>
  gateMcp(request, "/mcp/account", handleMcpRequest);

export const Route = createFileRoute("/mcp_/account")({
  server: {
    handlers: {
      GET: mcpHandler,
      POST: mcpHandler,
      DELETE: mcpHandler,
      OPTIONS: mcpHandler,
    },
  },
});
