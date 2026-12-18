import { createFileRoute } from "@tanstack/react-router";

import { handleMcpRequest } from "../../packages/mcp/src/http";
import { configureMascotBackend } from "../../packages/mcp/src/mascot-tools";
import { configureAnuimeRepository } from "../../packages/mcp/src/repository";
import { createMascotBackend } from "../lib/anuime/mascot/backend.server";
import { productionMcpRepository } from "../lib/anuime/mcp-repository.server";

configureAnuimeRepository(productionMcpRepository);
configureMascotBackend(createMascotBackend());

const mcpHandler = ({ request }: { request: Request }) => handleMcpRequest(request);

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      GET: mcpHandler,
      POST: mcpHandler,
      DELETE: mcpHandler,
    },
  },
});
