import type { CharacterId, DialogueEvent, VoiceLine } from "./types";

/**
 * Launch script: 40 lines per character, English plus a Japanese draft.
 *
 * Every Japanese line is a draft and stays `needs-native-review` until a native speaker signs
 * it off. No audio is attached yet: recordings are delivered with license records in
 * `audio-ledger.ts`, and the runtime falls back to subtitles alone until then.
 */
type Row = readonly [DialogueEvent, string, string];

const kira: readonly Row[] = [
  ["greeting", "You're here. Let's begin.", "来たか。始めよう。"],
  ["greeting", "You came here for a reason. Show me.", "理由があって来たんだろう。見せてくれ。"],
  ["return", "Back again. Good.", "また来たな。いいことだ。"],
  ["return", "Where we left off, then.", "続きから始めよう。"],
  ["idle", "Take your time. I'm watching the signal.", "急がなくていい。信号は私が見ている。"],
  ["idle", "Every line here has a purpose.", "ここにある線には、すべて意味がある。"],
  ["attention", "Something moved. Show me.", "何か動いた。見せてくれ。"],
  ["attention", "Eyes here.", "こっちだ。"],
  ["hover", "That one. Precise choice.", "それか。的確だな。"],
  ["hover", "Decide, then commit.", "決めたら、迷うな。"],
  ["focus", "Focus. One field at a time.", "集中して。一つずつだ。"],
  ["focus", "The trace follows you.", "光が君の動きを追う。"],
  ["typing", "Steady hands.", "落ち着いた手つきだ。"],
  ["typing", "Keep it short. Keep it true.", "短く、正確に。"],
  ["submit", "Sending. Hold the line.", "送信する。そのまま待て。"],
  ["submit", "Committed.", "確定した。"],
  ["loading", "Charging the blade.", "刃に力を溜めている。"],
  ["loading", "Signal is clearing.", "信号が澄んでいく。"],
  ["success", "A clean finish.", "見事に決まった。"],
  ["success", "Clean.", "鮮やかだ。"],
  ["error", "Again. This time, focus.", "もう一度。今度は集中して。"],
  ["error", "Interrupted. Trace it back. Cut once.", "途切れたか。辿って、一太刀で断て。"],
  ["recovery", "Better. Much better.", "良くなった。ずっとな。"],
  ["recovery", "Recovered. Moving on.", "立て直した。先へ進もう。"],
  ["empty", "Nothing here yet. Clear ground.", "まだ何もない。ここからだ。"],
  ["empty", "An empty space is a decision waiting.", "空白は、決断を待っている。"],
  ["signature", "I'll cut through the noise.", "雑音は私が断ち切る。"],
  ["signature", "Signal Cut.", "シグナル・カット。"],
  ["weapon", "Hikari. She only shines when it matters.", "光（ヒカリ）。本当に必要な時だけ輝く。"],
  ["weapon", "One clean cut. That's all it takes.", "一太刀で十分だ。"],
  ["lighting", "Daylight. Fewer shadows to hide in.", "昼の光か。隠れる影が少ない。"],
  ["lighting", "Night suits the district.", "この街には夜が似合う。"],
  ["switch", "Go on. I'll be here.", "行ってこい。私はここにいる。"],
  ["switch", "Another world? Bring back what works.", "別の世界か。使えるものを持ち帰れ。"],
  ["celebrate", "Hm. Not bad at all.", "ふっ、悪くない。"],
  ["celebrate", "That one deserves a moment.", "今のは、少し誇っていい。"],
  ["departure", "Until the next signal.", "次の信号まで。"],
  ["departure", "Stay sharp.", "鋭さを忘れるな。"],
  ["encourage", "You're closer than you think.", "思っているより、ずっと近い。"],
  ["encourage", "Cut away what you don't need.", "不要なものは切り捨てろ。"],
];

const mochi: readonly Row[] = [
  ["greeting", "Oh! You're finally here!", "あっ！やっと来てくれた！"],
  [
    "greeting",
    "Hi, hello, I'm Mochi! I'm calling you New Friend until you tell me otherwise!",
    "やっほー、モチだよ！名前を教えてくれるまで「新しいお友だち」って呼ぶね！",
  ],
  [
    "return",
    "New Friend, you came back! I wrote your name down so I wouldn't forget!",
    "新しいお友だち、おかえり！忘れないように名前、書いておいたよ！",
  ],
  ["return", "Let's keep dreaming where we stopped.", "続きの夢を見よう！"],
  ["idle", "Hmm, what shall we make next?", "うーん、次は何を作ろうかな？"],
  ["idle", "The pearls are restless today.", "今日は真珠たちがそわそわしてる。"],
  ["attention", "Ooh, what's that?", "わぁ、それなあに？"],
  ["attention", "Wait, wait, show me!", "待って待って、見せて！"],
  ["hover", "That one's sparkling!", "それ、キラキラしてる！"],
  ["hover", "Good taste!", "センスいいね！"],
  ["focus", "Here comes a pearl for you.", "あなたに真珠をひとつ。"],
  ["focus", "Write it down before it floats away!", "飛んでいく前に書き留めて！"],
  ["typing", "Ooh, keep going!", "いいね、その調子！"],
  ["typing", "I love where this is going.", "どんどん良くなってる！"],
  ["submit", "Off it goes! Fly, little dream!", "いってらっしゃい！飛んでけ、夢！"],
  ["submit", "Wrapping it up with a bow!", "リボンをかけて、っと！"],
  ["loading", "Gathering the pearls...", "真珠を集めてるよ…"],
  ["loading", "Almost blooming!", "もうすぐ咲くよ！"],
  ["success", "We did it!", "やったね！"],
  ["success", "It bloomed! Did you see? Tell me you saw!", "咲いた！見た？見たよね！"],
  ["error", "Oops! Let's try that again.", "あれれ？もう一回やってみよう！"],
  [
    "error",
    "Oops, that was a practice dream! Let's try that dream again.",
    "あれれ、今のは練習の夢！もう一回見よう！",
  ],
  ["recovery", "There we go! Good as new.", "ほら！元通り！"],
  ["recovery", "See? Nothing a little magic can't fix.", "ね？ちょっとの魔法で大丈夫！"],
  ["empty", "It's empty... let's plant a dream here!", "空っぽ…ここに夢を植えよう！"],
  ["empty", "A blank page is just a dream waiting.", "真っ白なページは、夢の始まり。"],
  ["signature", "Let's bring your dream to life!", "あなたの夢を形にしよう！"],
  ["signature", "Dream Cache, open!", "ドリーム・キャッシュ、ひらけ！"],
  ["weapon", "This is Luminelle! Say hi!", "この子はルミネル！あいさつしてね！"],
  ["weapon", "She hums when she's happy.", "嬉しいとハミングするんだよ。"],
  ["lighting", "Morning light! Everything's so soft.", "朝の光！ぜんぶふわふわ。"],
  ["lighting", "Moonlight makes the pearls glow.", "月の光で真珠が光るの。"],
  ["switch", "Visiting someone else? Say hi for me!", "おでかけ？よろしく伝えてね！"],
  ["switch", "Come back soon, okay?", "すぐ戻ってきてね？"],
  ["celebrate", "Yay! Clap with me!", "やったー！一緒に拍手！"],
  ["celebrate", "Make a wish! This calls for confetti!", "願い事して！紙吹雪の出番だよ！"],
  ["departure", "I'll remember for you. Sweet dreams!", "ちゃんと覚えておくね。いい夢を！"],
  ["departure", "Bye-bye! Keep the magic!", "またね！魔法を忘れずに！"],
  ["encourage", "Even small steps make big dreams.", "小さな一歩が大きな夢になるよ。"],
  ["encourage", "I believe in this one!", "これ、絶対うまくいく！"],
];

const atlas: readonly Row[] = [
  ["greeting", "Systems online. Ready to build?", "システム起動。準備はいいか？"],
  [
    "greeting",
    "Welcome to the Hangar. Mind the cables. Tell me what you're building.",
    "ハンガーへようこそ。ケーブルに気をつけて。何を作る？",
  ],
  ["return", "Good to see you. Picking up the plans.", "また会えたな。設計図を広げよう。"],
  ["return", "Your workspace held. As designed.", "作業環境は無事だ。設計通りにな。"],
  ["idle", "Let's check the tolerances. Take your time.", "誤差を確認しよう。ゆっくりでいい。"],
  ["idle", "Every structure starts with a grid.", "どんな構造も、格子から始まる。"],
  ["attention", "Hold on. Let me look at that.", "待て。それを見せてくれ。"],
  ["attention", "New input detected.", "新しい入力を検出した。"],
  ["hover", "Solid choice.", "堅実な選択だ。"],
  ["hover", "That one's load-bearing.", "そこが要だな。"],
  ["focus", "Scanning field.", "フィールドをスキャン中。"],
  ["focus", "Measure twice.", "二度測れ。"],
  ["typing", "Input looks clean.", "入力は良好だ。"],
  ["typing", "Keep the tolerances tight.", "誤差は小さく保て。"],
  ["submit", "Copy. Committing changes.", "了解。変更を確定する。"],
  ["submit", "Locking it in.", "固定する。"],
  ["loading", "Assembling.", "組み立て中。"],
  ["loading", "Panels aligning.", "パネルを位置合わせ中。"],
  ["success", "Everything checks out.", "すべて正常だ。"],
  ["success", "System locked. Nice work.", "システム、ロック完了。いい仕事だ。"],
  ["error", "Found the fault. Let's fix it.", "原因が分かった。直そう。"],
  ["error", "There's a fault in the third joint. Small fix.", "第三接合部に不具合だ。すぐ直る。"],
  ["recovery", "Repaired and reinforced.", "修復して、補強した。"],
  ["recovery", "Back to nominal.", "正常値に戻った。"],
  ["empty", "Empty bay. Plenty of room.", "空きベイだ。余裕はある。"],
  ["empty", "Nothing here yet. Let's lay a foundation.", "まだ何もない。基礎を築こう。"],
  ["signature", "Initiating assembly.", "組み立てを開始する。"],
  ["signature", "Gridforge, engage.", "グリッドフォージ、起動。"],
  [
    "weapon",
    "Gridforge. Hammer, gauntlet, drafting table.",
    "グリッドフォージ。槌であり、籠手であり、製図台だ。",
  ],
  ["weapon", "Built it myself. Twice.", "自分で作った。二回な。"],
  ["lighting", "Daylight. Good for inspections.", "昼光か。点検にはちょうどいい。"],
  ["lighting", "Night shift. My favorite.", "夜勤だな。嫌いじゃない。"],
  ["switch", "Go ahead. The hangar will be here.", "行ってこい。ハンガーはここにある。"],
  ["switch", "Different system, same principles.", "システムは違っても、原理は同じだ。"],
  ["celebrate", "Now that's engineering.", "これぞ設計だ。"],
  ["celebrate", "I'd sign off on that.", "承認しよう。"],
  ["departure", "Shutting down for now.", "ひとまず停止する。"],
  ["departure", "Build something that lasts.", "長く残るものを作れ。"],
  ["encourage", "Give me the impossible. We'll build it.", "不可能を持ってこい。一緒に作ろう。"],
  ["encourage", "Failure is just data.", "失敗はただのデータだ。"],
];

function lines(character: CharacterId, rows: readonly Row[]): VoiceLine[] {
  const counts = new Map<DialogueEvent, number>();
  return rows.map(([event, en, ja]) => {
    const index = (counts.get(event) ?? 0) + 1;
    counts.set(event, index);
    return {
      id: `${character}.${event}.${index}`,
      character,
      event,
      text: { en, ja },
      review: { en: "draft", ja: "needs-native-review" },
    };
  });
}

export const dialogue: Record<CharacterId, readonly VoiceLine[]> = {
  kira: lines("kira", kira),
  mochi: lines("mochi", mochi),
  atlas: lines("atlas", atlas),
};

export function linesFor(character: CharacterId, event: DialogueEvent): readonly VoiceLine[] {
  return dialogue[character].filter((line) => line.event === event);
}
