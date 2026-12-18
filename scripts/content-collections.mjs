// Generates `.content-collections/generated` so type checks can resolve the
// "content-collections" import before a dev server or build has run (as in CI).
import path from "node:path";

import { createBuilder } from "@content-collections/core";

const builder = await createBuilder(path.resolve("content-collections.ts"));
await builder.build();
