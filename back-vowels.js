(() => {
const {
  PHONEME_BY_ID,
  IPA_KEYBOARD,
  BACK_VOWEL_SPECS,
  BACK_VOWEL_WORDS,
  formatDescription,
  shuffle
} = window.PhonemeData;
const sound = window.PhonemeAudio;

const BACK_VOWELS = ["uː", "ʊ", "ɔː", "ɒ", "a:"];
const VOWEL_QUANTITIES = ["long", "short"];
const VOWEL_HEIGHTS = ["close", "half-close", "open-mid", "open"];
const VOWEL_BACKNESSES = ["front", "central", "back"];
const VOWEL_ROUNDINGS = ["unrounded", "rounded"];

const BUILD_ROWS = [
  { key: "selSymbol", label: "1. Phonetic Symbol", options: BACK_VOWELS, isIpa: true },
  { key: "selQuantity", label: "2. Quantity (Length)", options: VOWEL_QUANTITIES, isIpa: false },
  { key: "selHeight", label: "3. Quality — Tongue Height", options: VOWEL_HEIGHTS, isIpa: false },
  { key: "selBackness", label: "4. Quality — Tongue Position", options: VOWEL_BACKNESSES, isIpa: false },
  { key: "selRounding", label: "5. Quality — Lip Rounding", options: VOWEL_ROUNDINGS, isIpa: false }
];

// Step 1 Lesson Guide (Top -> Bottom mouth opening)
const LADDER_LESSONS = [
  {
    id: "uː",
    cls: "long",
    heightStep: "1. Highest (Mouth nearly closed)",
    feel: "Tightly rounded lips (like whistling), tongue high at the back, held LONG.",
    spellings: "Common spellings: oo (food, moon), ue (blue), ui (fruit), ou (soup), oe (shoe), o_e (move).",
    samples: [
      { word: "fool", ipa: "[fuːl]" },
      { word: "food", ipa: "[fuːd]" },
      { word: "moon", ipa: "[muːn]" },
      { word: "shoe", ipa: "[ʃuː]" },
      { word: "soup", ipa: "[suːp]" }
    ]
  },
  {
    id: "ʊ",
    cls: "short",
    heightStep: "2. Just below [uː] (Relaxed & short)",
    feel: "Loosely rounded lips, relaxed tongue, quick SHORT beat (never stretched!).",
    spellings: "Common spellings: oo before k/d (book, look, good, wood), u (put, push, full, pull), traps: wolf, woman, sugar.",
    samples: [
      { word: "full", ipa: "[fʊl]" },
      { word: "foot", ipa: "[fʊt]" },
      { word: "book", ipa: "[bʊk]" },
      { word: "put", ipa: "[pʊt]" },
      { word: "wolf", ipa: "[wʊlf]" }
    ]
  },
  {
    id: "ɔː",
    cls: "mid",
    heightStep: "3. Middle-low (Jaw drops halfway)",
    feel: "Medium-rounded lips, jaw more open than [ʊ], held LONG.",
    spellings: "Common spellings: or (port, horse, short), aw (law, saw), all/alk (tall, walk), oor/our (door, four), augh (caught), war/wa (warm, water).",
    samples: [
      { word: "port", ipa: "[pɔːt]" },
      { word: "caught", ipa: "[kɔːt]" },
      { word: "door", ipa: "[dɔː]" },
      { word: "law", ipa: "[lɔː]" },
      { word: "walk", ipa: "[wɔːk]" }
    ]
  },
  {
    id: "ɒ",
    cls: "low",
    heightStep: "4. Lowest Rounded (Jaw wide open + light lip rounding)",
    feel: "Wide open mouth with slight lip rounding, quick SHORT beat.",
    spellings: "Common spellings: single o in closed syllable (pot, hot, dog, box, shop), a after w/wh (wash, watch, want, what), traps: cough, gone.",
    samples: [
      { word: "pot", ipa: "[pɒt]" },
      { word: "hot", ipa: "[hɒt]" },
      { word: "dog", ipa: "[dɒg]" },
      { word: "wash", ipa: "[wɒʃ]" },
      { word: "cough", ipa: "[kɒf]" }
    ]
  },
  {
    id: "a:",
    cls: "open-unrounded",
    heightStep: "5. Lowest UNROUNDED (The ONLY unrounded back vowel!)",
    feel: "Jaw wide open like saying 'aaah' at the doctor — NO lip rounding, held LONG.",
    spellings: "Common spellings: ar (car, star, dark, card), al silent l (calm, palm, half), RP bath/fast/glass, traps: heart, laugh, aunt, clerk.",
    samples: [
      { word: "car", ipa: "[ka:]" },
      { word: "father", ipa: "[fa:ðə]" },
      { word: "heart", ipa: "[ha:t]" },
      { word: "calm", ipa: "[ka:m]" },
      { word: "bath", ipa: "[ba:θ]" }
    ]
  }
];

// Step 2 Guided Pair Drills
const PAIR_DRILLS = [
  {
    id: "high",
    title: "[uː] vs [ʊ]",
    subtitle: "High Back Rounded — Long vs Short",
    tip: "Ask: Is it stretched long (fool, food, boot, soup) → [uː], or quick & relaxed (full, foot, book, put) → [ʊ]?",
    vowels: ["uː", "ʊ"],
    count: 10
  },
  {
    id: "midlow",
    title: "[ɔː] vs [ɒ]",
    subtitle: "Mid/Low Rounded — Long vs Short",
    tip: "Ask: Does it have or/aw/all/door/caught (long [ɔː]), or a short closed 'o' / 'wa-' like pot, hot, wash (short [ɒ])?",
    vowels: ["ɔː", "ɒ"],
    count: 10
  },
  {
    id: "open",
    title: "[a:] vs [ɒ] & [ɔː]",
    subtitle: "Unrounded [a:] vs Rounded [ɒ]/[ɔː]",
    tip: "Check your lips! Wide unrounded 'aaah' (car, heart, calm, bath) → [a:]. Rounded short → [ɒ], rounded long → [ɔː].",
    vowels: ["a:", "ɒ", "ɔː"],
    count: 12
  }
];

// 100 crystal-clear single-syllable RP back-vowel transcription words (20 per vowel)
// Uses ONLY the 25 learned consonants + 5 back vowels [uː], [ʊ], [ɔː], [ɒ], [a:]
const BACK_TRANSCRIPTION_WORDS = [
  // [uː] (20)
  { word: "fool", ipa: "fuːl", vowel: "uː", note: "[f] + long close back rounded [uː] + [l]" },
  { word: "pool", ipa: "puːl", vowel: "uː", note: "[p] + long [uː] + [l]" },
  { word: "food", ipa: "fuːd", vowel: "uː", note: "[f] + long [uː] + [d]" },
  { word: "moon", ipa: "muːn", vowel: "uː", note: "[m] + long [uː] + [n]" },
  { word: "boot", ipa: "buːt", vowel: "uː", note: "[b] + long [uː] + [t]" },
  { word: "tooth", ipa: "tuːθ", vowel: "uː", note: "[t] + long [uː] + interdental [θ]" },
  { word: "zoo", ipa: "zuː", vowel: "uː", note: "[z] + open syllable long [uː]" },
  { word: "shoe", ipa: "ʃuː", vowel: "uː", note: "Palato-alveolar [ʃ] + long [uː]" },
  { word: "soup", ipa: "suːp", vowel: "uː", note: "Trap: 'ou' in 'soup' is long [uː]" },
  { word: "move", ipa: "muːv", vowel: "uː", note: "Trap: 'o_e' in 'move' is long [uː]" },
  { word: "goose", ipa: "guːs", vowel: "uː", note: "Keyword: [g] + long [uː] + [s]" },
  { word: "spoon", ipa: "spuːn", vowel: "uː", note: "Cluster [sp] + long [uː] + [n]" },
  { word: "cool", ipa: "kuːl", vowel: "uː", note: "[k] + long [uː] + [l]" },
  { word: "school", ipa: "skuːl", vowel: "uː", note: "'ch' = [k]: [sk] + long [uː] + [l]" },
  { word: "blue", ipa: "bluː", vowel: "uː", note: "Cluster [bl] + long [uː]" },
  { word: "true", ipa: "truː", vowel: "uː", note: "Cluster [tr] + long [uː]" },
  { word: "fruit", ipa: "fruːt", vowel: "uː", note: "Trap: 'ui' in 'fruit' is long [uː]" },
  { word: "juice", ipa: "dʒuːs", vowel: "uː", note: "Affricate [dʒ] + long [uː] + [s]" },
  { word: "group", ipa: "gruːp", vowel: "uː", note: "Trap: 'ou' in 'group' is long [uː]" },
  { word: "through", ipa: "θruː", vowel: "uː", note: "Trap: [θr] + long [uː] (silent 'gh')" },

  // [ʊ] (20)
  { word: "full", ipa: "fʊl", vowel: "ʊ", note: "[f] + short half-close back [ʊ] + [l]" },
  { word: "pull", ipa: "pʊl", vowel: "ʊ", note: "[p] + short [ʊ] + [l]" },
  { word: "look", ipa: "lʊk", vowel: "ʊ", note: "[l] + short [ʊ] + [k]" },
  { word: "wood", ipa: "wʊd", vowel: "ʊ", note: "Velar glide [w] + short [ʊ] + [d]" },
  { word: "foot", ipa: "fʊt", vowel: "ʊ", note: "[f] + short [ʊ] + [t]" },
  { word: "book", ipa: "bʊk", vowel: "ʊ", note: "[b] + short [ʊ] + [k]" },
  { word: "good", ipa: "gʊd", vowel: "ʊ", note: "[g] + short [ʊ] + [d]" },
  { word: "put", ipa: "pʊt", vowel: "ʊ", note: "[p] + short [ʊ] + [t]" },
  { word: "push", ipa: "pʊʃ", vowel: "ʊ", note: "[p] + short [ʊ] + palato-alveolar [ʃ]" },
  { word: "wolf", ipa: "wʊlf", vowel: "ʊ", note: "Trap: 'o' in 'wolf' is short [ʊ]" },
  { word: "cook", ipa: "kʊk", vowel: "ʊ", note: "[k] + short [ʊ] + [k]" },
  { word: "hook", ipa: "hʊk", vowel: "ʊ", note: "Glottal [h] + short [ʊ] + [k]" },
  { word: "took", ipa: "tʊk", vowel: "ʊ", note: "[t] + short [ʊ] + [k]" },
  { word: "shook", ipa: "ʃʊk", vowel: "ʊ", note: "Palato-alveolar [ʃ] + short [ʊ] + [k]" },
  { word: "brook", ipa: "brʊk", vowel: "ʊ", note: "Cluster [br] + short [ʊ] + [k]" },
  { word: "crook", ipa: "krʊk", vowel: "ʊ", note: "Cluster [kr] + short [ʊ] + [k]" },
  { word: "wool", ipa: "wʊl", vowel: "ʊ", note: "Velar glide [w] + short [ʊ] + [l]" },
  { word: "bush", ipa: "bʊʃ", vowel: "ʊ", note: "[b] + short [ʊ] + [ʃ]" },
  { word: "bull", ipa: "bʊl", vowel: "ʊ", note: "[b] + short [ʊ] + [l]" },
  { word: "could", ipa: "kʊd", vowel: "ʊ", note: "Silent 'l': [k] + short [ʊ] + [d]" },

  // [ɔː] (20)
  { word: "port", ipa: "pɔːt", vowel: "ɔː", note: "RP non-rhotic: [p] + long open-mid [ɔː] + [t]" },
  { word: "caught", ipa: "kɔːt", vowel: "ɔː", note: "'augh' in 'caught' is long [ɔː]" },
  { word: "short", ipa: "ʃɔːt", vowel: "ɔː", note: "Palato-alveolar [ʃ] + long [ɔː] + [t]" },
  { word: "sport", ipa: "spɔːt", vowel: "ɔː", note: "Cluster [sp] + long [ɔː] + [t]" },
  { word: "law", ipa: "lɔː", vowel: "ɔː", note: "[l] + long open-mid [ɔː]" },
  { word: "tall", ipa: "tɔːl", vowel: "ɔː", note: "'all' uses long [ɔː]" },
  { word: "walk", ipa: "wɔːk", vowel: "ɔː", note: "Silent 'l': [w] + long [ɔː] + [k]" },
  { word: "door", ipa: "dɔː", vowel: "ɔː", note: "RP non-rhotic: [d] + long [ɔː]" },
  { word: "horse", ipa: "hɔːs", vowel: "ɔː", note: "RP non-rhotic: [h] + long [ɔː] + [s]" },
  { word: "warm", ipa: "wɔːm", vowel: "ɔː", note: "Trap: 'war' uses long [ɔː]" },
  { word: "cord", ipa: "kɔːd", vowel: "ɔː", note: "RP non-rhotic: [k] + long [ɔː] + [d]" },
  { word: "stalk", ipa: "stɔːk", vowel: "ɔː", note: "Silent 'l': [st] + long [ɔː] + [k]" },
  { word: "dawn", ipa: "dɔːn", vowel: "ɔː", note: "'aw' + [n]: [d] + long [ɔː] + [n]" },
  { word: "saw", ipa: "sɔː", vowel: "ɔː", note: "[s] + long open-mid [ɔː]" },
  { word: "draw", ipa: "drɔː", vowel: "ɔː", note: "Cluster [dr] + long [ɔː]" },
  { word: "ball", ipa: "bɔːl", vowel: "ɔː", note: "'all' uses long [ɔː]" },
  { word: "talk", ipa: "tɔːk", vowel: "ɔː", note: "Silent 'l': [t] + long [ɔː] + [k]" },
  { word: "floor", ipa: "flɔː", vowel: "ɔː", note: "RP non-rhotic: [fl] + long [ɔː]" },
  { word: "fork", ipa: "fɔːk", vowel: "ɔː", note: "RP non-rhotic: [f] + long [ɔː] + [k]" },
  { word: "north", ipa: "nɔːθ", vowel: "ɔː", note: "RP NORTH: [n] + long [ɔː] + [θ]" },

  // [ɒ] (20)
  { word: "pot", ipa: "pɒt", vowel: "ɒ", note: "[p] + short open back rounded [ɒ] + [t]" },
  { word: "cot", ipa: "kɒt", vowel: "ɒ", note: "[k] + short [ɒ] + [t]" },
  { word: "shot", ipa: "ʃɒt", vowel: "ɒ", note: "Palato-alveolar [ʃ] + short [ɒ] + [t]" },
  { word: "spot", ipa: "spɒt", vowel: "ɒ", note: "Cluster [sp] + short [ɒ] + [t]" },
  { word: "hot", ipa: "hɒt", vowel: "ɒ", note: "[h] + short [ɒ] + [t]" },
  { word: "dog", ipa: "dɒg", vowel: "ɒ", note: "[d] + short [ɒ] + [g]" },
  { word: "box", ipa: "bɒks", vowel: "ɒ", note: "'x' = [ks]: [b] + short [ɒ] + [ks]" },
  { word: "shop", ipa: "ʃɒp", vowel: "ɒ", note: "Palato-alveolar [ʃ] + short [ɒ] + [p]" },
  { word: "wash", ipa: "wɒʃ", vowel: "ɒ", note: "Trap: 'a' after 'w' is short [ɒ]" },
  { word: "watch", ipa: "wɒtʃ", vowel: "ɒ", note: "[w] + short [ɒ] + affricate [tʃ]" },
  { word: "cod", ipa: "kɒd", vowel: "ɒ", note: "[k] + short [ɒ] + [d]" },
  { word: "stock", ipa: "stɒk", vowel: "ɒ", note: "Cluster [st] + short [ɒ] + [k]" },
  { word: "fox", ipa: "fɒks", vowel: "ɒ", note: "'x' = [ks]: [f] + short [ɒ] + [ks]" },
  { word: "rock", ipa: "rɒk", vowel: "ɒ", note: "[r] + short [ɒ] + [k]" },
  { word: "clock", ipa: "klɒk", vowel: "ɒ", note: "Cluster [kl] + short [ɒ] + [k]" },
  { word: "stop", ipa: "stɒp", vowel: "ɒ", note: "Cluster [st] + short [ɒ] + [p]" },
  { word: "top", ipa: "tɒp", vowel: "ɒ", note: "[t] + short [ɒ] + [p]" },
  { word: "job", ipa: "dʒɒb", vowel: "ɒ", note: "Voiced affricate [dʒ] + short [ɒ] + [b]" },
  { word: "cough", ipa: "kɒf", vowel: "ɒ", note: "Trap: 'ough' = [ɒf]" },
  { word: "yacht", ipa: "jɒt", vowel: "ɒ", note: "Trap: palatal [j] + short [ɒ] + [t]" },

  // [a:] (20)
  { word: "car", ipa: "ka:", vowel: "a:", note: "RP non-rhotic: [k] + long open back unrounded [a:]" },
  { word: "star", ipa: "sta:", vowel: "a:", note: "Cluster [st] + long [a:]" },
  { word: "far", ipa: "fa:", vowel: "a:", note: "[f] + long [a:]" },
  { word: "dark", ipa: "da:k", vowel: "a:", note: "[d] + long [a:] + [k]" },
  { word: "park", ipa: "pa:k", vowel: "a:", note: "[p] + long [a:] + [k]" },
  { word: "card", ipa: "ka:d", vowel: "a:", note: "[k] + long [a:] + [d]" },
  { word: "part", ipa: "pa:t", vowel: "a:", note: "[p] + long [a:] + [t]" },
  { word: "heart", ipa: "ha:t", vowel: "a:", note: "Trap: 'ear' in 'heart' is long [a:]" },
  { word: "calm", ipa: "ka:m", vowel: "a:", note: "Silent 'l': [k] + long [a:] + [m]" },
  { word: "bath", ipa: "ba:θ", vowel: "a:", note: "RP BATH: [b] + long [a:] + interdental [θ]" },
  { word: "bar", ipa: "ba:", vowel: "a:", note: "RP non-rhotic: [b] + long [a:]" },
  { word: "hard", ipa: "ha:d", vowel: "a:", note: "[h] + long [a:] + [d]" },
  { word: "farm", ipa: "fa:m", vowel: "a:", note: "[f] + long [a:] + [m]" },
  { word: "arm", ipa: "a:m", vowel: "a:", note: "Initial long [a:] + [m]" },
  { word: "art", ipa: "a:t", vowel: "a:", note: "Initial long [a:] + [t]" },
  { word: "start", ipa: "sta:t", vowel: "a:", note: "Cluster [st] + long [a:] + [t]" },
  { word: "palm", ipa: "pa:m", vowel: "a:", note: "Silent 'l': [p] + long [a:] + [m]" },
  { word: "half", ipa: "ha:f", vowel: "a:", note: "Silent 'l': [h] + long [a:] + [f]" },
  { word: "laugh", ipa: "la:f", vowel: "a:", note: "RP trap: 'au' = [a:], 'gh' = [f]" },
  { word: "shark", ipa: "ʃa:k", vowel: "a:", note: "Palato-alveolar [ʃ] + long [a:] + [k]" }
];

// ---------- Helpers ----------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function speakWordGB(word, rate = 0.86) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = "en-GB";
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const gbVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith("en-gb"));
    if (gbVoice) utter.voice = gbVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

function backClass(v) {
  if (v === "uː") return "long";
  if (v === "ʊ") return "short";
  if (v === "ɔː") return "mid";
  if (v === "ɒ") return "low";
  return "open-unrounded";
}

function formatBackAnswer(item) {
  const sp = BACK_VOWEL_SPECS[item.vowel];
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

// ---------- Graders ----------
function gradeEx1Typed(rawInput, item) {
  const spec = BACK_VOWEL_SPECS[item.vowel];
  let working = String(rawInput || "")
    .toLowerCase()
    .replace(/[>→=]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const wordRegex = new RegExp(`^${item.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b\\s*`, "i");
  working = working.replace(wordRegex, "").trim();

  let foundSymbol = null;
  const symPatterns = [
    { id: "uː", regex: /(?:\[|\/)?u(?:ː|:)(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "ɔː", regex: /(?:\[|\/)?ɔ(?:ː|:)(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "a:", regex: /(?:\[|\/)?(?:a|ɑ)(?:ː|:)(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "ʊ", regex: /(?:\[|\/)?ʊ(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "ɒ", regex: /(?:\[|\/)?ɒ(?:\]|\/)?(?=\s|:|,|$)/i }
  ];
  for (const sp of symPatterns) {
    if (sp.regex.test(working)) {
      foundSymbol = sp.id;
      working = working.replace(sp.regex, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  working = working.replace(/[,:;./()[\]]+/g, " ").replace(/\s+/g, " ").trim();

  let foundQuantity = null;
  if (/\blong\b/i.test(working)) {
    foundQuantity = "long";
    working = working.replace(/\blong\b/i, " ").replace(/\s+/g, " ").trim();
  } else if (/\bshort\b/i.test(working)) {
    foundQuantity = "short";
    working = working.replace(/\bshort\b/i, " ").replace(/\s+/g, " ").trim();
  }

  const heightPatterns = [
    { label: "half-close", regex: /\bhalf[\s-]?close\b/i },
    { label: "near-close", regex: /\bnear[\s-]?close\b/i },
    { label: "close-mid", regex: /\bclose[\s-]?mid\b/i },
    { label: "high-mid", regex: /\bhigh[\s-]?mid\b/i },
    { label: "half-open", regex: /\bhalf[\s-]?open\b/i },
    { label: "open-mid", regex: /\bopen[\s-]?mid\b/i },
    { label: "near-open", regex: /\bnear[\s-]?open\b/i },
    { label: "close", regex: /\bclose\b/i },
    { label: "high", regex: /\bhigh\b/i },
    { label: "mid", regex: /\bmid\b/i },
    { label: "open", regex: /\bopen\b/i },
    { label: "low", regex: /\blow\b/i }
  ];
  let foundHeight = null;
  for (const hp of heightPatterns) {
    if (hp.regex.test(working)) {
      foundHeight = hp.label;
      working = working.replace(hp.regex, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  let foundBackness = null;
  for (const bk of VOWEL_BACKNESSES) {
    const rx = new RegExp(`\\b${bk}\\b`, "i");
    if (rx.test(working)) {
      foundBackness = bk;
      working = working.replace(rx, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  let foundRounding = null;
  if (/\bunrounded\b/i.test(working)) {
    foundRounding = "unrounded";
    working = working.replace(/\bunrounded\b/i, " ").replace(/\s+/g, " ").trim();
  } else if (/\bspread\b/i.test(working)) {
    foundRounding = "unrounded";
    working = working.replace(/\bspread\b/i, " ").replace(/\s+/g, " ").trim();
  } else if (/\brounded\b/i.test(working)) {
    foundRounding = "rounded";
    working = working.replace(/\brounded\b/i, " ").replace(/\s+/g, " ").trim();
  }

  const leftover = working
    .replace(/\b(vowel|tense|lax)\b/gi, "")
    .replace(/^-+|-+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const symbolOk = foundSymbol === spec.id;
  const quantityOk = foundQuantity === spec.quantity;
  const heightOk = foundHeight !== null && spec.heightAccepted.includes(foundHeight);
  const backnessOk = foundBackness === spec.backness;
  const roundingOk = foundRounding === spec.rounding;
  const noExtra = leftover.length === 0;
  const ok = symbolOk && quantityOk && heightOk && backnessOk && roundingOk && noExtra;

  return { ok, symbolOk, quantityOk, heightOk, backnessOk, roundingOk, noExtra, leftover };
}

function normalizeBackIpa(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[\s/[\]().,ˈˌ͜͡-]+/g, "")
    .replace(/:/g, "ː")
    .replace(/ɡ/g, "g")
    .replace(/ɹ/g, "r")
    .replace(/ɑː/g, "aː")
    .trim();
}

function gradeBackTranscription(rawInput, item) {
  const norm = normalizeBackIpa(rawInput);
  const targetNorm = normalizeBackIpa(item.ipa);
  return {
    ok: norm === targetNorm,
    normalized: norm,
    expected: `[${item.ipa}]`
  };
}

// ---------- State ----------
const state = {
  step: "learn", // learn | pairs | ex1 | ex2 | sheet
  showRef: false,

  pairs: {
    activeDrillId: "high",
    mastered: {}, // drillId -> true
    queue: [],
    index: 0,
    target: null,
    chosen: null,
    focusIdx: 0,
    correct: 0,
    answered: 0,
    streak: 0,
    finished: false
  },

  ex1: {
    mode: "build", // Start guided in Build mode, 1-click toggle to Type!
    showSpellingHint: true,
    queue: [],
    totalInDeck: 0,
    index: 0,
    target: null,
    // Type
    input: "",
    attempts: 0,
    solved: false,
    result: null,
    // Build
    selSymbol: null,
    selQuantity: null,
    selHeight: null,
    selBackness: null,
    selRounding: null,
    activeRow: 0,
    checked: false,
    buildResult: null,
    // Stats
    score: 0,
    streak: 0,
    correctCount: 0,
    answeredCount: 0,
    missedIndices: [],
    finished: false
  },

  ex2: {
    queue: [],
    totalInDeck: 0,
    index: 0,
    target: null,
    input: "",
    attempts: 0,
    solved: false,
    score: 0,
    streak: 0,
    correctCount: 0,
    answeredCount: 0,
    missedIndices: [],
    finished: false
  },

  sheet: {
    paperNum: 1,
    ex1: [],
    ex2: [],
    submitted: false,
    lastEx1Focus: 0,
    lastEx2Focus: 0
  }
};

// ---------- DOM ----------
const stageEl = document.getElementById("bvStage");
const kbdHintEl = document.getElementById("bvKbdHint");
const refToggleBtn = document.getElementById("bvRefToggleBtn");
const refLabelEl = document.getElementById("bvRefLabel");
const refDrawerEl = document.getElementById("bvRefDrawer");
const muteBtn = document.getElementById("bvMuteBtn");
const stepTabs = Array.from(document.querySelectorAll("[data-bv-step]"));

// ---------- Step 2: Pair Drills ----------
function getActivePairDrill() {
  return PAIR_DRILLS.find(d => d.id === state.pairs.activeDrillId) || PAIR_DRILLS[0];
}

function initPairDrill(drillId = state.pairs.activeDrillId) {
  const pr = state.pairs;
  pr.activeDrillId = drillId;
  const drill = getActivePairDrill();
  pr.index = 0;
  pr.chosen = null;
  pr.focusIdx = 0;
  pr.correct = 0;
  pr.answered = 0;
  pr.streak = 0;
  pr.finished = false;

  const perVowel = Math.max(1, Math.floor(drill.count / drill.vowels.length));
  const picked = drill.vowels.flatMap(vw => {
    const matching = BACK_VOWEL_WORDS.filter(w => w.vowel === vw);
    return shuffle(matching).slice(0, perVowel);
  });
  pr.queue = shuffle(picked);
  pr.target = pr.queue[0];
}

function answerPairDrill(choice) {
  const pr = state.pairs;
  if (pr.finished || pr.chosen !== null) return;
  pr.chosen = choice;
  pr.answered += 1;
  if (choice === pr.target.vowel) {
    pr.correct += 1;
    pr.streak += 1;
    sound.playCorrect(pr.streak);
  } else {
    pr.streak = 0;
    sound.playWrong();
  }
  render();
}

function advancePairDrill() {
  const pr = state.pairs;
  pr.chosen = null;
  pr.focusIdx = 0;
  pr.index += 1;
  if (pr.index >= pr.queue.length) {
    pr.finished = true;
    const acc = pr.answered > 0 ? pr.correct / pr.answered : 0;
    if (acc >= 0.8) {
      pr.mastered[pr.activeDrillId] = true;
      sound.playVictory();
    } else {
      sound.playCorrect(2);
    }
    render();
    return;
  }
  pr.target = pr.queue[pr.index];
  sound.playTick();
  render();
}

// ---------- Step 3: Exercise 1 ----------
function resetEx1Card() {
  const e1 = state.ex1;
  e1.input = "";
  e1.attempts = 0;
  e1.solved = false;
  e1.result = null;
  e1.selSymbol = null;
  e1.selQuantity = null;
  e1.selHeight = null;
  e1.selBackness = null;
  e1.selRounding = null;
  e1.activeRow = 0;
  e1.checked = false;
  e1.buildResult = null;
}

function initEx1Session(customIndices = null) {
  const e1 = state.ex1;
  e1.score = 0;
  e1.streak = 0;
  e1.correctCount = 0;
  e1.answeredCount = 0;
  e1.missedIndices = [];
  e1.finished = false;
  e1.index = 0;
  resetEx1Card();

  let indices;
  if (customIndices && customIndices.length > 0) {
    indices = shuffle(customIndices);
  } else if (e1.mode === "build") {
    // 5 words per round (1 of each back vowel so you practice all 5!)
    const picked = BACK_VOWELS.map(vw => {
      const matching = [];
      BACK_VOWEL_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return matching[Math.floor(Math.random() * matching.length)];
    });
    indices = shuffle(picked);
  } else {
    // 20 balanced words in Type (4 per vowel)
    const picked = BACK_VOWELS.flatMap(vw => {
      const matching = [];
      BACK_VOWEL_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, 4);
    });
    indices = shuffle(picked);
  }

  e1.queue = indices;
  e1.totalInDeck = indices.length;
  e1.target = BACK_VOWEL_WORDS[e1.queue[0]];
}

function advanceEx1Card() {
  const e1 = state.ex1;
  resetEx1Card();
  e1.index += 1;
  if (e1.index >= e1.queue.length) {
    e1.finished = true;
    sound.playVictory();
    render();
    return;
  }
  e1.target = BACK_VOWEL_WORDS[e1.queue[e1.index]];
  sound.playTick();
  render();
}

function submitEx1Build() {
  const e1 = state.ex1;
  if (e1.finished) return;
  if (e1.checked) {
    advanceEx1Card();
    return;
  }
  const firstUnfilled = BUILD_ROWS.findIndex(r => e1[r.key] === null);
  if (firstUnfilled !== -1) {
    e1.activeRow = firstUnfilled;
    sound.playTick();
    render();
    return;
  }

  const spec = BACK_VOWEL_SPECS[e1.target.vowel];
  const res = {
    symbolOk: e1.selSymbol === spec.id,
    quantityOk: e1.selQuantity === spec.quantity,
    heightOk: e1.selHeight === spec.height,
    backnessOk: e1.selBackness === spec.backness,
    roundingOk: e1.selRounding === spec.rounding
  };
  res.ok = res.symbolOk && res.quantityOk && res.heightOk && res.backnessOk && res.roundingOk;

  e1.checked = true;
  e1.buildResult = res;
  e1.answeredCount += 1;

  if (res.ok) {
    e1.correctCount += 1;
    e1.streak += 1;
    e1.score += 150 + Math.min(e1.streak - 1, 6) * 25;
    sound.playCorrect(e1.streak);
  } else {
    e1.streak = 0;
    const idx = e1.queue[e1.index];
    if (!e1.missedIndices.includes(idx)) e1.missedIndices.push(idx);
    sound.playWrong();
  }
  render();
}

function submitEx1Type(rawVal) {
  const e1 = state.ex1;
  if (e1.finished) return;
  if (e1.solved) {
    advanceEx1Card();
    return;
  }
  const trimmed = String(rawVal || "").trim();
  if (!trimmed) return;

  e1.input = rawVal;
  const isFirst = e1.attempts === 0;
  e1.attempts += 1;
  const res = gradeEx1Typed(trimmed, e1.target);
  e1.result = res;

  if (isFirst) e1.answeredCount += 1;
  if (res.ok) {
    e1.solved = true;
    if (isFirst) {
      e1.correctCount += 1;
      e1.streak += 1;
      e1.score += 160 + Math.min(e1.streak - 1, 6) * 25;
    } else {
      e1.score += 75;
    }
    sound.playCorrect(Math.max(1, e1.streak));
  } else {
    if (isFirst) {
      e1.streak = 0;
      const idx = e1.queue[e1.index];
      if (!e1.missedIndices.includes(idx)) e1.missedIndices.push(idx);
    }
    sound.playWrong();
  }
  render();
}

// ---------- Step 4: Exercise 2 (Transcribe) ----------
function initEx2Session(customIndices = null) {
  const e2 = state.ex2;
  e2.score = 0;
  e2.streak = 0;
  e2.correctCount = 0;
  e2.answeredCount = 0;
  e2.missedIndices = [];
  e2.finished = false;
  e2.attempts = 0;
  e2.solved = false;
  e2.input = "";
  e2.index = 0;

  let indices;
  if (customIndices && customIndices.length > 0) {
    indices = shuffle(customIndices);
  } else {
    // 15 balanced random back-vowel words (3 per vowel)
    const picked = BACK_VOWELS.flatMap(vw => {
      const matching = [];
      BACK_TRANSCRIPTION_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, 3);
    });
    indices = shuffle(picked);
  }

  e2.queue = indices;
  e2.totalInDeck = indices.length;
  e2.target = BACK_TRANSCRIPTION_WORDS[e2.queue[0]];
}

function advanceEx2Card() {
  const e2 = state.ex2;
  e2.attempts = 0;
  e2.solved = false;
  e2.input = "";
  e2.index += 1;
  if (e2.index >= e2.queue.length) {
    e2.finished = true;
    sound.playVictory();
    render();
    return;
  }
  e2.target = BACK_TRANSCRIPTION_WORDS[e2.queue[e2.index]];
  sound.playTick();
  render();
}

function submitEx2(rawVal) {
  const e2 = state.ex2;
  if (e2.finished) return;
  if (e2.solved) {
    advanceEx2Card();
    return;
  }
  const trimmed = String(rawVal || "").trim();
  if (!trimmed) return;

  e2.input = rawVal;
  const isFirst = e2.attempts === 0;
  e2.attempts += 1;
  const res = gradeBackTranscription(trimmed, e2.target);

  if (isFirst) e2.answeredCount += 1;
  if (res.ok) {
    e2.solved = true;
    if (isFirst) {
      e2.correctCount += 1;
      e2.streak += 1;
      e2.score += 150 + Math.min(e2.streak - 1, 6) * 25;
    } else {
      e2.score += 75;
    }
    sound.playCorrect(Math.max(1, e2.streak));
  } else {
    if (isFirst) {
      e2.streak = 0;
      const idx = e2.queue[e2.index];
      if (!e2.missedIndices.includes(idx)) e2.missedIndices.push(idx);
    }
    sound.playWrong();
  }
  render();
}

// ---------- Step 5: Combined Exam Sheet (5 + 5 = 10) ----------
function initSheet(isFirst = false) {
  const sh = state.sheet;
  if (!isFirst) sh.paperNum += 1;
  sh.submitted = false;
  sh.lastEx1Focus = 0;
  sh.lastEx2Focus = 0;

  const ex1Words = shuffle(BACK_VOWELS).map(vw => {
    const pool = BACK_VOWEL_WORDS.filter(w => w.vowel === vw);
    return { item: pool[Math.floor(Math.random() * pool.length)], answer: "", result: null };
  });
  const usedInEx1 = new Set(ex1Words.map(e => e.item.word));

  const ex2Words = shuffle(BACK_VOWELS).map(vw => {
    const pool = BACK_TRANSCRIPTION_WORDS.filter(w => w.vowel === vw && !usedInEx1.has(w.word));
    const pick = pool[Math.floor(Math.random() * pool.length)] || BACK_TRANSCRIPTION_WORDS.find(w => w.vowel === vw);
    return { item: pick, answer: "", result: null };
  });

  sh.ex1 = ex1Words;
  sh.ex2 = ex2Words;
}

function submitSheet() {
  const sh = state.sheet;
  sh.ex1.forEach(entry => {
    entry.result = gradeEx1Typed(entry.answer, entry.item);
  });
  sh.ex2.forEach(entry => {
    entry.result = gradeBackTranscription(entry.answer, entry.item);
  });
  sh.submitted = true;

  const totalOk =
    sh.ex1.filter(e => e.result && e.result.ok).length +
    sh.ex2.filter(e => e.result && e.result.ok).length;

  if (totalOk === 10) sound.playVictory();
  else if (totalOk >= 7) sound.playCorrect(3);
  else sound.playWrong();

  render();
}

// ---------- Shared On-Screen Back-Vowel IPA Keyboard ----------
function buildBackKeyboardHtml(disabled, idPrefix) {
  const renderConsKey = sym => {
    const p = PHONEME_BY_ID[sym];
    const voiceCls = p ? (p.voicing === "voiced" ? "voiced-key" : "voiceless-key") : "";
    const titleAttr = p ? `title="${escapeHtml(p.symbol)} : ${escapeHtml(formatDescription(p))}"` : "";
    return `
      <button
        type="button"
        class="ipa-key ${voiceCls}"
        data-${idPrefix}-key="${escapeHtml(sym)}"
        ${disabled ? "disabled" : ""}
        ${titleAttr}
      >${escapeHtml(sym)}</button>
    `;
  };

  return `
    <div class="ipa-keyboard" aria-label="On-screen Back Vowels &amp; Consonants IPA Keyboard">
      <div class="kb-section">
        <div class="kb-section-title">
          <span>Back Vowels (5)</span>
          <span>Click any key to insert at cursor</span>
        </div>
        <div class="kb-row">
          <span class="kb-row-label">Back Vowels</span>
          <div class="kb-keys">
            ${BACK_VOWELS.map(vw => `
              <button
                type="button"
                class="ipa-key vowel-key"
                data-${idPrefix}-key="${escapeHtml(vw)}"
                ${disabled ? "disabled" : ""}
              >${escapeHtml(vw)}</button>
            `).join("")}
          </div>
        </div>
      </div>

      <div class="kb-section" style="padding-top:8px;border-top:1px solid var(--border);">
        <div class="kb-section-title">
          <span>Consonants (25)</span>
          <span>Amber = voiceless • Teal = voiced</span>
        </div>
        ${IPA_KEYBOARD.consonantRows.map(row => `
          <div class="kb-row">
            <span class="kb-row-label">${escapeHtml(row.label)}</span>
            <div class="kb-keys">
              ${row.keys.map(renderConsKey).join("")}
            </div>
          </div>
        `).join("")}
      </div>

      <div class="kb-action-bar">
        <div class="kb-action-group">
          <button type="button" class="ipa-key action-key" id="${idPrefix}BsBtn" ${disabled ? "disabled" : ""}>⌫ Backspace</button>
          <button type="button" class="ipa-key action-key danger" id="${idPrefix}ClearBtn" ${disabled ? "disabled" : ""}>Clear</button>
        </div>
        <div class="kb-action-group" id="${idPrefix}KbRightActions"></div>
      </div>
    </div>
  `;
}

// ---------- Renderers ----------
function renderLearn() {
  stageEl.innerHTML = `
    <div class="prompt-card" style="padding:20px;">
      <div class="prompt-kicker">Step 1 of 5 — Understand the 5 Back Vowels</div>
      <h2 style="font-size:1.35rem;font-weight:800;color:#fff;">3 Golden Rules to Never Mix Them Up</h2>
      <p style="font-size:0.88rem;color:var(--text-muted);max-width:680px;">
        Click the words on the ladder below to hear them in British English (RP). Notice how your jaw drops step-by-step from <strong>[uː]</strong> down to <strong>[a:]</strong>.
      </p>
    </div>

    <div class="rule-banner">
      <div class="rule-card">
        <strong>1. Lip Rounding Rule</strong>
        <p><strong>4 are ROUNDED</strong> ([uː], [ʊ], [ɔː], [ɒ]).<br/><strong>ONLY [a:] is UNROUNDED!</strong></p>
      </div>
      <div class="rule-card">
        <strong>2. Quantity (Length) Rule</strong>
        <p>The colon (<code>:</code> / <code>ː</code>) tells you!<br/><strong>Long (3):</strong> [uː], [ɔː], [a:] · <strong>Short (2):</strong> [ʊ], [ɒ]</p>
      </div>
      <div class="rule-card">
        <strong>3. Height Ladder (Top → Bottom)</strong>
        <p><strong>close</strong> [uː] → <strong>half-close</strong> [ʊ] → <strong>open-mid</strong> [ɔː] → <strong>open</strong> [ɒ] &amp; [a:]</p>
      </div>
    </div>

    <div class="ladder-list">
      ${LADDER_LESSONS.map(l => {
        const sp = BACK_VOWEL_SPECS[l.id];
        return `
          <div class="ladder-card">
            <div class="ladder-sym ${l.cls}">${escapeHtml(sp.symbol)}</div>
            <div class="ladder-info">
              <h3>
                <span>${escapeHtml(sp.quality)}</span>
                <span class="ladder-tag">${escapeHtml(sp.quantity)}</span>
                ${sp.rounding === "unrounded" ? `<span class="ladder-tag unrounded-special">ONLY unrounded back vowel!</span>` : ""}
              </h3>
              <p><strong>${escapeHtml(l.heightStep)}:</strong> ${escapeHtml(l.feel)}</p>
              <p style="font-size:0.8rem;color:#cbd5e1;">${escapeHtml(l.spellings)}</p>
              <div class="ladder-words">
                ${l.samples.map(s => `
                  <button type="button" class="word-audio-chip" data-learn-speak="${escapeHtml(s.word)}">
                    🔊 ${escapeHtml(s.word)} <span class="ipa-small">${escapeHtml(s.ipa)}</span>
                  </button>
                `).join("")}
              </div>
            </div>
            <button type="button" class="btn btn-sm" data-learn-speak="${escapeHtml(l.samples[0].word)}">Hear Anchor</button>
          </div>
        `;
      }).join("")}
    </div>

    <div class="exam-actions-bar" style="padding-top:6px;">
      <div style="font-size:0.86rem;color:var(--text-muted);">
        Once the 3 rules make sense, practice just <strong>2 vowels at a time</strong> in Step 2!
      </div>
      <button type="button" class="btn btn-primary" id="goToStep2Btn">Start Step 2: Pair Drills →</button>
    </div>
  `;

  stageEl.querySelectorAll("[data-learn-speak]").forEach(btn => {
    btn.addEventListener("click", () => speakWordGB(btn.dataset.learnSpeak));
  });
  document.getElementById("goToStep2Btn").addEventListener("click", () => {
    sound.playTick();
    switchStep("pairs");
  });
}

function renderPairs() {
  const pr = state.pairs;
  const drill = getActivePairDrill();
  const pickerHtml = `
    <div class="pair-picker-grid">
      ${PAIR_DRILLS.map(d => `
        <button type="button" class="pair-card-btn ${d.id === pr.activeDrillId ? "active" : ""}" data-pair-id="${d.id}">
          <span class="pair-title">
            <span>${escapeHtml(d.title)}</span>
            ${pr.mastered[d.id] ? `<span class="done-badge">✓ Passed</span>` : ""}
          </span>
          <span class="pair-sub">${escapeHtml(d.subtitle)}</span>
        </button>
      `).join("")}
    </div>
  `;

  if (pr.finished) {
    const acc = pr.answered > 0 ? Math.round((pr.correct / pr.answered) * 100) : 0;
    const passed = acc >= 80;
    const nextDrill = PAIR_DRILLS.find(d => !pr.mastered[d.id] && d.id !== drill.id);

    stageEl.innerHTML = `
      ${pickerHtml}
      <div class="summary-panel">
        <div class="prompt-kicker">${escapeHtml(drill.title)} Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">Correct</span><span class="value">${pr.correct} / ${pr.answered}</span></div>
          <div class="stat-chip"><span class="label">Status</span><span class="value" style="color:${passed ? "var(--ok)" : "var(--voiceless)"}">${passed ? "Mastered ✓" : "Keep Practicing"}</span></div>
        </div>
        <p style="color:var(--text-muted);max-width:520px;font-size:0.9rem;">
          ${passed
            ? (nextDrill ? `Great work! Ready for the next pair: <strong>${escapeHtml(nextDrill.title)}</strong>.` : "You've mastered all 3 back-vowel pair groups! Move on to Step 3: Exercise 1.")
            : "Aim for 80%+ before moving on — try one more quick 10-word round!"}
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:6px;">
          <button type="button" class="btn" id="pairReplayBtn">Retry ${escapeHtml(drill.title)}</button>
          ${nextDrill
            ? `<button type="button" class="btn btn-primary" id="pairNextDrillBtn">Next: ${escapeHtml(nextDrill.title)} →</button>`
            : `<button type="button" class="btn btn-primary" id="pairToStep3Btn">Continue to Step 3: Ex 1 →</button>`}
        </div>
      </div>
    `;
    bindPairPickers();
    document.getElementById("pairReplayBtn").addEventListener("click", () => {
      initPairDrill(drill.id);
      sound.playTick();
      render();
    });
    const nextBtn = document.getElementById("pairNextDrillBtn");
    if (nextBtn && nextDrill) {
      nextBtn.addEventListener("click", () => {
        initPairDrill(nextDrill.id);
        sound.playTick();
        render();
      });
    }
    const step3Btn = document.getElementById("pairToStep3Btn");
    if (step3Btn) {
      step3Btn.addEventListener("click", () => {
        sound.playTick();
        switchStep("ex1");
      });
    }
    return;
  }

  const item = pr.target;
  const answered = pr.chosen !== null;
  const wasOk = pr.chosen === item.vowel;
  const gridCls = drill.vowels.length === 2 ? "vowel-choice-grid two-col" : "vowel-choice-grid";
  const gridStyle = drill.vowels.length === 3 ? "grid-template-columns:repeat(3,minmax(0,1fr));max-width:820px;" : "";

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Word</span><span class="value">${pr.index + 1} / ${pr.queue.length}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${pr.streak}</span></div>
        <div class="stat-chip"><span class="label">Accuracy</span><span class="value">${pr.answered > 0 ? `${Math.round((pr.correct / pr.answered) * 100)}%` : "—"}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="pairRestartBtn">Restart Drill</button>
      </div>
    </div>

    ${pickerHtml}

    <div class="prompt-card">
      <div class="prompt-kicker">Step 2 — Focused Pair Drill: ${escapeHtml(drill.title)}</div>
      <p class="exam-instruction">${escapeHtml(drill.tip)}</p>
      <div class="word-hero-row">
        <div class="word-hero">${escapeHtml(item.word)}</div>
        <button type="button" class="speak-btn" id="pairSpeakBtn" title="Hear pronunciation (Space)">🔊 Hear</button>
      </div>
      ${answered ? `
        <div class="contrast-row">
          <span class="contrast-chip ${backClass(item.vowel)}">${escapeHtml(item.word)} ${escapeHtml(item.ipa)}</span>
          ${item.pairWord ? `
            <span style="color:var(--text-dim);font-size:0.85rem;">vs</span>
            <span class="contrast-chip ${backClass(item.pairVowel)}">${escapeHtml(item.pairWord)} ${escapeHtml(item.pairIpa)}</span>
          ` : ""}
        </div>
      ` : ""}
    </div>

    <div class="${gridCls}" style="${gridStyle}">
      ${drill.vowels.map((vw, idx) => {
        const sp = BACK_VOWEL_SPECS[vw];
        let cls = `vowel-btn ${backClass(vw)}-vowel`;
        if (!answered && idx === pr.focusIdx) cls += " kbd-focus";
        else if (answered) {
          if (vw === item.vowel) cls += " correct";
          else if (vw === pr.chosen) cls += " wrong";
        }
        return `
          <button type="button" class="${cls}" data-pair-pick="${escapeHtml(vw)}" ${answered ? "disabled" : ""}>
            <span class="key-badge">${idx + 1}</span>
            <span class="vowel-sym">${escapeHtml(sp.symbol)}</span>
            <span class="vowel-desc">${escapeHtml(sp.quality)} (${escapeHtml(sp.quantity)})</span>
          </button>
        `;
      }).join("")}
    </div>

    ${answered ? `
      <div class="feedback-banner ${wasOk ? "ok" : "bad"}" style="max-width:820px;width:100%;margin:0 auto;">
        <div>
          <strong>${wasOk ? "Nice!" : "Look closely:"}</strong>
          <span class="ipa-inline">${escapeHtml(formatBackAnswer(item))}</span>
          <div style="font-size:0.82rem;opacity:0.88;margin-top:3px;">${escapeHtml(item.tip)}</div>
        </div>
        <button class="btn btn-primary btn-sm" id="pairNextBtn">Next →</button>
      </div>
    ` : ""}
  `;

  bindPairPickers();
  stageEl.querySelectorAll("[data-pair-pick]").forEach(btn => {
    btn.addEventListener("click", () => answerPairDrill(btn.dataset.pairPick));
  });
  document.getElementById("pairSpeakBtn").addEventListener("click", () => speakWordGB(item.word));
  document.getElementById("pairRestartBtn").addEventListener("click", () => {
    initPairDrill(drill.id);
    sound.playTick();
    render();
  });
  const nextBtn = document.getElementById("pairNextBtn");
  if (nextBtn) nextBtn.addEventListener("click", advancePairDrill);
}

function bindPairPickers() {
  stageEl.querySelectorAll("[data-pair-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      sound.playTick();
      initPairDrill(btn.dataset.pairId);
      render();
    });
  });
}

function renderEx1() {
  const e1 = state.ex1;
  const accText = e1.answeredCount > 0 ? `${Math.round((e1.correctCount / e1.answeredCount) * 100)}%` : "—";

  if (e1.finished) {
    const acc = e1.answeredCount > 0 ? Math.round((e1.correctCount / e1.answeredCount) * 100) : 0;
    const missedWords = e1.missedIndices.map(i => BACK_VOWEL_WORDS[i]).filter(Boolean);

    stageEl.innerHTML = `
      <div class="summary-panel">
        <div class="prompt-kicker">Step 3 — Exercise 1 Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${e1.correctCount} / ${e1.answeredCount}</span></div>
          <div class="stat-chip"><span class="label">Score</span><span class="value">${e1.score}</span></div>
          <div class="stat-chip"><span class="label">Missed</span><span class="value">${missedWords.length}</span></div>
        </div>
        ${missedWords.length > 0 ? `
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Review these back vowels:</div>
          <div class="missed-list">
            ${missedWords.map(item => `<div class="missed-item">${escapeHtml(formatBackAnswer(item))}</div>`).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Perfect score! Ready for Step 4: Transcribe.</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `<button class="btn btn-primary" id="ex1DrillMissedBtn">Drill Missed Only (${missedWords.length})</button>` : ""}
          <button class="btn" id="ex1NewRunBtn">New ${e1.mode === "build" ? "5-Word Round" : "20-Word Run"}</button>
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="ex1ToStep4Btn">Go to Step 4: Transcribe →</button>
        </div>
      </div>
    `;
    const drillBtn = document.getElementById("ex1DrillMissedBtn");
    if (drillBtn) {
      drillBtn.addEventListener("click", () => {
        initEx1Session([...e1.missedIndices]);
        sound.playTick();
        render();
      });
    }
    document.getElementById("ex1NewRunBtn").addEventListener("click", () => {
      initEx1Session();
      sound.playTick();
      render();
    });
    document.getElementById("ex1ToStep4Btn").addEventListener("click", () => {
      sound.playTick();
      switchStep("ex2");
    });
    return;
  }

  const item = e1.target;
  const spec = BACK_VOWEL_SPECS[item.vowel];
  const hudHtml = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Word</span><span class="value">${e1.index + 1} / ${e1.totalInDeck}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${e1.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${e1.streak}</span></div>
        <div class="stat-chip"><span class="label">1st-Try Acc</span><span class="value">${accText}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="ex1ModeToggle">
          ${e1.mode === "build" ? "Mode: Guided Build (Switch to Type)" : "Mode: Type Exam (Switch to Build)"}
        </button>
        <button class="btn btn-sm" id="ex1RestartBtn">Restart</button>
      </div>
    </div>
  `;

  if (e1.mode === "build") {
    const allPicked = BUILD_ROWS.every(r => e1[r.key] !== null);
    const actualByRow = {
      selSymbol: spec.id,
      selQuantity: spec.quantity,
      selHeight: spec.height,
      selBackness: spec.backness,
      selRounding: spec.rounding
    };

    const rowStatus = row => {
      if (!e1.checked) return "";
      const ok = e1[row.key] === actualByRow[row.key];
      const expected = row.key === "selSymbol" ? spec.symbol : actualByRow[row.key];
      return ok
        ? `<span class="selector-status ok">✓ Correct</span>`
        : `<span class="selector-status bad">✗ Answer: ${escapeHtml(expected)}</span>`;
    };

    const chipCls = (row, opt) => {
      const cls = ["choice-chip"];
      if (row.isIpa) cls.push("ipa-chip");
      const actual = actualByRow[row.key];
      const selected = e1[row.key];
      if (!e1.checked) {
        if (selected === opt) cls.push("selected");
      } else {
        if (opt === actual) cls.push("correct");
        else if (opt === selected && selected !== actual) cls.push("wrong");
      }
      return cls.join(" ");
    };

    stageEl.innerHTML = `
      ${hudHtml}
      <div class="prompt-card">
        <div class="prompt-kicker">Step 3 — Exercise 1: Symbol, Quality &amp; Quantity (All 5 Back Vowels)</div>
        <p class="exam-instruction">
          Determine the phonetic symbol for the vowel sound in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>car &gt; [a:]: open back unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="ex1SpeakBtn" title="Hear pronunciation (Space)">🔊 Hear</button>
        </div>
      </div>

      ${e1.checked ? `
        <div class="feedback-banner ${e1.buildResult.ok ? "ok" : "bad"}" style="max-width:860px;width:100%;margin:0 auto;">
          <div>
            <strong>${e1.buildResult.ok ? "Exact!" : "Answer:"}</strong>
            <span class="ipa-inline">${escapeHtml(formatBackAnswer(item))}</span>
            <div style="font-size:0.82rem;opacity:0.88;margin-top:3px;">${escapeHtml(item.tip)}</div>
          </div>
          <button class="btn btn-primary btn-sm" id="ex1NextBtn">Next →</button>
        </div>
      ` : ""}

      <div class="vowel-builder">
        ${BUILD_ROWS.map((row, rIdx) => `
          <div class="vbuild-row ${!e1.checked && e1.activeRow === rIdx ? "active-row" : ""}">
            <div class="selector-header">
              <span>${escapeHtml(row.label)}</span>
              ${rowStatus(row)}
            </div>
            <div class="chip-row">
              ${row.options.map(opt => `
                <button
                  type="button"
                  class="${chipCls(row, opt)}"
                  data-b-row="${rIdx}"
                  data-b-key="${row.key}"
                  data-b-val="${escapeHtml(opt)}"
                  ${e1.checked ? "disabled" : ""}
                >${escapeHtml(row.isIpa ? `[${opt}]` : opt)}</button>
              `).join("")}
            </div>
          </div>
        `).join("")}

        <div class="forge-actions">
          <div style="color:var(--text-muted);font-size:0.84rem;">
            ${e1.checked ? "Press <strong>Enter</strong> for next word." : "Use <strong>← / →</strong> to pick and <strong>Tab</strong> to switch rows."}
          </div>
          <button class="btn btn-primary" id="ex1BuildSubmitBtn" ${!e1.checked && !allPicked ? "disabled" : ""}>
            ${e1.checked ? "Next Word →" : "Check Answer"}
          </button>
        </div>
      </div>
    `;

    stageEl.querySelectorAll("[data-b-key]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (state.ex1.checked) return;
        const key = btn.dataset.bKey;
        const val = btn.dataset.bVal;
        const rIdx = Number(btn.dataset.bRow);
        state.ex1[key] = val;
        const nextRow = BUILD_ROWS.findIndex((r, i) => i > rIdx && state.ex1[r.key] === null);
        state.ex1.activeRow = nextRow !== -1 ? nextRow : rIdx;
        sound.playTick();
        render();
      });
    });
    document.getElementById("ex1BuildSubmitBtn").addEventListener("click", submitEx1Build);
    const nextBtn = document.getElementById("ex1NextBtn");
    if (nextBtn) nextBtn.addEventListener("click", advanceEx1Card);
  } else {
    const r = e1.result;
    const hasAttempt = e1.attempts > 0;
    const inputCls = e1.solved ? "typing-input is-ok" : (hasAttempt ? "typing-input is-bad" : "typing-input");

    stageEl.innerHTML = `
      ${hudHtml}
      <div class="prompt-card">
        <span class="no-hint-pill">Step 3 — Type From Memory</span>
        <p class="exam-instruction">
          Determine the phonetic symbol for the vowel sound in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>car &gt; [a:]: open back unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="ex1SpeakBtn" title="Hear pronunciation">🔊 Hear</button>
        </div>
      </div>

      <div class="vbuild-quick-keys">
        <span style="font-size:0.78rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Quick insert:</span>
        ${BACK_VOWELS.map(vw => `
          <button type="button" class="ipa-key vowel-key" style="height:36px;font-size:1rem;" data-ex1-insert="[${escapeHtml(vw)}]: " ${e1.solved ? "disabled" : ""}>[${escapeHtml(vw)}]</button>
        `).join("")}
      </div>

      <form class="typing-form" id="ex1Form" autocomplete="off" style="max-width:820px;">
        <input
          id="ex1Input"
          class="${inputCls}"
          type="text"
          value="${escapeHtml(e1.input)}"
          placeholder="e.g. [uː]: close back rounded long"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          ${e1.solved ? "readonly" : ""}
        />
        <button class="btn btn-primary" type="submit" id="ex1SubmitBtn">
          ${e1.solved ? "Next →" : (e1.attempts > 0 ? "Retry" : "Check")}
        </button>
        ${!e1.solved && e1.attempts > 0 ? `<button class="btn" type="button" id="ex1SkipBtn">Skip →</button>` : ""}
      </form>

      ${hasAttempt ? `
        <div class="feedback-banner ${e1.solved ? "ok" : "bad"}" style="max-width:820px;width:100%;margin:0 auto;">
          <div>
            <strong>${e1.solved ? (e1.attempts === 1 ? "Exact match!" : `Got it on attempt #${e1.attempts}!`) : `Not quite (attempt #${e1.attempts}) — Answer:`}</strong>
            <span class="ipa-inline">${escapeHtml(formatBackAnswer(item))}</span>
            ${!r.noExtra ? `<div style="font-size:0.82rem;margin-top:4px;opacity:0.9;">Check spelling / extra text: "<code>${escapeHtml(r.leftover)}</code>"</div>` : ""}
          </div>
          <div style="font-size:0.82rem;opacity:0.85;">${e1.solved ? "Press <strong>Enter</strong> for next" : "Retype and press <strong>Enter</strong>"}</div>
        </div>

        <div class="typing-breakdown five-col">
          <div class="breakdown-card ${r.symbolOk ? "ok" : "bad"}">
            <span class="bd-label">Symbol ${r.symbolOk ? "✓" : "✗"}</span>
            <span class="bd-val" style="font-family:var(--font-ipa);">${escapeHtml(spec.symbol)}</span>
          </div>
          <div class="breakdown-card ${r.heightOk ? "ok" : "bad"}">
            <span class="bd-label">Height ${r.heightOk ? "✓" : "✗"}</span>
            <span class="bd-val">${escapeHtml(spec.height)}</span>
          </div>
          <div class="breakdown-card ${r.backnessOk ? "ok" : "bad"}">
            <span class="bd-label">Position ${r.backnessOk ? "✓" : "✗"}</span>
            <span class="bd-val">${escapeHtml(spec.backness)}</span>
          </div>
          <div class="breakdown-card ${r.roundingOk ? "ok" : "bad"}">
            <span class="bd-label">Lips ${r.roundingOk ? "✓" : "✗"}</span>
            <span class="bd-val">${escapeHtml(spec.rounding)}</span>
          </div>
          <div class="breakdown-card ${r.quantityOk ? "ok" : "bad"}">
            <span class="bd-label">Quantity ${r.quantityOk ? "✓" : "✗"}</span>
            <span class="bd-val">${escapeHtml(spec.quantity)}</span>
          </div>
        </div>
      ` : ""}
    `;

    const inputEl = document.getElementById("ex1Input");
    if (!e1.solved && inputEl) {
      inputEl.focus();
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      inputEl.addEventListener("input", e => { state.ex1.input = e.target.value; });
    } else if (e1.solved) {
      const btn = document.getElementById("ex1SubmitBtn");
      if (btn) btn.focus();
    }

    stageEl.querySelectorAll("[data-ex1-insert]").forEach(btn => {
      btn.addEventListener("mousedown", e => e.preventDefault());
      btn.addEventListener("click", () => {
        if (!inputEl || state.ex1.solved) return;
        const txt = btn.dataset.ex1Insert;
        const s = inputEl.selectionStart ?? inputEl.value.length;
        const end = inputEl.selectionEnd ?? inputEl.value.length;
        inputEl.value = inputEl.value.slice(0, s) + txt + inputEl.value.slice(end);
        state.ex1.input = inputEl.value;
        inputEl.focus();
        inputEl.setSelectionRange(s + txt.length, s + txt.length);
        sound.playTick();
      });
    });

    document.getElementById("ex1Form").addEventListener("submit", e => {
      e.preventDefault();
      submitEx1Type(inputEl ? inputEl.value : state.ex1.input);
    });
    const skipBtn = document.getElementById("ex1SkipBtn");
    if (skipBtn) skipBtn.addEventListener("click", advanceEx1Card);
  }

  document.getElementById("ex1SpeakBtn").addEventListener("click", () => speakWordGB(item.word));
  document.getElementById("ex1ModeToggle").addEventListener("click", () => {
    state.ex1.mode = state.ex1.mode === "build" ? "type" : "build";
    initEx1Session();
    updateKbdHint();
    sound.playTick();
    render();
  });
  document.getElementById("ex1RestartBtn").addEventListener("click", () => {
    initEx1Session();
    sound.playTick();
    render();
  });
}

function renderEx2() {
  const e2 = state.ex2;
  const accText = e2.answeredCount > 0 ? `${Math.round((e2.correctCount / e2.answeredCount) * 100)}%` : "—";

  if (e2.finished) {
    const acc = e2.answeredCount > 0 ? Math.round((e2.correctCount / e2.answeredCount) * 100) : 0;
    const missedWords = e2.missedIndices.map(i => BACK_TRANSCRIPTION_WORDS[i]).filter(Boolean);

    stageEl.innerHTML = `
      <div class="summary-panel">
        <div class="prompt-kicker">Step 4 — Exercise 2 Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${e2.correctCount} / ${e2.answeredCount}</span></div>
          <div class="stat-chip"><span class="label">Score</span><span class="value">${e2.score}</span></div>
          <div class="stat-chip"><span class="label">Missed</span><span class="value">${missedWords.length}</span></div>
        </div>
        ${missedWords.length > 0 ? `
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Review missed transcriptions:</div>
          <div class="missed-list">
            ${missedWords.map(item => `<div class="missed-item"><strong>${escapeHtml(item.word)}</strong> → [${escapeHtml(item.ipa)}]</div>`).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Flawless back-vowel transcription run! Ready for Step 5: Exam.</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `<button class="btn btn-primary" id="ex2DrillMissedBtn">Drill Missed Only (${missedWords.length})</button>` : ""}
          <button class="btn" id="ex2NewRunBtn">New Random 15-Word Run</button>
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="ex2ToStep5Btn">Go to Step 5: Full Exam →</button>
        </div>
      </div>
    `;
    const drillBtn = document.getElementById("ex2DrillMissedBtn");
    if (drillBtn) {
      drillBtn.addEventListener("click", () => {
        initEx2Session([...e2.missedIndices]);
        sound.playTick();
        render();
      });
    }
    document.getElementById("ex2NewRunBtn").addEventListener("click", () => {
      initEx2Session();
      sound.playTick();
      render();
    });
    document.getElementById("ex2ToStep5Btn").addEventListener("click", () => {
      sound.playTick();
      switchStep("sheet");
    });
    return;
  }

  const item = e2.target;
  const hasAttempt = e2.attempts > 0;
  const inputCls = e2.solved
    ? "typing-input ipa-field is-ok"
    : (hasAttempt ? "typing-input ipa-field is-bad" : "typing-input ipa-field");

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Word</span><span class="value">${e2.index + 1} / ${e2.totalInDeck}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${e2.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${e2.streak}</span></div>
        <div class="stat-chip"><span class="label">1st-Try Acc</span><span class="value">${accText}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="ex2RestartBtn">Restart</button>
      </div>
    </div>

    <div class="prompt-card">
      <div class="prompt-kicker">Step 4 — Exercise 2: Transcribe Back-Vowel Words (RP)</div>
      <p class="exam-instruction">
        Transcribe the word using the on-screen IPA keyboard (back vowels <code>uː</code> <code>ʊ</code> <code>ɔː</code> <code>ɒ</code> <code>a:</code> + consonants). Note: RP drops silent post-vowel <code>r</code> (e.g. <code>car → [ka:]</code>, <code>port → [pɔːt]</code>).
      </p>
      <div class="word-hero-row">
        <div class="word-hero">${escapeHtml(item.word)}</div>
        <button type="button" class="speak-btn" id="ex2SpeakBtn" title="Hear pronunciation">🔊 Hear</button>
      </div>
    </div>

    <form class="typing-form" id="ex2Form" autocomplete="off">
      <div class="ipa-input-wrap">
        <span class="ipa-slash left">[</span>
        <input
          id="ex2Input"
          class="${inputCls}"
          type="text"
          value="${escapeHtml(e2.input)}"
          placeholder="tap IPA keys or type..."
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          ${e2.solved ? "readonly" : ""}
        />
        <span class="ipa-slash right">]</span>
      </div>
      <button class="btn btn-primary" type="submit" id="ex2SubmitBtn">
        ${e2.solved ? "Next →" : (e2.attempts > 0 ? "Retry" : "Check")}
      </button>
      ${!e2.solved && e2.attempts > 0 ? `<button class="btn" type="button" id="ex2SkipBtn">Skip →</button>` : ""}
    </form>

    ${hasAttempt ? `
      <div class="feedback-banner ${e2.solved ? "ok" : "bad"}" style="max-width:720px;width:100%;margin:0 auto;">
        <div>
          <strong>${e2.solved ? (e2.attempts === 1 ? "Spot on!" : `Got it on attempt #${e2.attempts}!`) : `Not quite (attempt #${e2.attempts}) — Answer:`}</strong>
          ${escapeHtml(item.word)} → <span class="ipa-inline">[${escapeHtml(item.ipa)}]</span>
          <div style="font-size:0.82rem;opacity:0.88;margin-top:3px;">${escapeHtml(item.note)}</div>
        </div>
        <div style="font-size:0.82rem;opacity:0.85;">${e2.solved ? "Press <strong>Enter</strong> for next" : "Retype and press <strong>Enter</strong>"}</div>
      </div>
    ` : ""}

    ${buildBackKeyboardHtml(e2.solved, "bex2")}
  `;

  const rightSlot = document.getElementById("bex2KbRightActions");
  if (rightSlot) {
    rightSlot.innerHTML = `
      <button type="button" class="btn btn-primary btn-sm" id="bex2KbSubmitBtn">
        ${e2.solved ? "Next Word →" : (e2.attempts > 0 ? "Retry ✓" : "Check ✓")}
      </button>
    `;
  }

  const inputEl = document.getElementById("ex2Input");
  if (!e2.solved && inputEl) {
    inputEl.focus();
    const len = inputEl.value.length;
    inputEl.setSelectionRange(len, len);
    inputEl.addEventListener("input", e => { state.ex2.input = e.target.value; });
  } else if (e2.solved) {
    const btn = document.getElementById("ex2SubmitBtn");
    if (btn) btn.focus();
  }

  stageEl.querySelectorAll("[data-bex2-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      if (!inputEl || state.ex2.solved) return;
      const txt = btn.dataset.bex2Key;
      const s = inputEl.selectionStart ?? inputEl.value.length;
      const end = inputEl.selectionEnd ?? inputEl.value.length;
      inputEl.value = inputEl.value.slice(0, s) + txt + inputEl.value.slice(end);
      state.ex2.input = inputEl.value;
      inputEl.focus();
      inputEl.setSelectionRange(s + txt.length, s + txt.length);
      sound.playTick();
    });
  });

  const bsBtn = document.getElementById("bex2BsBtn");
  bsBtn.addEventListener("mousedown", e => e.preventDefault());
  bsBtn.addEventListener("click", () => {
    if (!inputEl || state.ex2.solved) return;
    const s = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? inputEl.value.length;
    if (s !== end) {
      inputEl.value = inputEl.value.slice(0, s) + inputEl.value.slice(end);
      inputEl.setSelectionRange(s, s);
    } else if (s > 0) {
      inputEl.value = inputEl.value.slice(0, s - 1) + inputEl.value.slice(end);
      inputEl.setSelectionRange(s - 1, s - 1);
    }
    state.ex2.input = inputEl.value;
    inputEl.focus();
    sound.playTick();
  });

  const clearBtn = document.getElementById("bex2ClearBtn");
  clearBtn.addEventListener("mousedown", e => e.preventDefault());
  clearBtn.addEventListener("click", () => {
    if (!inputEl || state.ex2.solved) return;
    inputEl.value = "";
    state.ex2.input = "";
    inputEl.focus();
    sound.playTick();
  });

  document.getElementById("ex2Form").addEventListener("submit", e => {
    e.preventDefault();
    submitEx2(inputEl ? inputEl.value : state.ex2.input);
  });
  document.getElementById("bex2KbSubmitBtn").addEventListener("click", () => {
    submitEx2(inputEl ? inputEl.value : state.ex2.input);
  });
  const skipBtn = document.getElementById("ex2SkipBtn");
  if (skipBtn) skipBtn.addEventListener("click", advanceEx2Card);
  document.getElementById("ex2SpeakBtn").addEventListener("click", () => speakWordGB(item.word));
  document.getElementById("ex2RestartBtn").addEventListener("click", () => {
    initEx2Session();
    sound.playTick();
    render();
  });
}

function renderSheet() {
  const sh = state.sheet;
  const ex1Ok = sh.submitted ? sh.ex1.filter(e => e.result && e.result.ok).length : 0;
  const ex2Ok = sh.submitted ? sh.ex2.filter(e => e.result && e.result.ok).length : 0;
  const totalOk = ex1Ok + ex2Ok;
  const pct = sh.submitted ? Math.round((totalOk / 10) * 100) : null;

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Exam Sheet</span><span class="value">#${sh.paperNum}</span></div>
        <div class="stat-chip"><span class="label">Questions</span><span class="value">5 + 5 (10 Total)</span></div>
        ${sh.submitted ? `<div class="stat-chip streak"><span class="label">Score</span><span class="value">${totalOk} / 10 (${pct}%)</span></div>` : ""}
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="bshNewBtn">New Exam Sheet</button>
      </div>
    </div>

    ${sh.submitted ? `
      <div class="exam-score-bar">
        <div>
          <div class="prompt-kicker">Step 5 — Back Vowels Exam Graded</div>
          <div class="exam-score-big">${totalOk} / 10 &nbsp;(${pct}%)</div>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-top:2px;">
            Exercise 1 (Quality &amp; Quantity): <strong>${ex1Ok} / 5</strong> &nbsp;•&nbsp;
            Exercise 2 (Transcription): <strong>${ex2Ok} / 5</strong>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${totalOk < 10 ? `<button class="btn btn-sm" id="bshRecheckTopBtn">Re-check Edited Answers</button>` : ""}
          <button class="btn btn-primary btn-sm" id="bshNextTopBtn">New Sheet →</button>
        </div>
      </div>
    ` : ""}

    <form class="exam-sheet" id="bshForm" autocomplete="off">
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 1</span>
            Determine the phonetic symbol for the vowel sound in the word below and state its quality and quantity.
          </h2>
          <p class="exam-instruction">
            e.g. <code>car &gt; [a:]: open back unrounded (long)</code> — covers all 5 back vowels.
          </p>
        </div>

        <div class="vbuild-quick-keys" style="justify-content:flex-start;">
          <span style="font-size:0.74rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Insert vowel:</span>
          ${BACK_VOWELS.map(vw => `
            <button type="button" class="ipa-key vowel-key" style="height:34px;min-width:42px;font-size:0.96rem;" data-bsh1-insert="[${escapeHtml(vw)}]: ">[${escapeHtml(vw)}]</button>
          `).join("")}
        </div>

        <div class="exam-item-list">
          ${sh.ex1.map((entry, idx) => {
            const r = entry.result;
            const itemCls = sh.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = sh.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-item-row">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${idx + 1}.</span>
                    <span>${escapeHtml(entry.item.word)}</span>
                    <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.78rem;" data-bsh-speak="${escapeHtml(entry.item.word)}" title="Hear">🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-bsh-ex1="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="[symbol]: height back rounded/unrounded long/short..."
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${sh.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${sh.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      <span class="ipa-inline">${escapeHtml(formatBackAnswer(entry.item))}</span>
                    </div>
                    <div class="exam-mini-pills">
                      <span class="mini-pill ${r.symbolOk ? "ok" : "bad"}">Symbol ${r.symbolOk ? "✓" : "✗"}</span>
                      <span class="mini-pill ${r.heightOk ? "ok" : "bad"}">Height ${r.heightOk ? "✓" : "✗"}</span>
                      <span class="mini-pill ${r.backnessOk ? "ok" : "bad"}">Pos ${r.backnessOk ? "✓" : "✗"}</span>
                      <span class="mini-pill ${r.roundingOk ? "ok" : "bad"}">Lips ${r.roundingOk ? "✓" : "✗"}</span>
                      <span class="mini-pill ${r.quantityOk ? "ok" : "bad"}">Qty ${r.quantityOk ? "✓" : "✗"}</span>
                    </div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 2</span>
            Transcribe words with back vowels (RP)
          </h2>
          <p class="exam-instruction">
            Click a box below and use the on-screen IPA keyboard. e.g. <code>fool → [fuːl]</code>, <code>car → [ka:]</code>
          </p>
        </div>

        <div class="exam-item-list">
          ${sh.ex2.map((entry, idx) => {
            const r = entry.result;
            const itemCls = sh.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = sh.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-item-row">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${idx + 1}.</span>
                    <span>${escapeHtml(entry.item.word)}</span>
                    <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.78rem;" data-bsh-speak="${escapeHtml(entry.item.word)}" title="Hear">🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-bsh-ex2="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="[IPA transcription...]"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${sh.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${sh.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      ${escapeHtml(entry.item.word)} → <span class="ipa-inline">[${escapeHtml(entry.item.ipa)}]</span>
                      <span style="opacity:0.85;margin-left:6px;">(${escapeHtml(entry.item.note)})</span>
                    </div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>

        ${buildBackKeyboardHtml(false, "bsh2")}
      </section>

      <div class="exam-actions-bar">
        <div style="font-size:0.84rem;color:var(--text-muted);">
          ${sh.submitted
            ? (totalOk === 10 ? "Perfect 10/10! Back vowels mastered!" : "Fix any red answers and click <strong>Re-check Sheet</strong>.")
            : "Complete all 10 items, then click <strong>Submit Exam Sheet</strong>."}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn" id="bshResetBottomBtn">New Exam Sheet</button>
          <button type="submit" class="btn btn-primary" id="bshSubmitBtn">
            ${sh.submitted ? "Re-check Sheet ✓" : "Submit Exam Sheet ✓"}
          </button>
        </div>
      </div>
    </form>
  `;

  const ex1Inputs = Array.from(stageEl.querySelectorAll("[data-bsh-ex1]"));
  const ex2Inputs = Array.from(stageEl.querySelectorAll("[data-bsh-ex2]"));

  ex1Inputs.forEach(inp => {
    const idx = Number(inp.dataset.bshEx1);
    inp.addEventListener("focus", () => { state.sheet.lastEx1Focus = idx; });
    inp.addEventListener("input", e => { state.sheet.ex1[idx].answer = e.target.value; });
  });

  ex2Inputs.forEach(inp => {
    const idx = Number(inp.dataset.bshEx2);
    inp.addEventListener("focus", () => { state.sheet.lastEx2Focus = idx; });
    inp.addEventListener("input", e => { state.sheet.ex2[idx].answer = e.target.value; });
  });

  stageEl.querySelectorAll("[data-bsh1-insert]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = ex1Inputs[state.sheet.lastEx1Focus] || ex1Inputs.find(el => !el.readOnly);
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.bshEx1);
      const txt = btn.dataset.bsh1Insert;
      const s = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      target.value = target.value.slice(0, s) + txt + target.value.slice(end);
      state.sheet.ex1[idx].answer = target.value;
      target.focus();
      target.setSelectionRange(s + txt.length, s + txt.length);
      sound.playTick();
    });
  });

  const getActiveEx2 = () => ex2Inputs[state.sheet.lastEx2Focus] || ex2Inputs.find(el => !el.readOnly);

  stageEl.querySelectorAll("[data-bsh2-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = getActiveEx2();
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.bshEx2);
      const txt = btn.dataset.bsh2Key;
      const s = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      target.value = target.value.slice(0, s) + txt + target.value.slice(end);
      state.sheet.ex2[idx].answer = target.value;
      target.focus();
      target.setSelectionRange(s + txt.length, s + txt.length);
      sound.playTick();
    });
  });

  const bsBtn = document.getElementById("bsh2BsBtn");
  bsBtn.addEventListener("mousedown", e => e.preventDefault());
  bsBtn.addEventListener("click", () => {
    const target = getActiveEx2();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.bshEx2);
    const s = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    if (s !== end) {
      target.value = target.value.slice(0, s) + target.value.slice(end);
      target.setSelectionRange(s, s);
    } else if (s > 0) {
      target.value = target.value.slice(0, s - 1) + target.value.slice(end);
      target.setSelectionRange(s - 1, s - 1);
    }
    state.sheet.ex2[idx].answer = target.value;
    target.focus();
    sound.playTick();
  });

  const clearBtn = document.getElementById("bsh2ClearBtn");
  clearBtn.addEventListener("mousedown", e => e.preventDefault());
  clearBtn.addEventListener("click", () => {
    const target = getActiveEx2();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.bshEx2);
    target.value = "";
    state.sheet.ex2[idx].answer = "";
    target.focus();
    sound.playTick();
  });

  stageEl.querySelectorAll("[data-bsh-speak]").forEach(btn => {
    btn.addEventListener("click", () => speakWordGB(btn.dataset.bshSpeak));
  });

  document.getElementById("bshForm").addEventListener("submit", e => {
    e.preventDefault();
    submitSheet();
  });

  const freshSheet = () => {
    initSheet(false);
    sound.playTick();
    render();
  };
  document.getElementById("bshNewBtn").addEventListener("click", freshSheet);
  document.getElementById("bshResetBottomBtn").addEventListener("click", freshSheet);
  const topNext = document.getElementById("bshNextTopBtn");
  if (topNext) topNext.addEventListener("click", freshSheet);
  const topRecheck = document.getElementById("bshRecheckTopBtn");
  if (topRecheck) topRecheck.addEventListener("click", submitSheet);
}

// ---------- Step Navigation & Shortcuts ----------
function updateKbdHint() {
  if (state.step === "learn") {
    kbdHintEl.textContent = "Step 1: Click words to hear RP pronunciation, then click Start Step 2";
  } else if (state.step === "pairs") {
    kbdHintEl.textContent = "Step 2: ← / → / Tab select • Enter confirm & next • 1–3 instant • Space hear";
  } else if (state.step === "ex1") {
    kbdHintEl.textContent = state.ex1.mode === "build"
      ? "Step 3 (Build): ← / → pick • Tab / ↓ next row • Enter check & next • Space hear"
      : "Step 3 (Type): Type [symbol]: height back rounded/unrounded long/short • Enter check / next";
  } else if (state.step === "ex2") {
    kbdHintEl.textContent = "Step 4: Tap IPA keys or type • Enter check / next";
  } else {
    kbdHintEl.textContent = "Step 5: Tab between answers • Submit Exam Sheet to grade all 10";
  }
}

function switchStep(newStep) {
  state.step = newStep;
  stepTabs.forEach(btn => {
    const active = btn.dataset.bvStep === newStep;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  if (newStep === "pairs" && !state.pairs.target && !state.pairs.finished) initPairDrill();
  if (newStep === "ex1" && !state.ex1.target && !state.ex1.finished) initEx1Session();
  if (newStep === "ex2" && !state.ex2.target && !state.ex2.finished) initEx2Session();
  if (newStep === "sheet" && state.sheet.ex1.length === 0) initSheet(true);
  updateKbdHint();
  render();
}

function render() {
  if (state.step === "learn") renderLearn();
  else if (state.step === "pairs") renderPairs();
  else if (state.step === "ex1") renderEx1();
  else if (state.step === "ex2") renderEx2();
  else renderSheet();
}

stepTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    sound.playTick();
    switchStep(tab.dataset.bvStep);
  });
});

refToggleBtn.addEventListener("click", () => {
  state.showRef = !state.showRef;
  refDrawerEl.hidden = !state.showRef;
  refLabelEl.textContent = state.showRef ? "SHOW" : "HIDE";
  refToggleBtn.classList.toggle("off", !state.showRef);
  sound.playTick();
});

muteBtn.addEventListener("click", () => {
  sound.toggleMute();
  muteBtn.textContent = sound.muted ? "🔇" : "🔊";
});

window.addEventListener("keydown", e => {
  if (state.step === "ex1" && state.ex1.mode === "type" && state.ex1.solved && !state.ex1.finished && e.key === "Enter") {
    if (e.target && e.target.id !== "ex1SubmitBtn") {
      e.preventDefault();
      advanceEx1Card();
    }
    return;
  }

  if (state.step === "ex2" && state.ex2.solved && !state.ex2.finished && e.key === "Enter") {
    if (e.target && e.target.id !== "ex2SubmitBtn" && e.target.id !== "bex2KbSubmitBtn") {
      e.preventDefault();
      advanceEx2Card();
    }
    return;
  }

  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

  if (state.step === "pairs" && !state.pairs.finished) {
    const pr = state.pairs;
    const drill = getActivePairDrill();
    const count = drill.vowels.length;
    if (pr.chosen === null) {
      if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
        e.preventDefault();
        pr.focusIdx = (pr.focusIdx + 1) % count;
        sound.playTick();
        render();
      } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
        e.preventDefault();
        pr.focusIdx = (pr.focusIdx - 1 + count) % count;
        sound.playTick();
        render();
      } else if (e.key === "Enter") {
        e.preventDefault();
        answerPairDrill(drill.vowels[pr.focusIdx] || drill.vowels[0]);
      } else if (["1", "2", "3"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (drill.vowels[idx]) answerPairDrill(drill.vowels[idx]);
      } else if (e.key === " " && pr.target) {
        e.preventDefault();
        speakWordGB(pr.target.word);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      advancePairDrill();
    } else if (e.key === " " && pr.target) {
      e.preventDefault();
      speakWordGB(pr.target.word);
    }
    return;
  }

  if (state.step === "ex1" && state.ex1.mode === "build" && !state.ex1.finished) {
    const e1 = state.ex1;
    if (!e1.checked) {
      const row = BUILD_ROWS[e1.activeRow] || BUILD_ROWS[0];
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const cur = row.options.indexOf(e1[row.key]);
        const d = e.key === "ArrowRight" ? 1 : -1;
        const next = cur === -1 ? (d > 0 ? 0 : row.options.length - 1) : (cur + d + row.options.length) % row.options.length;
        e1[row.key] = row.options[next];
        sound.playTick();
        render();
      } else if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const dir = (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) ? -1 : 1;
        e1.activeRow = (e1.activeRow + dir + BUILD_ROWS.length) % BUILD_ROWS.length;
        sound.playTick();
        render();
      } else if (e.key === "Enter") {
        e.preventDefault();
        submitEx1Build();
      } else if (e.key === " " && e1.target) {
        e.preventDefault();
        speakWordGB(e1.target.word);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      advanceEx1Card();
    } else if (e.key === " " && e1.target) {
      e.preventDefault();
      speakWordGB(e1.target.word);
    }
  }
});

// Boot
muteBtn.textContent = sound.muted ? "🔇" : "🔊";
updateKbdHint();
render();
})();
