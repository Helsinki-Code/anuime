import { createServerFn } from "@tanstack/react-start";

export const getLiveCreatorCharacters = createServerFn({ method: "GET" }).handler(async () => {
  const { liveCreatorCharacters } = await import("./public.server");
  return liveCreatorCharacters();
});

export const getCreatorCharacter = createServerFn({ method: "GET" })
  .validator((data: unknown) => {
    if (
      typeof data !== "object" ||
      data === null ||
      typeof (data as { slug?: unknown }).slug !== "string"
    )
      throw new Error("Expected a slug.");
    return data as { slug: string };
  })
  .handler(async ({ data }) => {
    const { creatorCharacter } = await import("./public.server");
    return creatorCharacter(data.slug);
  });

export const getFoundingSpots = createServerFn({ method: "GET" }).handler(async () => {
  const [{ foundingSpotsLeft }, { FOUNDING_SLOTS }] = await Promise.all([
    import("./public.server"),
    import("./catalog"),
  ]);
  return foundingSpotsLeft(FOUNDING_SLOTS);
});
