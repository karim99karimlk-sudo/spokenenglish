(() => {
const {
  PHONEME_BY_ID,
  IPA_KEYBOARD,
  formatDescription,
  shuffle
} = window.PhonemeData;
const sound = window.PhonemeAudio;

const CENTRAL_VOWELS = ["ɜː", "ə", "ʌ"];
const VOWEL_QUANTITIES = ["long", "short"];
const VOWEL_HEIGHTS = ["close", "half-close", "mid", "open-mid", "open"];
const VOWEL_BACKNESSES = ["front", "central", "back"];
const VOWEL_ROUNDINGS = ["unrounded", "rounded"];

const CENTRAL_VOWEL_SPECS = {
  "ɜː": {
    id: "ɜː",
    symbol: "[ɜː]",
    quality: "mid central unrounded",
    quantity: "long",
    height: "mid",
    heightAccepted: ["mid", "open-mid", "half-open"],
    backness: "central",
    rounding: "unrounded"
  },
  "ə": {
    id: "ə",
    symbol: "[ə]",
    quality: "mid central unrounded",
    quantity: "short",
    height: "mid",
    heightAccepted: ["mid", "half-close", "open-mid"],
    backness: "central",
    rounding: "unrounded"
  },
  "ʌ": {
    id: "ʌ",
    symbol: "[ʌ]",
    quality: "open-mid central unrounded",
    quantity: "short",
    height: "open-mid",
    heightAccepted: ["open-mid", "half-open", "open", "mid"],
    backness: "central",
    rounding: "unrounded"
  }
};

const BUILD_ROWS = [
  { key: "selSymbol", label: "1. Phonetic Symbol", options: CENTRAL_VOWELS, isIpa: true },
  { key: "selQuantity", label: "2. Quantity (Length)", options: VOWEL_QUANTITIES, isIpa: false },
  { key: "selHeight", label: "3. Quality — Tongue Height", options: VOWEL_HEIGHTS, isIpa: false },
  { key: "selBackness", label: "4. Quality — Tongue Position", options: VOWEL_BACKNESSES, isIpa: false },
  { key: "selRounding", label: "5. Quality — Lip Rounding", options: VOWEL_ROUNDINGS, isIpa: false }
];

// Step 1 Lesson Guide
const LADDER_LESSONS = [
  {
    id: "ɜː",
    cls: "long",
    heightStep: "1. Mid Central — STRESSED & LONG",
    feel: "Relaxed flat tongue in the center of your mouth, unrounded lips, held LONG. Always appears in a stressed syllable.",
    spellings: "Common spellings (RP drops the 'r'): er (her, fern), ir (bird, girl), ur (nurse, turn), ear (learn, earth), wor (word, work).",
    samples: [
      { word: "bird", ipa: "[bɜːd]" },
      { word: "nurse", ipa: "[nɜːs]" },
      { word: "girl", ipa: "[gɜːl]" },
      { word: "word", ipa: "[wɜːd]" },
      { word: "learn", ipa: "[lɜːn]" }
    ]
  },
  {
    id: "ə",
    cls: "schwa",
    heightStep: "2. Mid Central — UNSTRESSED & SHORT (Schwa)",
    feel: "The most common vowel in English! Very quick, weak, relaxed sound in an unstressed syllable — never stressed.",
    spellings: "Common spellings: initial a (about, ago), final -er/-or/-ar (teacher, doctor), weak vowels in unstressed syllables (sofa, banana, support).",
    samples: [
      { word: "about", ipa: "[əbaʊt]" },
      { word: "ago", ipa: "[əgəʊ]" },
      { word: "sofa", ipa: "[səʊfə]" },
      { word: "teacher", ipa: "[tiːtʃə]" },
      { word: "banana", ipa: "[bənaːnə]" }
    ]
  },
  {
    id: "ʌ",
    cls: "wedge",
    heightStep: "3. Open-Mid Central — STRESSED & SHORT (Wedge / Strut)",
    feel: "Jaw slightly more open than [ə], quick sharp SHORT beat, unrounded lips. Almost always in a stressed syllable.",
    spellings: "Common spellings: u (cup, bus, sun, jump), o traps (love, come, some, mother, money, son), ou traps (touch, young, rough, country).",
    samples: [
      { word: "cup", ipa: "[kʌp]" },
      { word: "bus", ipa: "[bʌs]" },
      { word: "love", ipa: "[lʌv]" },
      { word: "touch", ipa: "[tʌtʃ]" },
      { word: "sun", ipa: "[sʌn]" }
    ]
  }
];

// Step 2 Guided Pair Drills
const PAIR_DRILLS = [
  {
    id: "long_schwa",
    title: "[ɜː] vs [ə]",
    subtitle: "Same Quality — Long Stressed vs Short Unstressed",
    tip: "Ask: Is the vowel STRESSED & LONG (bird, nurse, her, work) → [ɜː], or WEAK & UNSTRESSED (about, sofa, teacher) → [ə]?",
    vowels: ["ɜː", "ə"],
    count: 10
  },
  {
    id: "schwa_wedge",
    title: "[ə] vs [ʌ]",
    subtitle: "Both Short — Unstressed [ə] vs Stressed [ʌ]",
    tip: "Both are short and unrounded! If the syllable is stressed (cup, love, touch, bus) → [ʌ]. If it's weak/unstressed (about, ago, zebra) → [ə].",
    vowels: ["ə", "ʌ"],
    count: 10
  },
  {
    id: "all_three",
    title: "[ɜː] vs [ə] vs [ʌ]",
    subtitle: "Mix All 3 Central Vowels",
    tip: "Check 2 things: (1) Long with silent 'r' → [ɜː]. (2) Short unstressed → [ə]. (3) Short stressed → [ʌ].",
    vowels: ["ɜː", "ə", "ʌ"],
    count: 12
  }
];

// Word bank for Step 2 (Pairs), Step 3 (Ex 1), and Step 5 (Exam Ex 1)
const CENTRAL_VOWEL_WORDS = [
  // [ɜː] (12)
  { word: "bird", ipa: "[bɜːd]", vowel: "ɜː", tip: "RP 'ir' in a stressed syllable is long [ɜː] (silent 'r').", pairWord: "bud", pairVowel: "ʌ", pairIpa: "[bʌd]" },
  { word: "nurse", ipa: "[nɜːs]", vowel: "ɜː", tip: "RP 'ur' is long mid central [ɜː]." },
  { word: "girl", ipa: "[gɜːl]", vowel: "ɜː", tip: "RP 'ir' is long [ɜː] (no /r/ sound)." },
  { word: "turn", ipa: "[tɜːn]", vowel: "ɜː", tip: "RP 'ur' is long [ɜː] (silent 'r')." },
  { word: "her", ipa: "[hɜː]", vowel: "ɜː", tip: "Stressed 'er' in RP is long [ɜː]." },
  { word: "word", ipa: "[wɜːd]", vowel: "ɜː", tip: "Trap: 'wor' is pronounced with long [ɜː], not [ɔː]." },
  { word: "work", ipa: "[wɜːk]", vowel: "ɜː", tip: "Trap: 'wor' = [wɜː] in RP." },
  { word: "learn", ipa: "[lɜːn]", vowel: "ɜː", tip: "Trap: 'ear' in 'learn' is long [ɜː]." },
  { word: "earth", ipa: "[ɜːθ]", vowel: "ɜː", tip: "Initial 'ear' in 'earth' is long [ɜː]." },
  { word: "shirt", ipa: "[ʃɜːt]", vowel: "ɜː", tip: "RP 'ir' is long [ɜː].", pairWord: "shut", pairVowel: "ʌ", pairIpa: "[ʃʌt]" },
  { word: "fern", ipa: "[fɜːn]", vowel: "ɜː", tip: "RP 'er' in a stressed syllable is long [ɜː]." },
  { word: "hurt", ipa: "[hɜːt]", vowel: "ɜː", tip: "RP 'ur' is long [ɜː].", pairWord: "hut", pairVowel: "ʌ", pairIpa: "[hʌt]" },

  // [ə] (12) — highlighted target syllable in unstressed position
  { word: "about", ipa: "[əbaʊt]", vowel: "ə", tip: "Initial unstressed 'a-' is always schwa [ə]." },
  { word: "ago", ipa: "[əgəʊ]", vowel: "ə", tip: "Unstressed first syllable 'a-' is schwa [ə]." },
  { word: "sofa", ipa: "[səʊfə]", vowel: "ə", tip: "Final unstressed '-a' is schwa [ə]." },
  { word: "teacher", ipa: "[tiːtʃə]", vowel: "ə", tip: "Final unstressed '-er' in RP is schwa [ə]." },
  { word: "doctor", ipa: "[dɒktə]", vowel: "ə", tip: "Final unstressed '-or' in RP is schwa [ə]." },
  { word: "banana", ipa: "[bənaːnə]", vowel: "ə", tip: "Both unstressed 'a' vowels are schwa [ə]." },
  { word: "ahead", ipa: "[əhed]", vowel: "ə", tip: "Unstressed initial 'a-' is schwa [ə]." },
  { word: "across", ipa: "[əkrɒs]", vowel: "ə", tip: "Unstressed initial 'a-' is schwa [ə]." },
  { word: "sister", ipa: "[sɪstə]", vowel: "ə", tip: "Final unstressed '-er' in RP is schwa [ə]." },
  { word: "zebra", ipa: "[ziːbrə]", vowel: "ə", tip: "Final unstressed '-a' is schwa [ə]." },
  { word: "apart", ipa: "[əpaːt]", vowel: "ə", tip: "Unstressed initial 'a-' is schwa [ə]." },
  { word: "father", ipa: "[faːðə]", vowel: "ə", tip: "Final unstressed '-er' in RP is schwa [ə]." },

  // [ʌ] (12)
  { word: "cup", ipa: "[kʌp]", vowel: "ʌ", tip: "Stressed 'u' in a closed syllable is short [ʌ]." },
  { word: "bus", ipa: "[bʌs]", vowel: "ʌ", tip: "Stressed 'u' is short open-mid central [ʌ]." },
  { word: "sun", ipa: "[sʌn]", vowel: "ʌ", tip: "Stressed 'u' is short [ʌ]." },
  { word: "cut", ipa: "[kʌt]", vowel: "ʌ", tip: "Stressed 'u' is short [ʌ]." },
  { word: "hut", ipa: "[hʌt]", vowel: "ʌ", tip: "Stressed 'u' is short [ʌ].", pairWord: "hurt", pairVowel: "ɜː", pairIpa: "[hɜːt]" },
  { word: "bud", ipa: "[bʌd]", vowel: "ʌ", tip: "Stressed 'u' is short [ʌ].", pairWord: "bird", pairVowel: "ɜː", pairIpa: "[bɜːd]" },
  { word: "shut", ipa: "[ʃʌt]", vowel: "ʌ", tip: "Stressed 'u' is short [ʌ].", pairWord: "shirt", pairVowel: "ɜː", pairIpa: "[ʃɜːt]" },
  { word: "love", ipa: "[lʌv]", vowel: "ʌ", tip: "Trap: 'o' in 'love' is short [ʌ]." },
  { word: "come", ipa: "[kʌm]", vowel: "ʌ", tip: "Trap: 'o' in 'come' is short [ʌ]." },
  { word: "some", ipa: "[sʌm]", vowel: "ʌ", tip: "Trap: 'o' in 'some' is short [ʌ]." },
  { word: "touch", ipa: "[tʌtʃ]", vowel: "ʌ", tip: "Trap: 'ou' in 'touch' is short [ʌ]." },
  { word: "blood", ipa: "[blʌd]", vowel: "ʌ", tip: "Trap: 'oo' in 'blood' is short [ʌ]!" }
];

// Transcription bank for Step 4 (Ex 2) and Step 5 (Exam Ex 2)
// Uses ONLY the 25 learned consonants + front/back/central monophthongs
const CENTRAL_TRANSCRIPTION_WORDS = [
  // [ɜː] (15)
  { word: "bird", ipa: "bɜːd", vowel: "ɜː", note: "RP non-rhotic: [b] + long [ɜː] + [d]" },
  { word: "nurse", ipa: "nɜːs", vowel: "ɜː", note: "RP non-rhotic: [n] + long [ɜː] + [s]" },
  { word: "girl", ipa: "gɜːl", vowel: "ɜː", note: "RP non-rhotic: [g] + long [ɜː] + [l]" },
  { word: "turn", ipa: "tɜːn", vowel: "ɜː", note: "RP non-rhotic: [t] + long [ɜː] + [n]" },
  { word: "her", ipa: "hɜː", vowel: "ɜː", note: "RP non-rhotic: [h] + long [ɜː]" },
  { word: "word", ipa: "wɜːd", vowel: "ɜː", note: "Trap: 'wor' = [wɜː]" },
  { word: "work", ipa: "wɜːk", vowel: "ɜː", note: "Trap: 'wor' = [wɜː] + [k]" },
  { word: "learn", ipa: "lɜːn", vowel: "ɜː", note: "Trap: 'ear' = [ɜː]" },
  { word: "earth", ipa: "ɜːθ", vowel: "ɜː", note: "Long [ɜː] + interdental [θ]" },
  { word: "shirt", ipa: "ʃɜːt", vowel: "ɜː", note: "Palato-alveolar [ʃ] + long [ɜː] + [t]" },
  { word: "fern", ipa: "fɜːn", vowel: "ɜː", note: "[f] + long [ɜː] + [n]" },
  { word: "hurt", ipa: "hɜːt", vowel: "ɜː", note: "[h] + long [ɜː] + [t]" },
  { word: "burn", ipa: "bɜːn", vowel: "ɜː", note: "[b] + long [ɜː] + [n]" },
  { word: "fur", ipa: "fɜː", vowel: "ɜː", note: "RP non-rhotic: [f] + long [ɜː]" },
  { word: "church", ipa: "tʃɜːtʃ", vowel: "ɜː", note: "Affricate [tʃ] + long [ɜː] + [tʃ]" },

  // [ə] (15)
  { word: "teacher", ipa: "tiːtʃə", vowel: "ə", note: "[tiːtʃ] + unstressed '-er' [ə]" },
  { word: "doctor", ipa: "dɒktə", vowel: "ə", note: "[dɒkt] + unstressed '-or' [ə]" },
  { word: "father", ipa: "faːðə", vowel: "ə", note: "[faːð] + unstressed '-er' [ə]" },
  { word: "mother", ipa: "mʌðə", vowel: "ə", note: "Stressed [ʌ] + unstressed [ə]" },
  { word: "brother", ipa: "brʌðə", vowel: "ə", note: "Stressed [ʌ] + unstressed [ə]" },
  { word: "ahead", ipa: "əhed", vowel: "ə", note: "Unstressed [ə] + [hed]" },
  { word: "across", ipa: "əkrɒs", vowel: "ə", note: "Unstressed [ə] + [krɒs]" },
  { word: "apart", ipa: "əpaːt", vowel: "ə", note: "Unstressed [ə] + [paːt]" },
  { word: "banana", ipa: "bənaːnə", vowel: "ə", note: "[b] + [ə] + [naːn] + [ə]" },
  { word: "zebra", ipa: "ziːbrə", vowel: "ə", note: "[ziːbr] + unstressed [ə]" },
  { word: "better", ipa: "betə", vowel: "ə", note: "[bet] + unstressed [ə]" },
  { word: "sister", ipa: "sistə", vowel: "ə", note: "[sist] + unstressed [ə]" },
  { word: "water", ipa: "wɔːtə", vowel: "ə", note: "[wɔːt] + unstressed [ə]" },
  { word: "ever", ipa: "evə", vowel: "ə", note: "[ev] + unstressed [ə]" },
  { word: "letter", ipa: "letə", vowel: "ə", note: "[let] + unstressed [ə]" },

  // [ʌ] (15)
  { word: "cup", ipa: "kʌp", vowel: "ʌ", note: "[k] + short stressed [ʌ] + [p]" },
  { word: "bus", ipa: "bʌs", vowel: "ʌ", note: "[b] + short stressed [ʌ] + [s]" },
  { word: "sun", ipa: "sʌn", vowel: "ʌ", note: "[s] + short stressed [ʌ] + [n]" },
  { word: "cut", ipa: "kʌt", vowel: "ʌ", note: "[k] + short stressed [ʌ] + [t]" },
  { word: "hut", ipa: "hʌt", vowel: "ʌ", note: "[h] + short stressed [ʌ] + [t]" },
  { word: "bud", ipa: "bʌd", vowel: "ʌ", note: "[b] + short stressed [ʌ] + [d]" },
  { word: "shut", ipa: "ʃʌt", vowel: "ʌ", note: "Palato-alveolar [ʃ] + short [ʌ] + [t]" },
  { word: "love", ipa: "lʌv", vowel: "ʌ", note: "Trap: 'o' in 'love' is [ʌ]" },
  { word: "come", ipa: "kʌm", vowel: "ʌ", note: "Trap: 'o' in 'come' is [ʌ]" },
  { word: "some", ipa: "sʌm", vowel: "ʌ", note: "Trap: 'o' in 'some' is [ʌ]" },
  { word: "touch", ipa: "tʌtʃ", vowel: "ʌ", note: "Trap: 'ou' = [ʌ] + affricate [tʃ]" },
  { word: "blood", ipa: "blʌd", vowel: "ʌ", note: "Trap: 'oo' in 'blood' is [ʌ]" },
  { word: "luck", ipa: "lʌk", vowel: "ʌ", note: "[l] + short [ʌ] + [k]" },
  { word: "run", ipa: "rʌn", vowel: "ʌ", note: "[r] + short [ʌ] + [n]" },
  { word: "jump", ipa: "dʒʌmp", vowel: "ʌ", note: "Voiced affricate [dʒ] + [ʌ] + [mp]" }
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

function centralClass(v) {
  if (v === "ɜː") return "long";
  if (v === "ə") return "schwa";
  return "wedge";
}

function formatCentralAnswer(item) {
  const sp = CENTRAL_VOWEL_SPECS[item.vowel];
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

// ---------- Graders ----------
function gradeEx1Typed(rawInput, item) {
  const spec = CENTRAL_VOWEL_SPECS[item.vowel];
  let working = String(rawInput || "")
    .toLowerCase()
    .replace(/[>→=]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const wordRegex = new RegExp(`^${item.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b\\s*`, "i");
  working = working.replace(wordRegex, "").trim();

  let foundSymbol = null;
  const symPatterns = [
    { id: "ɜː", regex: /(?:\[|\/)?(?:ɜ|3)(?:ː|:)(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "ə", regex: /(?:\[|\/)?ə(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "ʌ", regex: /(?:\[|\/)?ʌ(?:\]|\/)?(?=\s|:|,|$)/i }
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
    .replace(/\b(vowel|stressed|unstressed|weak|tense|lax|schwa|wedge)\b/gi, "")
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

function normalizeCentralIpa(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[\s/[\]().,ˈˌ͜͡-]+/g, "")
    .replace(/:/g, "ː")
    .replace(/ɡ/g, "g")
    .replace(/ɹ/g, "r")
    .replace(/ɪ/g, "i")
    .replace(/ɛ/g, "e")
    .replace(/ɑː/g, "aː")
    .trim();
}

function gradeCentralTranscription(rawInput, item) {
  const norm = normalizeCentralIpa(rawInput);
  const targetNorm = normalizeCentralIpa(item.ipa);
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
    activeDrillId: "long_schwa",
    mastered: {},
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
    mode: "build",
    queue: [],
    totalInDeck: 0,
    index: 0,
    target: null,
    input: "",
    attempts: 0,
    solved: false,
    result: null,
    selSymbol: null,
    selQuantity: null,
    selHeight: null,
    selBackness: null,
    selRounding: null,
    activeRow: 0,
    checked: false,
    buildResult: null,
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
const stageEl = document.getElementById("cvStage");
const kbdHintEl = document.getElementById("cvKbdHint");
const refToggleBtn = document.getElementById("cvRefToggleBtn");
const refLabelEl = document.getElementById("cvRefLabel");
const refDrawerEl = document.getElementById("cvRefDrawer");
const muteBtn = document.getElementById("cvMuteBtn");
const stepTabs = Array.from(document.querySelectorAll("[data-cv-step]"));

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
    const matching = CENTRAL_VOWEL_WORDS.filter(w => w.vowel === vw);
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
  } else {
    const perVowel = e1.mode === "build" ? 1 : 4; // 3 in build (1 each), 12 in type (4 each)
    const picked = CENTRAL_VOWELS.flatMap(vw => {
      const matching = [];
      CENTRAL_VOWEL_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, perVowel);
    });
    indices = shuffle(picked);
  }

  e1.queue = indices;
  e1.totalInDeck = indices.length;
  e1.target = CENTRAL_VOWEL_WORDS[e1.queue[0]];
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
  e1.target = CENTRAL_VOWEL_WORDS[e1.queue[e1.index]];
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

  const spec = CENTRAL_VOWEL_SPECS[e1.target.vowel];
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
    // 15 balanced random words (5 per central vowel)
    const picked = CENTRAL_VOWELS.flatMap(vw => {
      const matching = [];
      CENTRAL_TRANSCRIPTION_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, 5);
    });
    indices = shuffle(picked);
  }

  e2.queue = indices;
  e2.totalInDeck = indices.length;
  e2.target = CENTRAL_TRANSCRIPTION_WORDS[e2.queue[0]];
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
  e2.target = CENTRAL_TRANSCRIPTION_WORDS[e2.queue[e2.index]];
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
  const res = gradeCentralTranscription(trimmed, e2.target);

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

// ---------- Step 5: Combined Exam Sheet (3 + 6 = 9) ----------
function initSheet(isFirst = false) {
  const sh = state.sheet;
  if (!isFirst) sh.paperNum += 1;
  sh.submitted = false;
  sh.lastEx1Focus = 0;
  sh.lastEx2Focus = 0;

  const ex1Words = shuffle(CENTRAL_VOWELS).map(vw => {
    const pool = CENTRAL_VOWEL_WORDS.filter(w => w.vowel === vw);
    return { item: pool[Math.floor(Math.random() * pool.length)], answer: "", result: null };
  });
  const usedInEx1 = new Set(ex1Words.map(e => e.item.word));

  const ex2Words = shuffle(
    CENTRAL_VOWELS.flatMap(vw => {
      const pool = shuffle(CENTRAL_TRANSCRIPTION_WORDS.filter(w => w.vowel === vw && !usedInEx1.has(w.word)));
      return pool.slice(0, 2);
    })
  ).map(item => ({ item, answer: "", result: null }));

  sh.ex1 = ex1Words;
  sh.ex2 = ex2Words;
}

function submitSheet() {
  const sh = state.sheet;
  sh.ex1.forEach(entry => {
    entry.result = gradeEx1Typed(entry.answer, entry.item);
  });
  sh.ex2.forEach(entry => {
    entry.result = gradeCentralTranscription(entry.answer, entry.item);
  });
  sh.submitted = true;

  const totalOk =
    sh.ex1.filter(e => e.result && e.result.ok).length +
    sh.ex2.filter(e => e.result && e.result.ok).length;

  if (totalOk === 9) sound.playVictory();
  else if (totalOk >= 6) sound.playCorrect(3);
  else sound.playWrong();

  render();
}

// ---------- Shared On-Screen Central-Vowel IPA Keyboard ----------
function buildCentralKeyboardHtml(disabled, idPrefix) {
  const supportingVowels = ["iː", "i", "e", "æ", "uː", "ʊ", "ɔː", "ɒ", "aː"];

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
    <div class="ipa-keyboard" aria-label="On-screen Central Vowels &amp; Consonants IPA Keyboard">
      <div class="kb-section">
        <div class="kb-section-title">
          <span>Central Vowels (3) &amp; Supporting Vowels</span>
          <span>Click any key to insert at cursor</span>
        </div>
        <div class="kb-row">
          <span class="kb-row-label">Central Vowels</span>
          <div class="kb-keys">
            ${CENTRAL_VOWELS.map(vw => `
              <button
                type="button"
                class="ipa-key vowel-key"
                data-${idPrefix}-key="${escapeHtml(vw)}"
                ${disabled ? "disabled" : ""}
              >${escapeHtml(vw)}</button>
            `).join("")}
          </div>
        </div>
        <div class="kb-row">
          <span class="kb-row-label">Other Vowels</span>
          <div class="kb-keys">
            ${supportingVowels.map(vw => `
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
      <div class="prompt-kicker">Step 1 of 5 — Understand the 3 Central Vowels</div>
      <h2 style="font-size:1.35rem;font-weight:800;color:#fff;">3 Golden Rules to Master [ɜː] · [ə] · [ʌ]</h2>
      <p style="font-size:0.88rem;color:var(--text-muted);max-width:680px;">
        Click any word below to hear it in British English (RP). Notice how all three keep your lips relaxed and unrounded in the middle of your mouth.
      </p>
    </div>

    <div class="rule-banner">
      <div class="rule-card">
        <strong>1. Lip Rounding Rule</strong>
        <p>Easy! <strong>ALL 3 central vowels are UNROUNDED</strong> (neutral, relaxed lips).</p>
      </div>
      <div class="rule-card">
        <strong>2. Stress &amp; Length Rule</strong>
        <p><strong>[ɜː]</strong> = stressed &amp; long · <strong>[ʌ]</strong> = stressed &amp; short · <strong>[ə]</strong> = <u>unstressed</u> &amp; short.</p>
      </div>
      <div class="rule-card">
        <strong>3. Non-Rhotic RP Rule</strong>
        <p>Final/pre-consonantal <code>r</code> is silent: <em>bird</em> → <code>[bɜːd]</code>, <em>teacher</em> → <code>[tiːtʃə]</code>.</p>
      </div>
    </div>

    <div class="ladder-list">
      ${LADDER_LESSONS.map(l => {
        const sp = CENTRAL_VOWEL_SPECS[l.id];
        return `
          <div class="ladder-card">
            <div class="ladder-sym ${l.cls}">${escapeHtml(sp.symbol)}</div>
            <div class="ladder-info">
              <h3>
                <span>${escapeHtml(sp.quality)}</span>
                <span class="ladder-tag">${escapeHtml(sp.quantity)}</span>
                ${sp.id === "ə" ? `<span class="ladder-tag unstressed-special">Unstressed Only (Schwa)</span>` : ""}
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
        Once the 3 rules click, practice <strong>2 vowels at a time</strong> in Step 2!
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
            ? (nextDrill ? `Great work! Ready for the next group: <strong>${escapeHtml(nextDrill.title)}</strong>.` : "You've mastered all 3 central-vowel pair groups! Move on to Step 3: Exercise 1.")
            : "Aim for 80%+ before moving on — try one more quick round!"}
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
          <span class="contrast-chip ${centralClass(item.vowel)}">${escapeHtml(item.word)} ${escapeHtml(item.ipa)}</span>
          ${item.pairWord ? `
            <span style="color:var(--text-dim);font-size:0.85rem;">vs</span>
            <span class="contrast-chip ${centralClass(item.pairVowel)}">${escapeHtml(item.pairWord)} ${escapeHtml(item.pairIpa)}</span>
          ` : ""}
        </div>
      ` : ""}
    </div>

    <div class="${gridCls}" style="${gridStyle}">
      ${drill.vowels.map((vw, idx) => {
        const sp = CENTRAL_VOWEL_SPECS[vw];
        let cls = `vowel-btn ${centralClass(vw)}-vowel`;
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
          <span class="ipa-inline">${escapeHtml(formatCentralAnswer(item))}</span>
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
    const missedWords = e1.missedIndices.map(i => CENTRAL_VOWEL_WORDS[i]).filter(Boolean);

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
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Review these central vowels:</div>
          <div class="missed-list">
            ${missedWords.map(item => `<div class="missed-item">${escapeHtml(formatCentralAnswer(item))}</div>`).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Perfect score! Ready for Step 4: Transcribe.</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `<button class="btn btn-primary" id="ex1DrillMissedBtn">Drill Missed Only (${missedWords.length})</button>` : ""}
          <button class="btn" id="ex1NewRunBtn">New ${e1.mode === "build" ? "3-Word Round" : "12-Word Run"}</button>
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
  const spec = CENTRAL_VOWEL_SPECS[item.vowel];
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
        <div class="prompt-kicker">Step 3 — Exercise 1: Symbol, Quality &amp; Quantity (All 3 Central Vowels)</div>
        <p class="exam-instruction">
          Determine the central vowel symbol in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>cup &gt; [ʌ]: open-mid central unrounded (short)</code>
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
            <span class="ipa-inline">${escapeHtml(formatCentralAnswer(item))}</span>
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
          Determine the central vowel symbol in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>bird &gt; [ɜː]: mid central unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="ex1SpeakBtn" title="Hear pronunciation">🔊 Hear</button>
        </div>
      </div>

      <div class="vbuild-quick-keys">
        <span style="font-size:0.78rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Quick insert:</span>
        ${CENTRAL_VOWELS.map(vw => `
          <button type="button" class="ipa-key vowel-key" style="height:36px;font-size:1rem;" data-ex1-insert="[${escapeHtml(vw)}]: " ${e1.solved ? "disabled" : ""}>[${escapeHtml(vw)}]</button>
        `).join("")}
      </div>

      <form class="typing-form" id="ex1Form" autocomplete="off" style="max-width:820px;">
        <input
          id="ex1Input"
          class="${inputCls}"
          type="text"
          value="${escapeHtml(e1.input)}"
          placeholder="e.g. [ɜː]: mid central unrounded long"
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
            <span class="ipa-inline">${escapeHtml(formatCentralAnswer(item))}</span>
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
    const missedWords = e2.missedIndices.map(i => CENTRAL_TRANSCRIPTION_WORDS[i]).filter(Boolean);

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
        ` : `<p style="color:var(--ok);font-weight:700;">Flawless central-vowel transcription run! Ready for Step 5: Exam.</p>`}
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
      <div class="prompt-kicker">Step 4 — Exercise 2: Transcribe Central-Vowel Words (RP)</div>
      <p class="exam-instruction">
        Transcribe the word using the on-screen IPA keyboard (central vowels <code>ɜː</code> <code>ə</code> <code>ʌ</code> + supporting vowels &amp; consonants). Note: RP drops silent post-vowel <code>r</code> (e.g. <code>bird → [bɜːd]</code>, <code>teacher → [tiːtʃə]</code>).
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

    ${buildCentralKeyboardHtml(e2.solved, "cex2")}
  `;

  const rightSlot = document.getElementById("cex2KbRightActions");
  if (rightSlot) {
    rightSlot.innerHTML = `
      <button type="button" class="btn btn-primary btn-sm" id="cex2KbSubmitBtn">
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

  stageEl.querySelectorAll("[data-cex2-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      if (!inputEl || state.ex2.solved) return;
      const txt = btn.dataset.cex2Key;
      const s = inputEl.selectionStart ?? inputEl.value.length;
      const end = inputEl.selectionEnd ?? inputEl.value.length;
      inputEl.value = inputEl.value.slice(0, s) + txt + inputEl.value.slice(end);
      state.ex2.input = inputEl.value;
      inputEl.focus();
      inputEl.setSelectionRange(s + txt.length, s + txt.length);
      sound.playTick();
    });
  });

  const bsBtn = document.getElementById("cex2BsBtn");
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

  const clearBtn = document.getElementById("cex2ClearBtn");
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
  document.getElementById("cex2KbSubmitBtn").addEventListener("click", () => {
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
  const pct = sh.submitted ? Math.round((totalOk / 9) * 100) : null;

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Exam Sheet</span><span class="value">#${sh.paperNum}</span></div>
        <div class="stat-chip"><span class="label">Questions</span><span class="value">3 + 6 (9 Total)</span></div>
        ${sh.submitted ? `<div class="stat-chip streak"><span class="label">Score</span><span class="value">${totalOk} / 9 (${pct}%)</span></div>` : ""}
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="cshNewBtn">New Exam Sheet</button>
      </div>
    </div>

    ${sh.submitted ? `
      <div class="exam-score-bar">
        <div>
          <div class="prompt-kicker">Step 5 — Central Vowels Exam Graded</div>
          <div class="exam-score-big">${totalOk} / 9 &nbsp;(${pct}%)</div>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-top:2px;">
            Exercise 1 (Quality &amp; Quantity): <strong>${ex1Ok} / 3</strong> &nbsp;•&nbsp;
            Exercise 2 (Transcription): <strong>${ex2Ok} / 6</strong>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${totalOk < 9 ? `<button class="btn btn-sm" id="cshRecheckTopBtn">Re-check Edited Answers</button>` : ""}
          <button class="btn btn-primary btn-sm" id="cshNextTopBtn">New Sheet →</button>
        </div>
      </div>
    ` : ""}

    <form class="exam-sheet" id="cshForm" autocomplete="off">
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 1</span>
            Determine the phonetic symbol for the central vowel sound and state its quality and quantity.
          </h2>
          <p class="exam-instruction">
            e.g. <code>cup &gt; [ʌ]: open-mid central unrounded (short)</code> — covers all 3 central vowels.
          </p>
        </div>

        <div class="vbuild-quick-keys" style="justify-content:flex-start;">
          <span style="font-size:0.74rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Insert vowel:</span>
          ${CENTRAL_VOWELS.map(vw => `
            <button type="button" class="ipa-key vowel-key" style="height:34px;min-width:42px;font-size:0.96rem;" data-csh1-insert="[${escapeHtml(vw)}]: ">[${escapeHtml(vw)}]</button>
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
                    <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.78rem;" data-csh-speak="${escapeHtml(entry.item.word)}" title="Hear">🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-csh-ex1="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="[symbol]: height central unrounded long/short..."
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
                      <span class="ipa-inline">${escapeHtml(formatCentralAnswer(entry.item))}</span>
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
            Transcribe words with central vowels (RP)
          </h2>
          <p class="exam-instruction">
            Click a box below and use the on-screen IPA keyboard. e.g. <code>bird → [bɜːd]</code>, <code>teacher → [tiːtʃə]</code>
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
                    <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.78rem;" data-csh-speak="${escapeHtml(entry.item.word)}" title="Hear">🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-csh-ex2="${idx}"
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

        ${buildCentralKeyboardHtml(false, "csh2")}
      </section>

      <div class="exam-actions-bar">
        <div style="font-size:0.84rem;color:var(--text-muted);">
          ${sh.submitted
            ? (totalOk === 9 ? "Perfect 9/9! Central vowels mastered!" : "Fix any red answers and click <strong>Re-check Sheet</strong>.")
            : "Complete all 9 items, then click <strong>Submit Exam Sheet</strong>."}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn" id="cshResetBottomBtn">New Exam Sheet</button>
          <button type="submit" class="btn btn-primary" id="cshSubmitBtn">
            ${sh.submitted ? "Re-check Sheet ✓" : "Submit Exam Sheet ✓"}
          </button>
        </div>
      </div>
    </form>
  `;

  const ex1Inputs = Array.from(stageEl.querySelectorAll("[data-csh-ex1]"));
  const ex2Inputs = Array.from(stageEl.querySelectorAll("[data-csh-ex2]"));

  ex1Inputs.forEach(inp => {
    const idx = Number(inp.dataset.cshEx1);
    inp.addEventListener("focus", () => { state.sheet.lastEx1Focus = idx; });
    inp.addEventListener("input", e => { state.sheet.ex1[idx].answer = e.target.value; });
  });

  ex2Inputs.forEach(inp => {
    const idx = Number(inp.dataset.cshEx2);
    inp.addEventListener("focus", () => { state.sheet.lastEx2Focus = idx; });
    inp.addEventListener("input", e => { state.sheet.ex2[idx].answer = e.target.value; });
  });

  stageEl.querySelectorAll("[data-csh1-insert]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = ex1Inputs[state.sheet.lastEx1Focus] || ex1Inputs.find(el => !el.readOnly);
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.cshEx1);
      const txt = btn.dataset.csh1Insert;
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

  stageEl.querySelectorAll("[data-csh2-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = getActiveEx2();
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.cshEx2);
      const txt = btn.dataset.csh2Key;
      const s = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      target.value = target.value.slice(0, s) + txt + target.value.slice(end);
      state.sheet.ex2[idx].answer = target.value;
      target.focus();
      target.setSelectionRange(s + txt.length, s + txt.length);
      sound.playTick();
    });
  });

  const bsBtn = document.getElementById("csh2BsBtn");
  bsBtn.addEventListener("mousedown", e => e.preventDefault());
  bsBtn.addEventListener("click", () => {
    const target = getActiveEx2();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.cshEx2);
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

  const clearBtn = document.getElementById("csh2ClearBtn");
  clearBtn.addEventListener("mousedown", e => e.preventDefault());
  clearBtn.addEventListener("click", () => {
    const target = getActiveEx2();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.cshEx2);
    target.value = "";
    state.sheet.ex2[idx].answer = "";
    target.focus();
    sound.playTick();
  });

  stageEl.querySelectorAll("[data-csh-speak]").forEach(btn => {
    btn.addEventListener("click", () => speakWordGB(btn.dataset.cshSpeak));
  });

  document.getElementById("cshForm").addEventListener("submit", e => {
    e.preventDefault();
    submitSheet();
  });

  const freshSheet = () => {
    initSheet(false);
    sound.playTick();
    render();
  };
  document.getElementById("cshNewBtn").addEventListener("click", freshSheet);
  document.getElementById("cshResetBottomBtn").addEventListener("click", freshSheet);
  const topNext = document.getElementById("cshNextTopBtn");
  if (topNext) topNext.addEventListener("click", freshSheet);
  const topRecheck = document.getElementById("cshRecheckTopBtn");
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
      : "Step 3 (Type): Type [symbol]: height central unrounded long/short • Enter check / next";
  } else if (state.step === "ex2") {
    kbdHintEl.textContent = "Step 4: Tap IPA keys or type • Enter check / next";
  } else {
    kbdHintEl.textContent = "Step 5: Tab between answers • Submit Exam Sheet to grade all 9";
  }
}

function switchStep(newStep) {
  state.step = newStep;
  stepTabs.forEach(btn => {
    const active = btn.dataset.cvStep === newStep;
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
    switchStep(tab.dataset.cvStep);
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
    if (e.target && e.target.id !== "ex2SubmitBtn" && e.target.id !== "cex2KbSubmitBtn") {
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
