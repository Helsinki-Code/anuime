import { createFileRoute } from "@tanstack/react-router";

import { handleMcpRequest } from "../../packages/mcp/src/http";
import { configureMascotBackend } from "../../packages/mcp/src/mascot-tools";
import { configureAnuimeRepository } from "../../packages/mcp/src/repository";
import { gateMcp } from "../account/oauth.server";
import { createMascotBackend } from "../lib/anuime/mascot/backend.server";
import { productionMcpRepository } from "../lib/anuime/mcp-repository.server";

configureAnuimeRepository(productionMcpRepository);
configureMascotBackend(createMascotBackend());

// Free tools work without sign-in here. /mcp/account is the same server behind browser sign-in.
const mcpHandler = ({ request }: { request: Request }) =>
  gateMcp(request, "/mcp", handleMcpRequest);

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      GET: mcpHandler,
      POST: mcpHandler,
      DELETE: mcpHandler,
      OPTIONS: mcpHandler,
    },
  },
});
