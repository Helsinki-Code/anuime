import { AtlasSaas } from "@/components/premium/atlas-saas";
import { KiraPortfolio } from "@/components/premium/kira-portfolio";
import { MochiCommunity } from "@/components/premium/mochi-community";
import type { CharacterId } from "@/lib/anuime/characters";

/**
 * The premium template experiences (AnUIme 2.5, section 10). Each one is a working, multi-page
 * product built from that character's own registry components, with in-memory sample data.
 */
export function TemplatePreview({ character }: { character: CharacterId }) {
  if (character === "kira") return <KiraPortfolio />;
  if (character === "mochi") return <MochiCommunity />;
  return <AtlasSaas />;
}
