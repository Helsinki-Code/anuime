"use client";

import { AnuimeAtlasDiagnosticInput } from "./anuime-atlas-diagnostic-input";
export function Preview() {
  return (
    <div className="grid w-72 gap-4">
      <AnuimeAtlasDiagnosticInput label="Endpoint" placeholder="api.atlas.dev" hint="HTTPS only" />
      <AnuimeAtlasDiagnosticInput
        label="Port"
        defaultValue="99999"
        error="Port out of range (1–65535)."
      />
    </div>
  );
}
