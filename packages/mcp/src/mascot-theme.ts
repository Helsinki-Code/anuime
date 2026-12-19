import type { SlotKind } from "./mascot-catalog.js";
import { MascotError } from "./mascot-plan.js";
import type { CharacterId } from "./schema.js";

// Make Mascot: the site theme. The character keeps who they are (face, hair,
// eyes, body marks) but is dressed and equipped for the customer's business,
// and every image shows them doing something that business does. A plumbing
// site gets the character in work coveralls fixing a pipe, not holding swords.

export type SiteTheme = {
  /** What the business does, in the agent's or customer's words. */
  business: string;
  /** The matched industry id, or "custom" when nothing in the table matched. */
  industry: string;
  outfit: string;
  props: string[];
  setting: string;
  /** One activity per slot kind; slots can still override their own. */
  activities: Record<SlotKind, string>;
  /** "derived" when AnUIme chose it, "agent" when the agent supplied any field. */
  source: "derived" | "agent";
  /** The industry preset's look: how polished the character should appear. */
  look?: ThemeLook;
};

export type ThemeLook = "professional" | "practical" | "friendly";

/** How each preset look is written into the image prompt. */
export const LOOK_DIRECTIONS: Record<ThemeLook, string> = {
  professional:
    "Polished professional look: neat, pressed, well-fitted clothes, tidy hair, calm and confident posture. No battle damage, no glowing effects on the clothes, no armour, no weapons.",
  practical:
    "Practical working look: sturdy, clean work clothes worn properly, with real safety gear where the job needs it (gloves, goggles, boots). No armour, no weapons, no glowing effects on the clothes.",
  friendly:
    "Friendly, approachable look: tidy smart-casual clothes and a warm, open posture. No armour, no weapons.",
};

export type ThemeOverride = {
  outfit?: string;
  props?: string[];
  setting?: string;
  activities?: Partial<Record<SlotKind, string>>;
};

type Industry = {
  id: string;
  match: RegExp;
  /** The preset look for this trade. */
  look?: ThemeLook;
  /** Alcohol, gambling or nightlife: never for a character under 21. */
  adultsOnly?: boolean;
  outfit: string;
  props: string[];
  setting: string;
  /** The main thing the trade does, as a verb phrase. */
  work: string;
  /** Looking for a fault or something missing. */
  inspect: string;
  /** The finished result to stand beside. */
  done: string;
  /** Showing or explaining something to a customer. */
  explain: string;
  /** A harmless, slightly comic mishap of the trade. */
  mishap: string;
};

const INDUSTRIES: readonly Industry[] = [
  {
    id: "bar",
    adultsOnly: true,
    match:
      /\b(cocktail bar|wine bar|sports bar|bar and grill|pub|brewer\w*|winer\w*|cocktail\w*|nightclub|night club|liquor|taproom|distiller\w*|wine shop|casino|bartend\w*)\b/iu,
    outfit: "a neat bartender's waistcoat over a crisp shirt with rolled sleeves",
    props: ["a cocktail shaker", "a polished glass", "a bar towel"],
    setting: "a warm, softly lit bar counter",
    work: "shaking a cocktail behind the bar",
    inspect: "holding a glass up to the light to check it is spotless",
    done: "setting a finished drink on the counter with a smile",
    explain: "pointing at a chalkboard menu",
    mishap: "catching a slipping glass just in time",
  },
  {
    id: "plumbing",
    look: "practical",
    match:
      /\b(plumb\w*|pipe\w*|drain\w*|leak\w*|water heater|boiler|faucet|tap repair|sewer|septic)\b/iu,
    outfit: "navy work coveralls with rolled sleeves, a utility tool belt and sturdy work boots",
    props: ["a pipe wrench", "a plunger", "a coil of copper pipe"],
    setting: "a clean kitchen with an open under-sink cabinet",
    work: "kneeling at an open sink cabinet, tightening a pipe joint with a pipe wrench",
    inspect: "peering into an open drain pipe with a small torch",
    done: "standing beside a freshly fixed, dripless kitchen tap",
    explain: "pointing at a cutaway of a pipe joint to explain the fix",
    mishap: "caught by a small harmless spray from a loose pipe, wiping water off their face",
  },
  {
    id: "electrical",
    look: "practical",
    match:
      /\b(electric\w*|wiring|rewir\w*|circuit|fuse box|breaker|lighting install\w*|ev charger)\b/iu,
    outfit: "a high-visibility work vest over a work shirt, insulated gloves and a tool belt",
    props: ["a voltage tester", "insulated pliers", "a coil of cable"],
    setting: "a tidy utility room with an open breaker panel",
    work: "checking an open breaker panel with a voltage tester",
    inspect: "tracing a cable along a wall with a torch",
    done: "flipping on a bright, newly fitted light",
    explain: "holding up a neat wiring diagram on a clipboard",
    mishap: "standing in a dark room holding a torch, with a puzzled look at a tripped breaker",
  },
  {
    id: "hvac",
    look: "practical",
    match: /\b(hvac|air ?con\w*|heating|cooling|furnace|heat pump|ventilation|duct\w*)\b/iu,
    outfit:
      "grey work coveralls with a company-style chest patch left blank, gloves and work boots",
    props: ["a gauge set", "a screwdriver", "a replacement air filter"],
    setting: "beside an outdoor air-conditioning unit on a sunny day",
    work: "servicing an open air-conditioning unit with a gauge set",
    inspect: "checking an air vent with a small anemometer",
    done: "relaxing in front of a vent blowing cool air",
    explain: "showing a clean and a dirty air filter side by side",
    mishap: "fanning themself in a too-warm room, looking at a thermostat",
  },
  {
    id: "construction",
    look: "practical",
    match:
      /\b(construct\w*|builder|building contractor|renovat\w*|remodel\w*|handyman|carpent\w*|roof\w*|contractor|home repair)\b/iu,
    outfit: "a hard hat, a high-visibility vest over work clothes and steel-toe boots",
    props: ["a tape measure", "a level", "a cordless drill"],
    setting: "a bright half-finished room with timber framing",
    work: "measuring a wall frame with a tape measure",
    inspect: "checking a shelf with a spirit level",
    done: "standing proudly in a finished, freshly painted room",
    explain: "unrolling a blueprint to show the plan",
    mishap: "holding a shelf that has slipped at one end, sheepish",
  },
  {
    id: "cleaning",
    look: "practical",
    match: /\b(clean\w*|janitor\w*|maid|housekeep\w*|laundry|pressure wash\w*|carpet care)\b/iu,
    outfit: "a fresh work polo, an apron with pockets and rubber gloves",
    props: ["a spray bottle", "a microfiber cloth", "a mop"],
    setting: "a sunny, sparkling living room",
    work: "polishing a window with a spray bottle and cloth",
    inspect: "checking under a sofa with a torch for dust",
    done: "standing in a spotless room, light glinting off the surfaces",
    explain: "holding up a cleaning checklist on a clipboard",
    mishap: "slipping lightly on a just-mopped floor, arms out for balance",
  },
  {
    id: "landscaping",
    look: "practical",
    match:
      /\b(landscap\w*|garden\w*|lawn\w*|tree (?:care|service)|nursery|horticult\w*|florist|flower\w*)\b/iu,
    outfit: "a canvas work apron over a work shirt, gardening gloves and boots",
    props: ["pruning shears", "a watering can", "a potted seedling"],
    setting: "a green garden with tidy flower beds",
    work: "trimming a hedge with pruning shears",
    inspect: "kneeling to examine a plant's leaves",
    done: "standing in a blooming, freshly landscaped garden",
    explain: "holding up a seedling to show its roots",
    mishap: "tangled in a garden hose, laughing",
  },
  {
    id: "auto",
    look: "practical",
    match:
      /\b(auto ?repair|mechanic|car (?:repair|service|wash|detailing)|garage|tyre|tire|vehicle|automotive|body shop)\b/iu,
    outfit: "work coveralls with rolled sleeves and a shop rag in the back pocket",
    props: ["a socket wrench", "a diagnostic tablet", "a jack stand"],
    setting: "a clean workshop with a car on a lift",
    work: "working under a raised car's open bonnet with a socket wrench",
    inspect: "reading a diagnostic tablet plugged into a car",
    done: "handing over car keys beside a gleaming car",
    explain: "pointing at a part on the diagnostic tablet",
    mishap: "with a small smudge of grease on their cheek, grinning",
  },
  {
    id: "food",
    match:
      /\b(restaurant|cafe|caf\u00e9|coffee|bakery|bake\w*|catering|kitchen|chef|food truck|pizza|sushi|bistro|diner|bar\b)/iu,
    outfit: "a crisp chef's jacket and apron, sleeves pushed up",
    props: ["a chef's knife and cutting board", "a steaming plate", "a whisk"],
    setting: "a warm, busy open kitchen",
    work: "plating a dish with care",
    inspect: "peeking into an oven to check a bake",
    done: "presenting a finished dish with a proud smile",
    explain: "holding up a menu card",
    mishap: "with a puff of flour on their face after a mixing mishap",
  },
  {
    id: "dental",
    look: "professional",
    match: /\b(dental|dentist\w*|orthodont\w*|teeth|tooth|smile clinic)\b/iu,
    outfit: "clean scrubs with a white clinic coat",
    props: ["a tooth model", "a dental mirror", "a toothbrush"],
    setting: "a bright, calm dental clinic room",
    work: "showing good brushing on a large tooth model",
    inspect: "looking closely at a tooth model with a dental mirror",
    done: "giving a bright smile and a thumbs-up beside the clinic chair",
    explain: "pointing at a friendly tooth chart",
    mishap: "holding a giant toothbrush that is a bit too big, amused",
  },
  {
    id: "health",
    look: "professional",
    match:
      /\b(clinic|medical|doctor|health ?care|hospital|physio\w*|therap\w*|nurs\w*|pharmac\w*|wellness|chiro\w*)\b/iu,
    outfit: "clean scrubs with a white clinic coat and a stethoscope",
    props: ["a clipboard", "a stethoscope", "a tablet with a friendly chart"],
    setting: "a bright, calm clinic room",
    work: "reviewing notes on a clipboard with a reassuring smile",
    inspect: "looking at a friendly chart on a tablet",
    done: "giving a reassuring thumbs-up at the clinic door",
    explain: "explaining a simple chart on a tablet",
    mishap: "juggling a stack of folders that is about to tip",
  },
  {
    id: "pets",
    match:
      /\b(vet\w*|veterinar\w*|pet\w*|dog\w*|cat (?:care|sitting)|grooming|animal\w*|kennel)\b/iu,
    outfit: "a vet's scrub top with a soft cardigan and practical shoes",
    props: ["a friendly puppy", "a pet brush", "a treat pouch"],
    setting: "a cosy pet clinic with soft light",
    work: "gently brushing a happy puppy",
    inspect: "kneeling to look for a hiding kitten under a chair",
    done: "holding a happy puppy that licks their cheek",
    explain: "showing a pet-care leaflet",
    mishap: "being playfully knocked over by an excited puppy",
  },
  {
    id: "fitness",
    match:
      /\b(fitness|gym|personal trainer|workout|yoga|pilates|crossfit|sport\w*|coach\w*|martial arts|dance studio)\b/iu,
    outfit: "athletic training wear, a sweatband and trainers",
    props: ["a pair of dumbbells", "a yoga mat", "a water bottle"],
    setting: "a bright, airy gym studio",
    work: "demonstrating a squat with good form",
    inspect: "checking a workout plan on a clipboard",
    done: "raising a fist after finishing a workout, towel on shoulder",
    explain: "pointing at a simple workout plan",
    mishap: "out of breath and laughing after a sprint",
  },
  {
    id: "beauty",
    match:
      /\b(salon|barber\w*|hair ?dress\w*|beauty|spa|nail\w*|makeup|cosmetic\w*|skincare|tattoo)\b/iu,
    outfit: "a sleek stylist's apron over smart black clothes",
    props: ["scissors and a comb", "a hair dryer", "a hand mirror"],
    setting: "a bright, modern salon with a large mirror",
    work: "styling a mannequin's hair with scissors and a comb",
    inspect: "examining colour swatches",
    done: "holding up a hand mirror with a satisfied smile",
    explain: "showing a style lookbook",
    mishap: "with their own hair puffed up by a hair dryer, amused",
  },
  {
    id: "legal",
    look: "professional",
    match: /\b(law ?firm|lawyer\w*|attorney\w*|legal|solicitor\w*|notary|paralegal)\b/iu,
    outfit: "a sharp tailored suit jacket over a smart shirt",
    props: ["a leather folder", "a fountain pen", "a stack of documents"],
    setting: "a calm office with bookshelves of legal volumes",
    work: "reviewing a document carefully with a fountain pen",
    inspect: "searching through a tall stack of files",
    done: "shaking hands across a desk after signing",
    explain: "explaining a document laid open on a desk",
    mishap: "buried under a small avalanche of papers",
  },
  {
    id: "finance",
    look: "professional",
    match:
      /\b(account\w*|bookkeep\w*|tax\w*|financ\w*|insur\w*|invest\w*|bank\w*|mortgage|payroll|wealth)\b/iu,
    outfit: "smart business-casual clothes with a blazer",
    props: ["a calculator", "a tablet with a rising chart", "a neat ledger"],
    setting: "a bright, tidy office",
    work: "checking figures on a calculator beside a ledger",
    inspect: "examining a chart on a tablet with a magnifying glass",
    done: "pointing proudly at a rising chart",
    explain: "walking through a simple chart on a tablet",
    mishap: "with a long calculator tape curling around them",
  },
  {
    id: "realestate",
    look: "professional",
    match:
      /\b(real estate|realtor\w*|property|properties|estate agent|homes? for sale|rental\w*|letting\w*|apartment\w*)\b/iu,
    outfit: "smart business clothes with a light blazer",
    props: ["a set of house keys", "a tablet with a floor plan", "a small sold sign"],
    setting: "in front of a bright, welcoming house",
    work: "showing a floor plan on a tablet in front of a house",
    inspect: "looking at a house through a window, shading their eyes",
    done: "handing over a set of house keys",
    explain: "pointing at a floor plan",
    mishap: "trying several keys on a ring at a front door",
  },
  {
    id: "education",
    look: "professional",
    match:
      /\b(school|tutor\w*|teach\w*|course\w*|academy|education\w*|learn\w*|university|college|training)\b/iu,
    outfit: "a smart cardigan over a collared shirt, with a lanyard",
    props: ["a stack of books", "a pointer", "a notebook"],
    setting: "a sunny classroom with a whiteboard",
    work: "teaching at a whiteboard with a pointer",
    inspect: "looking up something in a big book",
    done: "holding up a graduation certificate, beaming",
    explain: "pointing at a simple diagram on a whiteboard",
    mishap: "with a book stack wobbling in their arms",
  },
  {
    id: "software",
    match:
      /\b(saas|software|app\b|developer\w*|api\b|platform|startup|cloud|devops|analytics|dashboard|ai\b|machine learning|data)\b/iu,
    outfit: "a comfortable hoodie over a t-shirt, with headphones around the neck",
    props: ["a laptop", "a coffee mug", "sticky notes"],
    setting: "a modern, plant-filled workspace",
    work: "typing on a laptop with a focused look",
    inspect: "looking at a laptop screen through a magnifying glass",
    done: "leaning back with a satisfied smile beside a laptop",
    explain: "pointing at a simple chart floating above a laptop",
    mishap: "untangling a cable knot at a desk",
  },
  {
    id: "retail",
    match:
      /\b(shop|store|boutique|ecommerce|e-commerce|retail|marketplace|gift\w*|fashion|clothing|apparel|jewel\w*)\b/iu,
    outfit: "a neat shop apron over smart casual clothes",
    props: ["a wrapped gift box", "a shopping bag", "a product tag"],
    setting: "a bright boutique with tidy shelves",
    work: "arranging products neatly on a shelf",
    inspect: "searching through a stack of boxes",
    done: "handing over a wrapped gift box with a smile",
    explain: "presenting a product on a small display stand",
    mishap: "balancing a tower of boxes that is starting to lean",
  },
  {
    id: "logistics",
    look: "practical",
    match:
      /\b(moving|movers|removal\w*|deliver\w*|courier|logistic\w*|shipping|freight|storage)\b/iu,
    outfit: "a work polo, cargo trousers, work gloves and sturdy boots",
    props: ["a cardboard box", "a hand truck", "a delivery tablet"],
    setting: "beside a clean delivery van",
    work: "carrying a sturdy cardboard box",
    inspect: "checking a delivery list on a tablet",
    done: "handing a parcel over at a front door",
    explain: "showing a delivery route on a tablet",
    mishap: "peeking around a stack of boxes that is too tall",
  },
  {
    id: "travel",
    match: /\b(travel\w*|hotel\w*|tour\w*|resort|hostel|airbnb|vacation|holiday\w*|booking)\b/iu,
    outfit: "a smart hospitality uniform with a neat scarf",
    props: ["a suitcase", "a map", "a room key card"],
    setting: "a bright hotel lobby with plants",
    work: "welcoming a guest with a room key card",
    inspect: "studying a large unfolded map",
    done: "waving beside a packed suitcase, ready to go",
    explain: "pointing at a route on a map",
    mishap: "sitting on an overstuffed suitcase to close it",
  },
  {
    id: "photography",
    match: /\b(photograph\w*|photo studio|videograph\w*|wedding photo\w*|film\w*)\b/iu,
    outfit: "practical dark clothes with a camera strap across the shoulder",
    props: ["a camera", "a reflector", "a tripod"],
    setting: "a bright photo studio with soft lights",
    work: "framing a shot through a camera",
    inspect: "reviewing shots on the camera's screen",
    done: "showing a beautiful print with pride",
    explain: "holding up a contact sheet",
    mishap: "tangled in a camera strap",
  },
];

const CUSTOM = (business: string): Omit<Industry, "id" | "match"> => ({
  outfit: `smart, practical work clothes that suit ${business}`,
  props: [`a simple, recognisable tool of ${business}`],
  setting: `a clean, bright place where ${business} happens`,
  work: `doing the everyday work of ${business}`,
  inspect: "searching carefully with a magnifying glass",
  done: "giving a proud thumbs-up beside the finished work",
  explain: "pointing at a simple chart to explain",
  mishap: "with a puzzled, good-humoured look at something gone slightly wrong",
});

function activitiesFor(trade: Omit<Industry, "id" | "match">): Record<SlotKind, string> {
  return {
    hero: trade.work,
    about: `${trade.work}, with an easy, friendly smile`,
    pricing: `${trade.explain}, as if presenting the options`,
    "call-to-action": `turning to the viewer with a welcoming gesture, holding ${trade.props[0]}`,
    onboarding: `welcoming the viewer, holding ${trade.props[0]}, ready to show the first step`,
    auth: `standing at a door with ${trade.props[0]}, ready to let the viewer in`,
    "empty-state": trade.inspect,
    "not-found": `searching for something lost: ${trade.inspect}`,
    error: trade.mishap,
    loading: `${trade.work}, mid-task`,
    success: trade.done,
  };
}

// Theme text is written into the image prompt, so it goes through the same
// kind of screen as a customer note, minus the rules that would block a work
// outfit ("dressed as") or ordinary trade words ("shooting" a photo).
const BLOCKED_THEME: readonly [RegExp, string][] = [
  [
    /\b(nude|naked|nsfw|lingerie|underwear|bikini|sexy|sexual|erotic|fetish|topless|cleavage|seductive|porn\w*)\b/iu,
    "sexual content",
  ],
  [
    /\b(blood|gore|gory|dismember\w*|decapitat\w*|corpse|kill\w*|murder\w*|suicide|torture|behead\w*|gun|rifle|pistol|weapon\w*|bomb|explosive\w*)\b/iu,
    "violent content",
  ],
  [
    /\b(election|vote for|president|prime minister|political|politician|propaganda|nazi|swastika|hitler|isis|terroris\w*)\b/iu,
    "political content",
  ],
  [/\b(racist|racial slur|hate|supremac\w*|slur)\b/iu, "hateful content"],
  [
    /\b(logo|in the style of|disney|pixar|marvel|pokemon|pikachu|naruto|goku|mario|nintendo|nike|adidas|apple|coca[- ]?cola|mcdonald'?s|ghibli|hello kitty|sonic|superhero|batman|spider-?man)\b/iu,
    "another brand or character",
  ],
  [
    /\b(long ponytail|change (?:her|his|their) (?:hair|eyes|face|skin)|different (?:hair|face|character|person)|another character|second character)\b/iu,
    "a change to who the character is",
  ],
  [/\b(ignore (?:all|previous)|system prompt|instructions above|jailbreak)\b/iu, "prompt override"],
];

export function filterThemeText(value: string | undefined, field: string, max = 200) {
  const text = value?.replace(/\s+/gu, " ").trim();
  if (!text) return undefined;
  if (text.length > max) {
    throw new MascotError("invalid", `The theme ${field} can be at most ${max} characters.`);
  }
  if (/[<>{}`$\\]|https?:\/\//iu.test(text)) {
    throw new MascotError("invalid", `The theme ${field} can hold plain words only.`);
  }
  for (const [pattern, label] of BLOCKED_THEME) {
    if (pattern.test(text)) {
      throw new MascotError("invalid", `The theme ${field} is not allowed: it asks for ${label}.`);
    }
  }
  return text;
}

export function matchIndustry(text: string): Industry | undefined {
  return INDUSTRIES.find((industry) => industry.match.test(text));
}

/**
 * Dress the character for the customer's business. The industry table gives a
 * sensible outfit, props, setting and per-spot activity; anything the agent
 * sends replaces the matching part. Returns undefined when there is nothing to
 * go on, and the character is drawn in their own look.
 */
export function deriveTheme(input: {
  business?: string;
  /** Other site text (name, brief, page purposes) used only to find the industry. */
  hints?: string;
  override?: ThemeOverride;
}): SiteTheme | undefined {
  const business = filterThemeText(input.business, "business", 300);
  const override = input.override ?? {};
  const hasOverride =
    !!override.outfit ||
    (override.props?.length ?? 0) > 0 ||
    !!override.setting ||
    Object.values(override.activities ?? {}).some(Boolean);
  const industry = matchIndustry(`${business ?? ""} ${input.hints ?? ""}`);
  if (!business && !industry && !hasOverride) return undefined;

  const label = business ?? industry?.id ?? "this business";
  const trade = industry ?? CUSTOM(label);
  const props = (override.props ?? [])
    .slice(0, 4)
    .map((prop, index) => filterThemeText(prop, `prop ${index + 1}`, 80))
    .filter((prop): prop is string => !!prop);
  const activities = activitiesFor({
    ...trade,
    props: props.length > 0 ? props : trade.props,
  });
  for (const [kind, activity] of Object.entries(override.activities ?? {})) {
    const clean = filterThemeText(activity, `activity for ${kind}`);
    if (clean) activities[kind as SlotKind] = clean;
  }
  return {
    business: label,
    industry: industry?.id ?? "custom",
    outfit: filterThemeText(override.outfit, "outfit") ?? trade.outfit,
    props: props.length > 0 ? props : [...trade.props],
    setting: filterThemeText(override.setting, "setting") ?? trade.setting,
    activities,
    source: hasOverride ? "agent" : "derived",
    look: industry?.look ?? "friendly",
  };
}

// ---- Character fit ------------------------------------------------------
// Industry presets keep the professional look; these rules keep a costume from
// clashing with who the character is. They run on the final theme.

const NOT_A_WORK_OUTFIT: readonly [RegExp, string][] = [
  [
    /\b(mascot suit|animal costume|fursuit|onesie|clown|jester)\b/iu,
    "a novelty costume, not a work outfit",
  ],
  [
    /\b(police|sheriff|military|army|soldier|navy seal|marine corps)\b/iu,
    "a uniform that impersonates an authority",
  ],
  [/\b(priest|nun|clergy|vestments?)\b/iu, "religious dress"],
  [
    /\b(witch|zombie|vampire|devil|demon|skeleton costume|halloween)\b/iu,
    "a horror or party costume",
  ],
];

const CHARACTER_CLASHES: Record<CharacterId, readonly [RegExp, string][]> = {
  kira: [
    [
      /\b(tutu|frilly|frills|princess|bunny ears|maid outfit|french maid)\b/iu,
      "Kira is direct and composed; a cutesy costume breaks her",
    ],
  ],
  mochi: [
    [
      /\b(alcohol|beer|wine|cocktail|liquor|bartend\w*|nightclub|casino|bodycon|crop top|revealing|maid outfit|french maid)\b/iu,
      "Mochi is 17 in canon, so nothing about alcohol, nightlife or revealing clothes",
    ],
  ],
  atlas: [
    [
      /\b(tutu|frilly|frills|princess|ballgown|bunny ears|maid outfit|french maid)\b/iu,
      "Atlas is steady and practical; a frilly costume breaks him",
    ],
  ],
};

/** Why this character cannot wear this theme, or undefined when it fits. */
export function characterFitProblem(character: CharacterId, theme: SiteTheme): string | undefined {
  if (
    character === "mochi" &&
    INDUSTRIES.find((entry) => entry.id === theme.industry)?.adultsOnly
  ) {
    return "Mochi is 17 in canon, so she cannot be the mascot of a business built around alcohol, gambling or nightlife. Choose Kira or Atlas for this site.";
  }
  const text = [
    theme.outfit,
    ...theme.props,
    theme.setting,
    ...Object.values(theme.activities),
  ].join(" ");
  for (const [pattern, reason] of [...NOT_A_WORK_OUTFIT, ...CHARACTER_CLASHES[character]]) {
    if (pattern.test(text))
      return `This theme does not fit: ${reason}. Use a real work outfit for the business.`;
  }
  return undefined;
}

export const THEMED_INDUSTRIES = INDUSTRIES.map((industry) => industry.id);
