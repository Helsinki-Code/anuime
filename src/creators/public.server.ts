/** Public reads for creator character pages. Only live characters are ever returned. */
import { INCLUDED, STANDARD_LICENSE, cleanPage, type CreatorPage } from "./catalog";

export type PublicCreatorCharacter = {
  slug: string;
  name: string;
  creator: string;
  creatorBio: string | null;
  founding: boolean;
  featured: boolean;
  priceCents: number;
  published: string | null;
  page: CreatorPage;
  license: string;
};

type Row = {
  slug: string;
  name: string;
  owner: string;
  founding: boolean;
  featured: boolean;
  price_cents: number;
  published: string | null;
  page: unknown;
};

/** Loaded lazily, so pages render (with no creator characters) where Supabase isn't set up. */
async function database() {
  const { database: connect } = await import("../account/store.server");
  return connect();
}

function configured() {
  return !!process.env.VITE_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
}

async function shape(rows: Row[]): Promise<PublicCreatorCharacter[]> {
  if (!rows.length) return [];
  const { data: profiles } = await (
    await database()
  )
    .from("creator_profiles")
    .select("owner,display_name,bio")
    .in("owner", [...new Set(rows.map((r) => r.owner))])
    .throwOnError();
  return rows.map((r) => {
    const profile = profiles.find((p) => p.owner === r.owner);
    const page = cleanPage(r.page);
    return {
      slug: r.slug,
      name: r.name,
      creator: (profile?.display_name as string | undefined) ?? "AnUIme creator",
      creatorBio: (profile?.bio as string | null | undefined) ?? null,
      founding: r.founding,
      featured: r.featured,
      priceCents: r.price_cents,
      published: r.published,
      page: { ...page, includes: page.includes?.length ? page.includes : INCLUDED.slice(0, 4) },
      license: STANDARD_LICENSE,
    };
  });
}

const COLUMNS = "slug,name,owner,founding,featured,price_cents,published,page";

export async function liveCreatorCharacters() {
  if (!configured()) return [];
  try {
    const { data } = await (
      await database()
    )
      .from("creator_characters")
      .select(COLUMNS)
      .eq("status", "live")
      .order("featured", { ascending: false })
      .order("published", { ascending: false })
      .limit(60)
      .throwOnError();
    return await shape(data as Row[]);
  } catch (error) {
    console.error("Creator list failed", error instanceof Error ? error.message : "Unknown");
    return [];
  }
}

export async function creatorCharacter(slug: string) {
  if (!configured() || !/^[a-z0-9-]{3,40}$/u.test(slug)) return null;
  const { data } = await (
    await database()
  )
    .from("creator_characters")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle()
    .throwOnError();
  return data ? ((await shape([data as Row]))[0] ?? null) : null;
}

/** Founding spots still open, for the /creators offer page. */
export async function foundingSpotsLeft(slots: number) {
  if (!configured()) return slots;
  try {
    const { count } = await (
      await database()
    )
      .from("creator_characters")
      .select("id", { count: "exact", head: true })
      .eq("founding", true)
      .not("status", "in", "(applied,rejected)")
      .throwOnError();
    return Math.max(0, slots - (count ?? 0));
  } catch {
    return slots;
  }
}
