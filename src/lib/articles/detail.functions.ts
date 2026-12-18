import { createServerFn } from "@tanstack/react-start";

export const getArticleDetail = createServerFn({ method: "GET" })
  .validator((data: unknown) => {
    if (
      typeof data !== "object" ||
      data === null ||
      typeof (data as { kind?: unknown }).kind !== "string" ||
      typeof (data as { slug?: unknown }).slug !== "string"
    ) {
      throw new Error("Expected an article kind and slug.");
    }

    return data as { kind: string; slug: string };
  })
  .handler(async ({ data }) => {
    const { getArticleDetailData } = await import("./detail.server");

    return getArticleDetailData(data);
  });

export const getArticleIndex = createServerFn({ method: "GET" })
  .validator((data: unknown) => {
    if (
      typeof data !== "object" ||
      data === null ||
      typeof (data as { kind?: unknown }).kind !== "string"
    ) {
      throw new Error("Expected an article kind.");
    }

    return data as { kind: string };
  })
  .handler(async ({ data }) => {
    const { getArticleIndexData } = await import("./detail.server");

    return getArticleIndexData(data);
  });
