import type { CharacterId } from "./types";

/**
 * Character bibles (AnUIme 2.5, story pass, 2026-12-18).
 *
 * The full written source lives in the three Character bible documents. This file is the version
 * the site renders, so character pages, voice lines and the story page stay in step with it.
 */

export interface SharedStory {
  summary: string;
  tone: string;
  worlds: readonly { name: string; character: CharacterId; summary: string }[];
  lattice: string;
  fracture: string;
  villain: {
    name: string;
    title: string;
    summary: string;
    creed: string;
    power: string;
    motive: string;
  };
  hook: string;
  teamLoop: readonly { character: CharacterId; verb: string; summary: string }[];
}

export interface CharacterMove {
  name: string;
  effect: string;
  cost: string;
  signature?: boolean;
  ultimate?: boolean;
}

export interface CharacterRelationship {
  name: string;
  role: string;
  dynamic: string;
  /** Set when the other person is one of the three playable characters. */
  character?: CharacterId;
}

export interface CharacterBible {
  version: 1;
  id: CharacterId;
  fullName: string;
  age: number;
  ageAtFracture: number;
  heightCm: number;
  home: string;
  companion?: string;
  /** One sentence that captures the character. */
  logline: string;
  secret: string;
  origin: {
    wound: string;
    chapters: readonly { title: string; text: string }[];
    want: string;
    need: string;
    fear: string;
  };
  personality: {
    traits: readonly { situation: string; behaviour: string }[];
    contradiction: string;
  };
  speech: {
    summary: string;
    rules: readonly string[];
    catchphrases: readonly string[];
    sampleLines: readonly { moment: string; line: string }[];
    casting: { en: string; ja: string };
  };
  mannerisms: {
    everyday: readonly string[];
    tells: readonly string[];
    beforeFight: string;
    after: string;
    signaturePose: string;
  };
  weapon: {
    summary: string;
    history: string;
    rules: readonly string[];
    cost: string;
    sound: string;
  };
  combat: {
    style: string;
    moves: readonly CharacterMove[];
    weaknesses: readonly string[];
  };
  relationships: readonly CharacterRelationship[];
  arc: {
    summary: string;
    beats: readonly { title: string; text: string }[];
    ending: string;
  };
  look: {
    summary: string;
    outfits: readonly { name: string; when: string; details: string }[];
    fixedDetails: string;
  };
}

export const sharedStory: SharedStory = {
  summary:
    "Kira, Mochi and Atlas are three survivors of the same disaster, the Fracture, fighting the same man: the Redactor, who was once Kira's teacher.",
  tone: "A shōnen action spine with slice-of-life warmth between fights. Kira's thread runs the darkest.",
  worlds: [
    {
      name: "Signal District",
      character: "kira",
      summary: "A rain-lit city powered by interconnected streams of information.",
    },
    {
      name: "Dream Atelier",
      character: "mochi",
      summary: "A floating garden where forgotten dreams drift in as glowing pearls.",
    },
    {
      name: "Architect Hangar",
      character: "atlas",
      summary: "A vast workshop built into a dry dock, where the worlds' structures are made.",
    },
  ],
  lattice:
    "The three worlds were joined by the Lattice, a network Atlas designed to carry information, dreams and structure between them.",
  fracture:
    "Nine years ago, a single cut through the Lattice's master signal split the worlds apart. Whole districts were erased into grey static.",
  villain: {
    name: "Oboro Sei",
    title: "The Redactor",
    summary:
      "The first Blade of Silence and master of the order Kira trained in, and Atlas's closest friend on the Lattice project.",
    creed: "Every unnecessary element creates weakness.",
    power:
      "He does not destroy things; he redacts them. People and places become static, removed from the world but not gone.",
    motive:
      "He took his order's creed to its end and decided the world itself was the unnecessary element. He trusted Atlas's design more than he trusted people, and wanted to prove even it could be cut.",
  },
  hook: "Redacted things can be restored, so every character has something to win back, not just something to avenge.",
  teamLoop: [
    {
      character: "kira",
      verb: "Cut",
      summary: "Kira cuts through corruption, but cannot rebuild what she frees.",
    },
    {
      character: "mochi",
      verb: "Remember",
      summary: "Mochi remembers what was lost, because forgotten things drift into her atelier.",
    },
    {
      character: "atlas",
      verb: "Rebuild",
      summary: "Atlas rebuilds structure, but cannot see what is missing.",
    },
  ],
};

const kira: CharacterBible = {
  version: 1,
  id: "kira",
  fullName: "Kira Tsukishiro",
  age: 19,
  ageAtFracture: 10,
  heightCm: 168,
  home: "Relay Ward, Signal District",
  logline:
    "A cybernetic swordswoman who believes hesitation cost her everything, and is learning that it may have been her best quality.",
  secret: "Has kept every voice message her parents ever sent her.",
  origin: {
    wound:
      "One breath of hesitation: on the night of the Fracture she could not strike her own teacher, and her home went dark.",
    chapters: [
      {
        title: "Childhood",
        text: "Kira grew up in the Relay Ward, under the signal towers her parents kept running as line-keepers. She was a quiet, stubborn child who took radios apart to see where the voices came from. At seven she joined the Order of Silence and trained under its master, Oboro Sei, the only adult who never told her to talk more.",
      },
      {
        title: "The night of the Fracture",
        text: "Aged ten, Kira followed Sei to the master relay and found him with his blade drawn over the Lattice's core. She had a clear line to his back. She did not cut. In that one breath he made his cut, and the Relay Ward, with her parents in it, was redacted into static. The backlash took her right forearm.",
      },
      {
        title: "After",
        text: "Atlas's emergency crews rebuilt her arm. She finished her training alone, from the order's manuals, and took the title Blade of Silence at sixteen, because no one else was left to give it to her.",
      },
    ],
    want: "To find Sei and finish the cut she could not make.",
    need: "To understand that her hesitation was not weakness. It was the part of her that refused to treat a person as an unnecessary element, the exact thing Sei lost.",
    fear: "Hesitating again, when it matters.",
  },
  personality: {
    traits: [
      {
        situation: "With strangers",
        behaviour:
          "Watches before speaking, answers in a few words, stands where she can see the door",
      },
      {
        situation: "With friends",
        behaviour: "Still brief, but teases with deadpan one-liners and keeps score of everything",
      },
      {
        situation: "Makes her laugh",
        behaviour: "Things going wrong in a perfectly symmetrical way; Atlas losing a bet",
      },
      {
        situation: "Makes her angry",
        behaviour: "Waste, sloppy work, and anyone calling a person “collateral”",
      },
      {
        situation: "Small joys",
        behaviour: "Rooftops in the rain; ranking vending-machine canned coffee (41 and counting)",
      },
      {
        situation: "Bad habits",
        behaviour: "Skips meals, overtrains, and refuses help until it is too late",
      },
      {
        situation: "Under pressure",
        behaviour: "Gets calmer and slower; the danger sign is when she stops talking entirely",
      },
    ],
    contradiction:
      "She preaches that every unnecessary element is a weakness, yet keeps a cracked comm unit holding 312 voice messages from her parents. She has never deleted one, and has not listened to one since she was ten.",
  },
  speech: {
    summary: "Short, finished sentences, usually under eight words. She never fills a silence.",
    rules: [
      "No filler words: never “um”, “like”, “kind of” or “maybe”.",
      "Rarely asks questions; states what she sees and waits.",
      "“Clean” is her highest praise. “Noted” means she was hurt but will not say so.",
      "Never says “sorry” casually. When she means it: “That was my mistake.”",
      "Sword vocabulary for everything: a good idea has “a clean edge”, a bad plan is “all wind-up”.",
      "Excited, she talks faster and more technically. Hurt, she gets quieter, never louder.",
    ],
    catchphrases: ["One clean cut.", "Again.", "Clean."],
    sampleLines: [
      { moment: "First meeting", line: "You came here for a reason. Show me." },
      { moment: "Something works perfectly", line: "…Clean." },
      { moment: "An error", line: "Interrupted. Trace it back. Cut once." },
      { moment: "Teased by Mochi", line: "I am not smiling. My face is resting." },
      { moment: "Losing to Atlas", line: "Best of seven." },
      { moment: "Facing Sei", line: "You taught me to finish what I start." },
      { moment: "Hurt", line: "Noted." },
    ],
    casting: {
      en: "A low-to-mid alto who sounds early twenties, with restraint as the main skill; warmth audible only when she slips.",
      ja: "A cool kuudere register with crisp consonants and no breathiness, a sharper edge in combat lines.",
    },
  },
  mannerisms: {
    everyday: [
      "Rests her thumb against Hikari's guard when listening.",
      "Studies a person head to feet before speaking.",
      "Turns toward unexpected movement before she decides to.",
      "Bows exactly fifteen degrees, every time.",
      "Eats standing up and never sits with her back to a door.",
    ],
    tells: [
      "Taps the guard in threes.",
      "Flexes the fingers of her cybernetic hand, checking they still answer.",
      "Goes completely still; the stiller she is, the worse it is.",
    ],
    beforeFight: "Ties her hair back with a violet cord that was her mother's.",
    after: "Brushes her hair aside and checks Hikari's edge, then her hand, in that order.",
    signaturePose:
      "Side-on, weight low on the back foot, left hand on the scabbard, right hand open beside the hilt: the instant before the draw.",
  },
  weapon: {
    summary:
      "Hikari, a photon katana and twin of Sei's own blade. Every ignition costs power from her arm.",
    history:
      "Both blades were forged from the light core of Signal District's first relay tower. Hikari (light) went to the order's best student; Kurayami (darkness) stayed with the master. Sei gave Hikari to Kira on her ninth birthday, a year before the Fracture.",
    rules: [
      "The edge ignites only at the moment of the cut.",
      "It cuts signals and corruption as well as matter.",
      "It cannot cut what Kira does not understand.",
      "It can never cut through Kurayami; the twin blades only meet and stop.",
    ],
    cost: "Each ignition draws power from her cybernetic arm and dims the violet node. Past about twelve cuts her hand trembles; past twenty it locks.",
    sound: "Silence, then a single high, clean tone on the cut, then silence again. No hum.",
  },
  combat: {
    style:
      "A counter-fighter built on the draw-cut. She waits, reads, and ends a fight in one motion; a long fight is one she is losing.",
    moves: [
      {
        name: "Signal Cut",
        effect:
          "Lower stance, draw, one luminous cut, sheathe; corrupted interfaces split into working components along the line.",
        cost: "1 ignition",
        signature: true,
      },
      {
        name: "Still Water",
        effect: "A motionless guard stance that turns the opponent's momentum into a parry.",
        cost: "None",
      },
      {
        name: "Afterimage Step",
        effect: "A short burst of speed that leaves a violet trace where she stood.",
        cost: "Arm power",
      },
      {
        name: "Static Severance",
        effect: "Cuts the link between a redacted thing and the static holding it.",
        cost: "3 ignitions",
      },
      {
        name: "Thousand Silences",
        effect: "A rapid flurry of a dozen cuts, used only when cornered.",
        cost: "Up to 12 ignitions",
      },
      {
        name: "Zero Frame",
        effect: "A single cut between two moments; the world sees only the before and the after.",
        cost: "Drains the arm completely for the day",
        ultimate: true,
      },
    ],
    weaknesses: [
      "Needs time to read an opponent; chaotic fighters beat her, which is why Mochi wins one spar in three.",
      "Her arm's power runs dry in a drawn-out fight.",
      "Sei taught her every move, and her guard drops when he speaks to her.",
    ],
  },
  relationships: [
    {
      name: "Mochi",
      character: "mochi",
      role: "The friend she did not ask for",
      dynamic:
        "Finds her exhausting and is fiercely protective of her. Mochi calls her “Kiki”; Kira pretends to hate it.",
    },
    {
      name: "Atlas",
      character: "atlas",
      role: "Rival and equal",
      dynamic:
        "They compete over everything, from speed to coffee rankings, and trust each other completely in a fight.",
    },
    {
      name: "Oboro Sei, the Redactor",
      role: "Teacher, villain, the closest thing to a father she had left",
      dynamic: "He still speaks to her gently and believes she will eventually agree with him.",
    },
    {
      name: "Null-9",
      role: "Rival",
      dynamic:
        "A Redactor blade construct built from her own combat data: everything she thinks she wants to be, with no hesitation.",
    },
    {
      name: "Haru and Emi Tsukishiro",
      role: "Her parents, redacted in the Fracture",
      dynamic: "The reason she fights, and the 312 voice messages she cannot listen to.",
    },
  ],
  arc: {
    summary:
      "From “cut away everything unnecessary” to “cut only what hurts, and protect what is left”.",
    beats: [
      {
        title: "The lone blade",
        text: "She works alone, cutting corruption across Signal District, and turns down every offer of help.",
      },
      {
        title: "Forced together",
        text: "A redacted district needs all three. Kira frees it; Atlas rebuilds it; Mochi finds what was in it. Kira hates how well it works.",
      },
      {
        title: "The mirror",
        text: "She fights Null-9 and loses, because it has no hesitation to exploit, and trains to become more like it.",
      },
      {
        title: "The messages",
        text: "At her lowest, Mochi sits with her while she listens to her parents' voice messages for the first time in nine years.",
      },
      {
        title: "The rematch",
        text: "She beats Null-9 by hesitating on purpose; the pause breaks its prediction of her.",
      },
      {
        title: "The master",
        text: "At the rebuilt master relay, with the same clear line to Sei's back, she chooses not to strike him and severs his blade's link to the static instead.",
      },
      {
        title: "Signal Stitch",
        text: "Her new technique cuts the static away and sews the signal shut behind it. Her parents' ward begins to come back.",
      },
    ],
    ending: "Still short sentences, still keeping score. Now she lets people stand behind her.",
  },
  look: {
    summary: "Clean lines and one colour accent. Outfits change the silhouette, never the palette.",
    outfits: [
      {
        name: "Signal guard",
        when: "Default and in combat",
        details:
          "Midnight-black high-collar coat cut short at the back for the draw, silver piping, violet light seams that brighten when Hikari ignites.",
      },
      {
        name: "Off duty",
        when: "Slice-of-life scenes",
        details:
          "Oversized charcoal hoodie, sleeves pushed past the cybernetic forearm, the violet cord on her wrist.",
      },
      {
        name: "Order of Silence formal",
        when: "Flashbacks and scenes with Sei",
        details: "Black hakama and a white haori with the order's crest, a single closed eye.",
      },
      {
        name: "After Signal Stitch",
        when: "End of the arc",
        details: "The same coat with its seams turned white-gold, hair worn loose.",
      },
    ],
    fixedDetails:
      "Black hair, chin-length in front and longer at the back. Violet-grey eyes. A thin silver seam where her cybernetic forearm meets her elbow.",
  },
};

const mochi: CharacterBible = {
  version: 1,
  id: "mochi",
  fullName: "Yume Mochizuki",
  age: 17,
  ageAtFracture: 8,
  heightCm: 152,
  home: "The Dream Atelier",
  logline:
    "A dream mage who was half-erased in the Fracture; people forget her unless she makes herself unforgettable.",
  secret:
    "Writes down the name of everyone she knows every night, in case she is the one who forgets.",
  origin: {
    wound:
      "Being forgettable. The Fracture redacted half of her, and memory of her fades unless she keeps reminding people.",
    chapters: [
      {
        title: "Childhood",
        text: "Yume grew up in the Dream Atelier with her grandmother Tsumugi, the old Weaver, who kept forgotten dreams as pearls. Yume was the loudest child in a very quiet place, named every pearl, and was nicknamed Mochi: soft, sweet and impossible to put down.",
      },
      {
        title: "The night of the Fracture",
        text: "At eight, Mochi was sleepwalking through a doorway into Signal District when the cut came. The static caught her halfway through. Tsumugi pulled her back, but could not pull all of her back.",
      },
      {
        title: "After",
        text: "She is real and solid, but memory of her does not stick. Friends forgot her name within a week. So she became bright, loud and impossible to ignore: if she is unforgettable, she cannot be forgotten.",
      },
    ],
    want: "To make sure no one and nothing is ever forgotten again.",
    need: "To believe she is worth remembering when she is quiet, and that love does not need a performance.",
    fear: "Going quiet, and finding that no one notices.",
  },
  personality: {
    traits: [
      {
        situation: "With strangers",
        behaviour:
          "Introduces herself twice, gives them a nickname within a minute, asks one question too personal",
      },
      {
        situation: "With friends",
        behaviour: "Pranks, hugs, steals snacks, and remembers every small thing they ever said",
      },
      {
        situation: "Makes her laugh",
        behaviour: "Her own magic going wrong; Kira trying not to smile",
      },
      {
        situation: "Makes her angry",
        behaviour: "Anyone saying something “doesn't matter” or “won't be missed”",
      },
      {
        situation: "Small joys",
        behaviour: "Naming things; rainbow mochi from the night market; music boxes",
      },
      {
        situation: "Bad habits",
        behaviour: "Over-promises, starts five projects at once, hides sadness behind a joke",
      },
      {
        situation: "Under pressure",
        behaviour: "Louder and faster at first; the real danger sign is when she goes silent",
      },
    ],
    contradiction:
      "She is the most cheerful person in any room, yet every night she writes everyone's names in the Remembering Book, afraid she will be the one who forgets.",
  },
  speech: {
    summary:
      "Bright, tumbling sentences that change direction halfway, full of names and nicknames.",
    rules: [
      "Long, run-on sentences; “and” and “oh!” do a lot of work.",
      "Nicknames for everyone: “Kiki”, “Big Gear”, and “New Friend” for the visitor.",
      "Sound words: “poof”, “boing”, “shimmer”.",
      "Asks lots of questions and often answers them herself.",
      "Never says “never mind” or “it doesn't matter”. “It's fine” means it is not.",
      "Hurt, she drops to one or two plain words, with no nicknames and no sparkle.",
    ],
    catchphrases: ["Make a wish!", "Oops, that was a practice dream.", "I'll remember for you."],
    sampleLines: [
      {
        moment: "First meeting",
        line: "Hi, hello, I'm Mochi, and you're new, so I'm calling you New Friend until you tell me otherwise!",
      },
      { moment: "Something works", line: "It bloomed! Did you see? Tell me you saw!" },
      { moment: "An error", line: "Oops, the magic got ahead of me. Let's try that dream again." },
      { moment: "Teasing Kira", line: "Kiki, your face is doing the smile thing." },
      { moment: "With Atlas", line: "Big Gear, my staff is making the noise again." },
      { moment: "Facing Sei", line: "You can erase them. I'll still remember." },
      { moment: "Hurt", line: "…Okay." },
    ],
    casting: {
      en: "A bright soprano who sounds mid-to-late teens, quick comic timing, and a quiet plain register that makes the drop land.",
      ja: "An energetic genki register with natural giggles, no baby voice, and a clear flat voice for her silent moments.",
    },
  },
  mannerisms: {
    everyday: [
      "Tilts her head when curious.",
      "Plays with the pearls orbiting her, and names each new one.",
      "Claps when excited, sometimes before anything has happened.",
      "Leans in close to inspect new creations, closer than is polite.",
      "Hums the same four-note music-box tune while she works.",
    ],
    tells: [
      "Her pearls speed up when happy, drift apart when nervous, and fall when she is sad.",
      "Pouts after mistakes, then laughs at herself.",
      "Says the other person's name more often when she is afraid of being forgotten.",
    ],
    beforeFight:
      "Taps Luminelle on the ground twice and whispers the names of the people she is protecting.",
    after: "Briefly loses control of her floating ribbons, pins and pearls, and gathers them back.",
    signaturePose:
      "Up on her toes, staff behind her shoulders, head tilted, pearls in a halo, one eye winking.",
  },
  weapon: {
    summary:
      "Luminelle, a celestial staff that turns remembered dreams into real things. Every large spell costs a small memory of her own.",
    history:
      "Tsumugi caught a moonbeam on the night Mochi was born and wound it around a branch of the Atelier's oldest tree. She gave it to Mochi the day she was half-erased: “Now you'll always have something to hold on to.”",
    rules: [
      "It can only shape a dream someone actually had.",
      "What it makes lasts as long as someone believes in it.",
      "It can draw memories back out of static, the only magic the Redactor fears.",
      "It does not obey anger; angry spells bloom in the wrong place.",
    ],
    cost: "Each large spell uses up one small memory of her own: a taste, a song, a face. She writes it in the Remembering Book first so she can relearn it.",
    sound:
      "Soft music-box chimes as the pearls orbit, and a rising glass-bell shimmer when one blooms.",
  },
  combat: {
    style: "Improvised and unpredictable: she rarely plans, so her opponents cannot either.",
    moves: [
      {
        name: "Dream Cache",
        effect:
          "Releases a constellation of pearls; each blossoms into an interface element and they assemble into a whole app.",
        cost: "1 small memory",
        signature: true,
      },
      {
        name: "Pearl Orbit",
        effect: "Pearls circle her and her friends as a soft, bouncing shield.",
        cost: "None",
      },
      {
        name: "Lullaby",
        effect: "A music-box tune that calms panic or puts a construct to sleep for a few seconds.",
        cost: "None",
      },
      {
        name: "Mischief Mirror",
        effect: "Fills the area with giggling copies of her made of light.",
        cost: "None",
      },
      {
        name: "Wishbloom",
        effect: "Heals a wound or a broken thing by blooming the dream of it being whole.",
        cost: "1 memory per wound",
      },
      {
        name: "Everyone's Dream",
        effect:
          "Gathers every living memory of something redacted and pulls it back out of the static.",
        cost: "Many memories; she sleeps for a day",
        ultimate: true,
      },
    ],
    weaknesses: [
      "Almost no physical strength or stamina.",
      "Her magic overshoots, especially when she is excited.",
      "Her magic falls apart when she is sad or angry, and the Redactor's forces know it.",
    ],
  },
  relationships: [
    {
      name: "Kira",
      character: "kira",
      role: "Her favourite project",
      dynamic:
        "Decided to be Kira's friend before Kira agreed. The only one who knows about the voice messages.",
    },
    {
      name: "Atlas",
      character: "atlas",
      role: "The big brother she chose",
      dynamic:
        "He fixes her staff and has never once forgotten her name. She has never told him how much that means.",
    },
    {
      name: "Tsumugi",
      role: "Grandmother and the old Weaver",
      dynamic:
        "Raised her and gave her the staff; now fading, she sometimes reads Mochi's name off a pearl.",
    },
    {
      name: "Oboro Sei, the Redactor",
      role: "The man who half-erased her",
      dynamic:
        "Considers her the most dangerous of the three, because memory undoes redaction, and is unfailingly polite to her.",
    },
    {
      name: "Hush",
      role: "Rival",
      dynamic:
        "A girl made of forgotten dreams who believes forgetting is a mercy: everything Mochi would be if she gave up.",
    },
  ],
  arc: {
    summary: "From “I have to be unforgettable” to “I am remembered because I am loved”.",
    beats: [
      {
        title: "The performer",
        text: "She helps everyone, all the time, loudly, and spends her own memories to do it.",
      },
      {
        title: "The team",
        text: "A redacted district needs someone who can remember what was in it. She is secretly thrilled to be needed.",
      },
      {
        title: "The cost shows",
        text: "After a huge Dream Cache she cannot remember Atlas's name for a whole day.",
      },
      {
        title: "Hush",
        text: "Her rival offers to take the pain of remembering away. For one night, Mochi nearly says yes.",
      },
      {
        title: "Going quiet",
        text: "Exhausted, she stops performing. Kira and Atlas notice at once and come to find her.",
      },
      {
        title: "The book",
        text: "She discovers Kira and Atlas have been keeping their own Remembering Book, about her.",
      },
      {
        title: "Everyone's Dream",
        text: "At the master relay she gathers every memory of the Relay Ward while Kira cuts the static away.",
      },
    ],
    ending:
      "Still loud, still naming everything. Now she can sit in silence with the people she loves without being afraid.",
  },
  look: {
    summary: "Soft layers, round shapes and things floating around her.",
    outfits: [
      {
        name: "Weaver's robe",
        when: "Default and in magic scenes",
        details:
          "Layered cream and sakura robe with oversized sleeves, a lavender bow, crescent hairpins and a halo of pearls.",
      },
      {
        name: "Atelier pyjamas",
        when: "Slice-of-life scenes",
        details:
          "Moon-print pyjamas, cardigan and fluffy slippers, the Remembering Book under one arm.",
      },
      {
        name: "Night market",
        when: "Scenes in Signal District",
        details:
          "A short lavender jacket, a mochi-shaped bag, ribbons tied tight so they stay put.",
      },
      {
        name: "After Everyone's Dream",
        when: "End of the arc",
        details:
          "The hem embroidered in moonlight thread, one stitch per saved name; fewer, calmer pearls.",
      },
    ],
    fixedDetails:
      "Pink-to-lavender gradient hair in two loose buns with ribbon tails. Large amber eyes. A faint static shimmer along her left side that grows when people forget her.",
  },
};

const atlas: CharacterBible = {
  version: 1,
  id: "atlas",
  fullName: "Atlas Rennick",
  age: 28,
  ageAtFracture: 19,
  heightCm: 191,
  home: "The Architect Hangar",
  companion: "Rivet, a palm-sized repair drone",
  logline:
    "An engineer who designed the network that held three worlds together, and handed its only key to the man who broke it.",
  secret:
    "Builds a backup for everything except himself, and has not slept a full night since the Fracture.",
  origin: {
    wound:
      "Trust. He built a perfect system with a single key, gave that key to a friend, and the friend used it to break the world.",
    chapters: [
      {
        title: "Childhood",
        text: "Atlas grew up in the dock yards that became the Hangar, raised by his mother Mara, a crane operator who fixed everything twice. He built his first working bridge, between two rooftops, at eleven.",
      },
      {
        title: "The Lattice",
        text: "At seventeen he was the youngest engineer on the project to join the three worlds; by nineteen, its lead architect. The design had one flaw he was proud of: a single master key.",
      },
      {
        title: "The night of the Fracture",
        text: "Oboro Sei was his closest friend on the project, and Atlas gave him access to the master relay without a second thought. Sei used it to make the cut. Atlas watched his network come apart, line by line, on his own screens.",
      },
      {
        title: "After",
        text: "He led the rebuild crews, including the one that rebuilt a ten-year-old girl's arm in Signal District. He never told Kira whose access opened the relay.",
      },
    ],
    want: "To build systems that cannot fail, and to rebuild the Lattice.",
    need: "To accept that people, not systems, hold the world together, and that he is allowed to need them too.",
    fear: "Being the single point of failure again.",
  },
  personality: {
    traits: [
      {
        situation: "With strangers",
        behaviour:
          "Polite and patient; explains one step at a time and asks what they actually need",
      },
      {
        situation: "With friends",
        behaviour: "Deadpan jokes, a steady presence, and fixes their things without being asked",
      },
      {
        situation: "Makes him laugh",
        behaviour:
          "Mochi's disasters; Kira's competitive streak; a clever hack he did not think of",
      },
      {
        situation: "Makes him angry",
        behaviour:
          "Shortcuts that put people at risk; treating a system as more important than people",
      },
      {
        situation: "Small joys",
        behaviour:
          "Fixing old radios; cooking enormous meals; the sound of a bolt seating properly",
      },
      {
        situation: "Bad habits",
        behaviour: "Never sleeps, takes on every job himself, blames himself for everything",
      },
      {
        situation: "Under pressure",
        behaviour: "Slower, more precise and more polite; the angrier he is, the softer he speaks",
      },
    ],
    contradiction:
      "He builds three backups for every system he touches. For himself, he has none: no one to call, no days off, no plan for if he breaks.",
  },
  speech: {
    summary:
      "Measured, concrete and patient, like a good engineer explaining something to a friend, with dry jokes where you least expect them.",
    rules: [
      "Medium-length sentences that build step by step.",
      "Engineering words for everything: a good friend is “load-bearing”, a bad idea “won't take the weight”.",
      "Never says “impossible”. The furthest he goes is “not yet”.",
      "“Copy” means he heard and will handle it.",
      "Humour by understatement: during a collapse, “That's not ideal.”",
      "Angry, he gets quieter and more formal, and uses full names.",
    ],
    catchphrases: ["Give me the impossible.", "Let's check the tolerances.", "System locked."],
    sampleLines: [
      {
        moment: "First meeting",
        line: "Welcome to the Hangar. Mind the cables. Tell me what you're building.",
      },
      { moment: "Something works", line: "System locked. Nice work." },
      { moment: "An error", line: "There's a fault in the third joint. Small fix. Hand me that." },
      { moment: "Mochi breaks something", line: "…Again? Okay. Bring it here." },
      { moment: "Kira wins a bet", line: "Best of seven. Again." },
      { moment: "Facing Sei", line: "I gave you the key, Oboro. I'm here to take it back." },
      { moment: "Hurt", line: "I'm fine. Rivet, run diagnostics on… never mind." },
    ],
    casting: {
      en: "A warm baritone who sounds late twenties to early thirties, unhurried, very dry timing; reassuring in a crisis, restrained in the guilt scenes.",
      ja: "A low, calm, dependable older-brother register with a slight rasp when tired.",
    },
  },
  mannerisms: {
    everyday: [
      "Adjusts the plates of his gauntlet while he thinks.",
      "Projects a small holographic blueprint from his knuckles while he talks.",
      "Walks all the way around an object before touching it.",
      "Crosses his arms while thinking and nods once, slowly, when something is right.",
      "Ducks through every doorway, even the tall ones.",
    ],
    tells: [
      "Raises one eyebrow when he spots an error, before he says anything.",
      "Rubs the scar on his left palm when he feels guilty.",
      "Leans on the nearest wall when exhausted and pretends he is inspecting it.",
    ],
    beforeFight:
      "Rolls his shoulders, cracks the gauntlet's plates in sequence and tells Rivet to stay back.",
    after: "Checks every teammate's gear before his own, while Rivet scans him for damage.",
    signaturePose:
      "Planted wide, hammer resting head-down beside him, a blueprint glowing in front of him, Rivet on his shoulder.",
  },
  weapon: {
    summary:
      "Gridforge, a gauntlet that unfolds into a structural hammer, built around the broken master key of the Lattice.",
    history:
      "After the Fracture, Atlas found the master key he had given Sei snapped in half at the relay. He built the gauntlet around both halves so he would never put the key down again.",
    rules: [
      "It can only build what Atlas has fully designed.",
      "Everything it builds needs an anchor point; it cannot build on static.",
      "Structures stay up as long as they are maintained.",
      "It can open any relay the old Lattice touched, including the Redactor's.",
    ],
    cost: "Each build heats the gauntlet. After about five large builds it burns his forearm; past eight it locks shut for about ten minutes.",
    sound:
      "A deep mechanical cascade as the plates unfold, a heavy strike, then a sharp ratchet-click as panels lock.",
  },
  combat: {
    style:
      "A defender and builder who controls the battlefield, protects the team and wins by outlasting rather than overpowering.",
    moves: [
      {
        name: "Gridforge Assembly",
        effect:
          "Projects a blueprint, the gauntlet becomes a hammer, a ground strike, and panels lock into a whole structure.",
        cost: "1 large build",
        signature: true,
      },
      {
        name: "Blueprint Scan",
        effect: "Reads a structure or an opponent and finds the weak joint.",
        cost: "None",
      },
      {
        name: "Bulwark",
        effect: "Raises a wall of interlocking panels in front of his team.",
        cost: "1 large build",
      },
      {
        name: "Load Transfer",
        effect: "Takes a blow on the gauntlet and sends the force into the ground.",
        cost: "Heat",
      },
      {
        name: "Failsafe",
        effect: "Rivet and the gauntlet rapidly repair a structure or a teammate's gear.",
        cost: "Heat",
      },
      {
        name: "Lattice Reforge",
        effect: "Rebuilds a connection between worlds from scratch, using the key in the gauntlet.",
        cost: "Locks the gauntlet for a day; needs Mochi's memory and Kira's cut",
        ultimate: true,
      },
    ],
    weaknesses: [
      "Slow to start: everything needs a blueprint first.",
      "A long fight eventually overheats and locks the gauntlet.",
      "He always shields someone else before himself, and opponents use that.",
      "Sei knows the Lattice, and its weak joints, as well as he does.",
    ],
  },
  relationships: [
    {
      name: "Kira",
      character: "kira",
      role: "Rival, equal, and the person he owes the most",
      dynamic:
        "He rebuilt her arm. She does not know it was his key that opened the relay, and keeping that secret is the heaviest thing he carries.",
    },
    {
      name: "Mochi",
      character: "mochi",
      role: "The little sister he chose",
      dynamic:
        "Fixes her staff, builds her pearl shelves and cooks for her. The day she forgets his name is the worst day of his year.",
    },
    {
      name: "Oboro Sei, the Redactor",
      role: "Former best friend",
      dynamic:
        "They designed the master relay together over late-night noodles. Atlas is afraid to ask whether the betrayal was planned from the start.",
    },
    {
      name: "Ines Calder",
      role: "Rival, former apprentice",
      dynamic:
        "His brightest student, now the Redactor's engineer, building elegant structures designed to fall apart on command.",
    },
    {
      name: "Rivet",
      role: "Companion",
      dynamic:
        "A repair drone he built at fifteen: his only backup, and the only thing that tells him to sleep.",
    },
    {
      name: "Mara Rennick",
      role: "Mother",
      dynamic: "A retired crane operator who calls every Sunday. He answers about half the time.",
    },
  ],
  arc: {
    summary:
      "From “I have to hold everything up alone” to “the strongest structure shares the load”.",
    beats: [
      {
        title: "The lone builder",
        text: "He works through the night rebuilding the Lattice piece by piece and turns down every offer of help.",
      },
      {
        title: "The team",
        text: "A redacted district needs a cut, a memory and a rebuild. He becomes the one who holds the team together.",
      },
      {
        title: "Ines",
        text: "His former apprentice's collapsing structures beat his own, and he realises she learned them from his notes.",
      },
      {
        title: "Burnout",
        text: "He collapses mid-fight with the gauntlet locked, and Kira and Mochi have to protect him.",
      },
      {
        title: "The confession",
        text: "He tells Kira it was his key. She walks away, then comes back two days later with canned coffee: “Best of seven.”",
      },
      {
        title: "The question",
        text: "At the master relay he finally asks Sei why, and hears that Sei trusted his design more than he trusted people.",
      },
      {
        title: "Lattice Reforge",
        text: "Mochi remembers, Kira cuts, Atlas builds. The new Lattice has three keys, one for each of them.",
      },
    ],
    ending:
      "Still dry, still careful, still building at 3 a.m. Now he goes home when Rivet tells him to, and answers his mother's calls.",
  },
  look: {
    summary: "Heavy, modular and practical. Outfits add or remove equipment, never the palette.",
    outfits: [
      {
        name: "Architect's rig",
        when: "Default and in combat",
        details:
          "Graphite work jacket with industrial-blue panels, tool harness, heavy boots, and the Gridforge gauntlet with cyan seams.",
      },
      {
        name: "Hangar shift",
        when: "Slice-of-life scenes",
        details:
          "Coveralls tied at the waist, a sleeveless shirt, welding goggles pushed up, gauntlet on its stand.",
      },
      {
        name: "Lattice-era uniform",
        when: "Flashbacks with Sei",
        details: "A crisp project engineer's uniform and ID badge, younger and clean-shaven.",
      },
      {
        name: "After Lattice Reforge",
        when: "End of the arc",
        details: "The same rig with three key-shaped light marks on the gauntlet.",
      },
    ],
    fixedDetails:
      "Dark brown skin, a short beard and close-cropped hair with a grey streak he got at nineteen. Steel-blue eyes. A burn scar across his left palm.",
  },
};

export const characterBibles: Record<CharacterId, CharacterBible> = { kira, mochi, atlas };
