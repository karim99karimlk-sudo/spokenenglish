(() => {
const {
  PHONEME_BY_ID,
  IPA_KEYBOARD,
  VOWEL_SPECS,
  VOWEL_I_WORDS,
  formatDescription,
  shuffle
} = window.PhonemeData;
const sound = window.PhonemeAudio;

const FRONT_VOWELS = ["i:", "i", "e", "æ"];
const VOWEL_QUANTITIES = ["long", "short"];
const VOWEL_HEIGHTS = ["close", "half-close", "open-mid", "open"];
const VOWEL_BACKNESSES = ["front", "central", "back"];
const VOWEL_ROUNDINGS = ["unrounded", "rounded"];

const BUILD_ROWS = [
  { key: "selSymbol", label: "1. Phonetic Symbol", options: FRONT_VOWELS, isIpa: true },
  { key: "selQuantity", label: "2. Quantity (Length)", options: VOWEL_QUANTITIES, isIpa: false },
  { key: "selHeight", label: "3. Quality — Tongue Height", options: VOWEL_HEIGHTS, isIpa: false },
  { key: "selBackness", label: "4. Quality — Tongue Position", options: VOWEL_BACKNESSES, isIpa: false },
  { key: "selRounding", label: "5. Quality — Lip Rounding", options: VOWEL_ROUNDINGS, isIpa: false }
];

// 60 crystal-clear front-vowel transcription words (15 per vowel)
// Uses ONLY the 25 learned consonants + 4 front vowels [i:], [i], [e], [æ]
const FRONT_TRANSCRIPTION_WORDS = [
  // [i:] (15)
  { word: "geese", ipa: "gi:s", vowel: "i:", note: "[g] + long close front [i:] + [s]" },
  { word: "sheep", ipa: "ʃi:p", vowel: "i:", note: "Palato-alveolar [ʃ] + long [i:] + [p]" },
  { word: "seat", ipa: "si:t", vowel: "i:", note: "[s] + long [i:] + [t]" },
  { word: "beat", ipa: "bi:t", vowel: "i:", note: "[b] + long [i:] + [t]" },
  { word: "bead", ipa: "bi:d", vowel: "i:", note: "[b] + long [i:] + [d]" },
  { word: "meat", ipa: "mi:t", vowel: "i:", note: "[m] + long [i:] + [t]" },
  { word: "neat", ipa: "ni:t", vowel: "i:", note: "[n] + long [i:] + [t]" },
  { word: "peak", ipa: "pi:k", vowel: "i:", note: "[p] + long [i:] + [k]" },
  { word: "cheek", ipa: "tʃi:k", vowel: "i:", note: "Affricate [tʃ] + long [i:] + [k]" },
  { word: "green", ipa: "gri:n", vowel: "i:", note: "Cluster [gr] + long [i:] + [n]" },
  { word: "sleep", ipa: "sli:p", vowel: "i:", note: "Cluster [sl] + long [i:] + [p]" },
  { word: "cheap", ipa: "tʃi:p", vowel: "i:", note: "Affricate [tʃ] + long [i:] + [p]" },
  { word: "beach", ipa: "bi:tʃ", vowel: "i:", note: "[b] + long [i:] + affricate [tʃ]" },
  { word: "cheese", ipa: "tʃi:z", vowel: "i:", note: "Affricate [tʃ] + long [i:] + voiced [z]" },
  { word: "key", ipa: "ki:", vowel: "i:", note: "[k] + open syllable long [i:]" },

  // [i] (15)
  { word: "ship", ipa: "ʃip", vowel: "i", note: "Palato-alveolar [ʃ] + short [i] + [p]" },
  { word: "sit", ipa: "sit", vowel: "i", note: "[s] + short [i] + [t]" },
  { word: "bit", ipa: "bit", vowel: "i", note: "[b] + short [i] + [t]" },
  { word: "bid", ipa: "bid", vowel: "i", note: "[b] + short [i] + [d]" },
  { word: "kiss", ipa: "kis", vowel: "i", note: "[k] + short [i] + [s]" },
  { word: "pick", ipa: "pik", vowel: "i", note: "[p] + short [i] + [k]" },
  { word: "chick", ipa: "tʃik", vowel: "i", note: "Affricate [tʃ] + short [i] + [k]" },
  { word: "grin", ipa: "grin", vowel: "i", note: "Cluster [gr] + short [i] + [n]" },
  { word: "slip", ipa: "slip", vowel: "i", note: "Cluster [sl] + short [i] + [p]" },
  { word: "chip", ipa: "tʃip", vowel: "i", note: "Affricate [tʃ] + short [i] + [p]" },
  { word: "king", ipa: "kiŋ", vowel: "i", note: "[k] + short [i] + velar nasal [ŋ]" },
  { word: "sing", ipa: "siŋ", vowel: "i", note: "[s] + short [i] + velar nasal [ŋ]" },
  { word: "fish", ipa: "fiʃ", vowel: "i", note: "[f] + short [i] + palato-alveolar [ʃ]" },
  { word: "bridge", ipa: "bridʒ", vowel: "i", note: "Cluster [br] + short [i] + voiced affricate [dʒ]" },
  { word: "myth", ipa: "miθ", vowel: "i", note: "[m] + short [i] + interdental [θ]" },

  // [e] (15)
  { word: "set", ipa: "set", vowel: "e", note: "[s] + short open-mid [e] + [t]" },
  { word: "bet", ipa: "bet", vowel: "e", note: "[b] + short open-mid [e] + [t]" },
  { word: "bed", ipa: "bed", vowel: "e", note: "[b] + short open-mid [e] + [d]" },
  { word: "egg", ipa: "eg", vowel: "e", note: "Initial short open-mid [e] + [g]" },
  { word: "net", ipa: "net", vowel: "e", note: "[n] + short open-mid [e] + [t]" },
  { word: "peck", ipa: "pek", vowel: "e", note: "[p] + short open-mid [e] + [k]" },
  { word: "check", ipa: "tʃek", vowel: "e", note: "Affricate [tʃ] + short [e] + [k]" },
  { word: "red", ipa: "red", vowel: "e", note: "[r] + short open-mid [e] + [d]" },
  { word: "head", ipa: "hed", vowel: "e", note: "'ea' pronounced as short [e]" },
  { word: "bread", ipa: "bred", vowel: "e", note: "Trap: 'ea' in 'bread' is short [e]" },
  { word: "friend", ipa: "frend", vowel: "e", note: "Trap: 'ie' in 'friend' is short [e]" },
  { word: "said", ipa: "sed", vowel: "e", note: "Trap: 'ai' in 'said' is short [e]" },
  { word: "chest", ipa: "tʃest", vowel: "e", note: "Affricate [tʃ] + short [e] + [st]" },
  { word: "shell", ipa: "ʃel", vowel: "e", note: "Palato-alveolar [ʃ] + short [e] + [l]" },
  { word: "health", ipa: "helθ", vowel: "e", note: "[h] + short [e] + [l] + interdental [θ]" },

  // [æ] (15)
  { word: "sat", ipa: "sæt", vowel: "æ", note: "[s] + short open [æ] + [t]" },
  { word: "bat", ipa: "bæt", vowel: "æ", note: "[b] + short open [æ] + [t]" },
  { word: "bad", ipa: "bæd", vowel: "æ", note: "[b] + short open [æ] + [d]" },
  { word: "cat", ipa: "kæt", vowel: "æ", note: "[k] + short open [æ] + [t]" },
  { word: "hat", ipa: "hæt", vowel: "æ", note: "[h] + short open [æ] + [t]" },
  { word: "mat", ipa: "mæt", vowel: "æ", note: "[m] + short open [æ] + [t]" },
  { word: "pack", ipa: "pæk", vowel: "æ", note: "[p] + short open [æ] + [k]" },
  { word: "dad", ipa: "dæd", vowel: "æ", note: "[d] + short open [æ] + [d]" },
  { word: "man", ipa: "mæn", vowel: "æ", note: "[m] + short open [æ] + [n]" },
  { word: "hand", ipa: "hænd", vowel: "æ", note: "[h] + short open [æ] + [nd]" },
  { word: "black", ipa: "blæk", vowel: "æ", note: "Cluster [bl] + short open [æ] + [k]" },
  { word: "lamp", ipa: "læmp", vowel: "æ", note: "[l] + short open [æ] + [mp]" },
  { word: "flag", ipa: "flæg", vowel: "æ", note: "Cluster [fl] + short open [æ] + [g]" },
  { word: "crash", ipa: "kræʃ", vowel: "æ", note: "Cluster [kr] + short [æ] + [ʃ]" },
  { word: "plaid", ipa: "plæd", vowel: "æ", note: "Trap: 'ai' in 'plaid' is short open [æ]" }
];

// ---------- Helpers ----------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function speakWord(word) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = "en-US";
    utter.rate = 0.88;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

function formatEx1Answer(item) {
  const sp = VOWEL_SPECS[item.vowel];
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

function vowelClass(v) {
  if (v === "i:") return "long";
  if (v === "i") return "short";
  if (v === "e") return "mid";
  return "low";
}

// ---------- Graders ----------
function gradeEx1Typed(rawInput, item) {
  const spec = VOWEL_SPECS[item.vowel];
  let working = String(rawInput || "")
    .toLowerCase()
    .replace(/ː/g, ":")
    .replace(/[>→=]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const wordRegex = new RegExp(`^${item.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b\\s*`, "i");
  working = working.replace(wordRegex, "").trim();

  let foundSymbol = null;
  const symPatterns = [
    { id: "i:", regex: /(?:\[|\/)?i:(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "æ", regex: /(?:\[|\/)?(?:æ|ae)(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "i", regex: /(?:\[|\/)?(?:i|ɪ)(?:\]|\/)?(?=\s|:|,|$)/i },
    { id: "e", regex: /(?:\[|\/)?(?:e|ɛ)(?:\]|\/)?(?=\s|:|,|$)/i }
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

function normalizeFrontIpa(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[\s/[\]().,ˈˌ͜͡-]+/g, "")
    .replace(/ː/g, ":")
    .replace(/ɡ/g, "g")
    .replace(/ɹ/g, "r")
    .replace(/ɪ/g, "i")
    .replace(/ɛ/g, "e")
    .trim();
}

function gradeFrontTranscription(rawInput, item) {
  const norm = normalizeFrontIpa(rawInput);
  const targetNorm = normalizeFrontIpa(item.ipa);
  return {
    ok: norm === targetNorm,
    normalized: norm,
    expected: `[${item.ipa}]`
  };
}

// ---------- State ----------
const state = {
  tab: "ex1", // ex1 | ex2 | sheet
  showRef: false,

  ex1: {
    mode: "type", // type | build
    queue: [],
    totalInDeck: 0,
    index: 0,
    target: null,
    // Type state
    input: "",
    attempts: 0,
    solved: false,
    result: null,
    // Build state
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
    lastFocusGroup: "ex2",
    lastEx1Focus: 0,
    lastEx2Focus: 0
  }
};

// ---------- DOM ----------
const stageEl = document.getElementById("fvStage");
const kbdHintEl = document.getElementById("fvKbdHint");
const refToggleBtn = document.getElementById("fvRefToggleBtn");
const refLabelEl = document.getElementById("fvRefLabel");
const refDrawerEl = document.getElementById("fvRefDrawer");
const muteBtn = document.getElementById("fvMuteBtn");
const navTabs = Array.from(document.querySelectorAll("[data-fv-tab]"));

// ---------- Exercise 1 Logic ----------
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
    // 4 words per round in Build (1 per vowel), 20 balanced words in Type (5 per vowel)
    const perVowel = e1.mode === "build" ? 1 : 5;
    const picked = FRONT_VOWELS.flatMap(vw => {
      const matching = [];
      VOWEL_I_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, perVowel);
    });
    indices = shuffle(picked);
  }

  e1.queue = indices;
  e1.totalInDeck = indices.length;
  e1.target = VOWEL_I_WORDS[e1.queue[0]];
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
  e1.target = VOWEL_I_WORDS[e1.queue[e1.index]];
  sound.playTick();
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
      e1.score += 150 + Math.min(e1.streak - 1, 6) * 25;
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

  const spec = VOWEL_SPECS[e1.target.vowel];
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

// ---------- Exercise 2 Logic (Transcribe Front-Vowel Words) ----------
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
    // 20 random balanced front-vowel words (5 per vowel)
    const picked = FRONT_VOWELS.flatMap(vw => {
      const matching = [];
      FRONT_TRANSCRIPTION_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, 5);
    });
    indices = shuffle(picked);
  }

  e2.queue = indices;
  e2.totalInDeck = indices.length;
  e2.target = FRONT_TRANSCRIPTION_WORDS[e2.queue[0]];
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
  e2.target = FRONT_TRANSCRIPTION_WORDS[e2.queue[e2.index]];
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
  const res = gradeFrontTranscription(trimmed, e2.target);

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

// ---------- Combined Exam Sheet (Ex 1 + Ex 2) ----------
function initSheet(isFirst = false) {
  const sh = state.sheet;
  if (!isFirst) sh.paperNum += 1;
  sh.submitted = false;
  sh.lastEx1Focus = 0;
  sh.lastEx2Focus = 0;

  // 4 words for Ex 1 (1 per front vowel)
  const ex1Words = shuffle(FRONT_VOWELS).map(vw => {
    const pool = VOWEL_I_WORDS.filter(w => w.vowel === vw);
    return { item: pool[Math.floor(Math.random() * pool.length)], answer: "", result: null };
  });
  const usedInEx1 = new Set(ex1Words.map(e => e.item.word));

  // 4 distinct words for Ex 2 (1 per front vowel, avoiding words already in Ex 1)
  const ex2Words = shuffle(FRONT_VOWELS).map(vw => {
    const pool = FRONT_TRANSCRIPTION_WORDS.filter(w => w.vowel === vw && !usedInEx1.has(w.word));
    const pick = pool[Math.floor(Math.random() * pool.length)] || FRONT_TRANSCRIPTION_WORDS.find(w => w.vowel === vw);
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
    entry.result = gradeFrontTranscription(entry.answer, entry.item);
  });
  sh.submitted = true;

  const totalOk =
    sh.ex1.filter(e => e.result && e.result.ok).length +
    sh.ex2.filter(e => e.result && e.result.ok).length;

  if (totalOk === 8) sound.playVictory();
  else if (totalOk >= 5) sound.playCorrect(3);
  else sound.playWrong();

  render();
}

// ---------- Shared On-Screen IPA Keyboard Builder ----------
function buildFrontKeyboardHtml(disabled, idPrefix = "fv") {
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
    <div class="ipa-keyboard" aria-label="On-screen Front Vowels &amp; Consonants IPA Keyboard">
      <div class="kb-section">
        <div class="kb-section-title">
          <span>Front Vowels (4)</span>
          <span>Click any key to insert at cursor</span>
        </div>
        <div class="kb-row">
          <span class="kb-row-label">Front Vowels</span>
          <div class="kb-keys">
            ${FRONT_VOWELS.map(vw => `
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
function renderEx1() {
  const e1 = state.ex1;
  const accText = e1.answeredCount > 0 ? `${Math.round((e1.correctCount / e1.answeredCount) * 100)}%` : "—";

  if (e1.finished) {
    const acc = e1.answeredCount > 0 ? Math.round((e1.correctCount / e1.answeredCount) * 100) : 0;
    const missedWords = e1.missedIndices.map(i => VOWEL_I_WORDS[i]).filter(Boolean);

    stageEl.innerHTML = `
      <div class="summary-panel">
        <div class="prompt-kicker">Exercise 1 Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${e1.correctCount} / ${e1.answeredCount}</span></div>
          <div class="stat-chip"><span class="label">Score</span><span class="value">${e1.score}</span></div>
          <div class="stat-chip"><span class="label">Missed</span><span class="value">${missedWords.length}</span></div>
        </div>
        ${missedWords.length > 0 ? `
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Words to review:</div>
          <div class="missed-list">
            ${missedWords.map(item => `<div class="missed-item">${escapeHtml(formatEx1Answer(item))}</div>`).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Perfect score on all ${e1.totalInDeck} words!</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `<button class="btn btn-primary" id="ex1DrillMissedBtn">Drill Missed Only (${missedWords.length})</button>` : ""}
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="ex1NewRunBtn">New Random ${e1.mode === "build" ? "4-Word Round" : "20-Word Run"}</button>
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
    return;
  }

  const item = e1.target;
  const spec = VOWEL_SPECS[item.vowel];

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
          ${e1.mode === "type" ? "Input: Type (Switch to Build)" : "Input: Build (Switch to Type)"}
        </button>
        <button class="btn btn-sm" id="ex1RestartBtn">Restart</button>
      </div>
    </div>
  `;

  if (e1.mode === "type") {
    const r = e1.result;
    const hasAttempt = e1.attempts > 0;
    const inputCls = e1.solved ? "typing-input is-ok" : (hasAttempt ? "typing-input is-bad" : "typing-input");

    stageEl.innerHTML = `
      ${hudHtml}
      <div class="prompt-card">
        <div class="prompt-kicker">Exercise 1 — Quality &amp; Quantity</div>
        <p class="exam-instruction">
          Determine the phonetic symbol for the vowel sound in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>geese &gt; [i:]: close front unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="ex1SpeakBtn" title="Hear pronunciation">🔊 Hear</button>
        </div>
      </div>

      <div class="vbuild-quick-keys">
        <span style="font-size:0.78rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Quick insert:</span>
        ${FRONT_VOWELS.map(vw => `
          <button type="button" class="ipa-key vowel-key" style="height:36px;font-size:1rem;" data-ex1-insert="[${escapeHtml(vw)}]: " ${e1.solved ? "disabled" : ""}>[${escapeHtml(vw)}]</button>
        `).join("")}
      </div>

      <form class="typing-form" id="ex1Form" autocomplete="off" style="max-width:820px;">
        <input
          id="ex1Input"
          class="${inputCls}"
          type="text"
          value="${escapeHtml(e1.input)}"
          placeholder="e.g. [i:]: close front unrounded long"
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
            <span class="ipa-inline">${escapeHtml(formatEx1Answer(item))}</span>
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
  } else {
    // Build mode (4 words per round)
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
        <div class="prompt-kicker">Exercise 1 — Build Quality &amp; Quantity (4 Words / Round)</div>
        <p class="exam-instruction">
          Determine the phonetic symbol for the vowel sound in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>geese &gt; [i:]: close front unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="ex1SpeakBtn" title="Hear pronunciation (Space)">🔊 Hear</button>
        </div>
        ${e1.checked && item.quad ? `
          <div class="contrast-row">
            ${item.quad.map(q => `
              <span class="contrast-chip ${vowelClass(q.vowel)}" style="${q.word === item.word ? "box-shadow:0 0 0 2px rgba(255,255,255,0.35);" : "opacity:0.8;"}">
                ${escapeHtml(q.word)} ${escapeHtml(q.ipa)}
              </span>
            `).join("")}
          </div>
        ` : ""}
      </div>

      ${e1.checked ? `
        <div class="feedback-banner ${e1.buildResult.ok ? "ok" : "bad"}" style="max-width:860px;width:100%;margin:0 auto;">
          <div>
            <strong>${e1.buildResult.ok ? "Exact!" : "Answer:"}</strong>
            <span class="ipa-inline">${escapeHtml(formatEx1Answer(item))}</span>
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
  }

  document.getElementById("ex1SpeakBtn").addEventListener("click", () => speakWord(item.word));
  document.getElementById("ex1ModeToggle").addEventListener("click", () => {
    state.ex1.mode = state.ex1.mode === "type" ? "build" : "type";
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
    const missedWords = e2.missedIndices.map(i => FRONT_TRANSCRIPTION_WORDS[i]).filter(Boolean);

    stageEl.innerHTML = `
      <div class="summary-panel">
        <div class="prompt-kicker">Exercise 2 Complete</div>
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
        ` : `<p style="color:var(--ok);font-weight:700;">Flawless front-vowel transcription run!</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `<button class="btn btn-primary" id="ex2DrillMissedBtn">Drill Missed Only (${missedWords.length})</button>` : ""}
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="ex2NewRunBtn">New Random 20-Word Run</button>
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
      <div class="prompt-kicker">Exercise 2 — Transcribe Front-Vowel Words</div>
      <p class="exam-instruction">
        Transcribe the word phonetically using the on-screen IPA keyboard (front vowels <code>i:</code> <code>i</code> <code>e</code> <code>æ</code> + consonants).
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

    ${buildFrontKeyboardHtml(e2.solved, "ex2")}
  `;

  // Put Check/Next button inside keyboard action bar too
  const rightSlot = document.getElementById("ex2KbRightActions");
  if (rightSlot) {
    rightSlot.innerHTML = `
      <button type="button" class="btn btn-primary btn-sm" id="ex2KbSubmitBtn">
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

  stageEl.querySelectorAll("[data-ex2-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      if (!inputEl || state.ex2.solved) return;
      const txt = btn.dataset.ex2Key;
      const s = inputEl.selectionStart ?? inputEl.value.length;
      const end = inputEl.selectionEnd ?? inputEl.value.length;
      inputEl.value = inputEl.value.slice(0, s) + txt + inputEl.value.slice(end);
      state.ex2.input = inputEl.value;
      inputEl.focus();
      inputEl.setSelectionRange(s + txt.length, s + txt.length);
      sound.playTick();
    });
  });

  const bsBtn = document.getElementById("ex2BsBtn");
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

  const clearBtn = document.getElementById("ex2ClearBtn");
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
  document.getElementById("ex2KbSubmitBtn").addEventListener("click", () => {
    submitEx2(inputEl ? inputEl.value : state.ex2.input);
  });
  const skipBtn = document.getElementById("ex2SkipBtn");
  if (skipBtn) skipBtn.addEventListener("click", advanceEx2Card);
  document.getElementById("ex2SpeakBtn").addEventListener("click", () => speakWord(item.word));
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
  const pct = sh.submitted ? Math.round((totalOk / 8) * 100) : null;

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Sheet</span><span class="value">#${sh.paperNum}</span></div>
        <div class="stat-chip"><span class="label">Questions</span><span class="value">4 + 4 (8 Total)</span></div>
        ${sh.submitted ? `<div class="stat-chip streak"><span class="label">Score</span><span class="value">${totalOk} / 8 (${pct}%)</span></div>` : ""}
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="shNewBtn">New Exam Sheet</button>
      </div>
    </div>

    ${sh.submitted ? `
      <div class="exam-score-bar">
        <div>
          <div class="prompt-kicker">Front Vowels Exam Graded</div>
          <div class="exam-score-big">${totalOk} / 8 &nbsp;(${pct}%)</div>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-top:2px;">
            Exercise 1 (Quality &amp; Quantity): <strong>${ex1Ok} / 4</strong> &nbsp;•&nbsp;
            Exercise 2 (Transcription): <strong>${ex2Ok} / 4</strong>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${totalOk < 8 ? `<button class="btn btn-sm" id="shRecheckTopBtn">Re-check Edited Answers</button>` : ""}
          <button class="btn btn-primary btn-sm" id="shNextTopBtn">New Sheet →</button>
        </div>
      </div>
    ` : ""}

    <form class="exam-sheet" id="shForm" autocomplete="off">
      <!-- Exercise 1 -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 1</span>
            Determine the phonetic symbol for the vowel sound in the word below and state its quality and quantity.
          </h2>
          <p class="exam-instruction">
            e.g. <code>geese &gt; [i:]: close front unrounded (long)</code>
          </p>
        </div>

        <div class="vbuild-quick-keys" style="justify-content:flex-start;">
          <span style="font-size:0.74rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Insert vowel:</span>
          ${FRONT_VOWELS.map(vw => `
            <button type="button" class="ipa-key vowel-key" style="height:34px;min-width:42px;font-size:0.96rem;" data-sh1-insert="[${escapeHtml(vw)}]: ">[${escapeHtml(vw)}]</button>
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
                    <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.78rem;" data-sh-speak="${escapeHtml(entry.item.word)}" title="Hear">🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-sh-ex1="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="[symbol]: height front unrounded long/short..."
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
                      <span class="ipa-inline">${escapeHtml(formatEx1Answer(entry.item))}</span>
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

      <!-- Exercise 2 -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 2</span>
            Transcribe words with front vowels
          </h2>
          <p class="exam-instruction">
            Click a box below and use the on-screen IPA keyboard (or type directly). e.g. <code>geese → [gi:s]</code>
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
                    <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.78rem;" data-sh-speak="${escapeHtml(entry.item.word)}" title="Hear">🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-sh-ex2="${idx}"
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

        ${buildFrontKeyboardHtml(false, "sh2")}
      </section>

      <div class="exam-actions-bar">
        <div style="font-size:0.84rem;color:var(--text-muted);">
          ${sh.submitted
            ? (totalOk === 8 ? "Perfect 8/8!" : "Fix any red answers and click <strong>Re-check Sheet</strong>.")
            : "Complete all 8 items, then click <strong>Submit Exam Sheet</strong>."}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn" id="shResetBottomBtn">New Exam Sheet</button>
          <button type="submit" class="btn btn-primary" id="shSubmitBtn">
            ${sh.submitted ? "Re-check Sheet ✓" : "Submit Exam Sheet ✓"}
          </button>
        </div>
      </div>
    </form>
  `;

  const ex1Inputs = Array.from(stageEl.querySelectorAll("[data-sh-ex1]"));
  const ex2Inputs = Array.from(stageEl.querySelectorAll("[data-sh-ex2]"));

  ex1Inputs.forEach(inp => {
    const idx = Number(inp.dataset.shEx1);
    inp.addEventListener("focus", () => { state.sheet.lastEx1Focus = idx; });
    inp.addEventListener("input", e => { state.sheet.ex1[idx].answer = e.target.value; });
  });

  ex2Inputs.forEach(inp => {
    const idx = Number(inp.dataset.shEx2);
    inp.addEventListener("focus", () => { state.sheet.lastEx2Focus = idx; });
    inp.addEventListener("input", e => { state.sheet.ex2[idx].answer = e.target.value; });
  });

  stageEl.querySelectorAll("[data-sh1-insert]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = ex1Inputs[state.sheet.lastEx1Focus] || ex1Inputs.find(el => !el.readOnly);
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.shEx1);
      const txt = btn.dataset.sh1Insert;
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

  stageEl.querySelectorAll("[data-sh2-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = getActiveEx2();
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.shEx2);
      const txt = btn.dataset.sh2Key;
      const s = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      target.value = target.value.slice(0, s) + txt + target.value.slice(end);
      state.sheet.ex2[idx].answer = target.value;
      target.focus();
      target.setSelectionRange(s + txt.length, s + txt.length);
      sound.playTick();
    });
  });

  const bsBtn = document.getElementById("sh2BsBtn");
  bsBtn.addEventListener("mousedown", e => e.preventDefault());
  bsBtn.addEventListener("click", () => {
    const target = getActiveEx2();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.shEx2);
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

  const clearBtn = document.getElementById("sh2ClearBtn");
  clearBtn.addEventListener("mousedown", e => e.preventDefault());
  clearBtn.addEventListener("click", () => {
    const target = getActiveEx2();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.shEx2);
    target.value = "";
    state.sheet.ex2[idx].answer = "";
    target.focus();
    sound.playTick();
  });

  stageEl.querySelectorAll("[data-sh-speak]").forEach(btn => {
    btn.addEventListener("click", () => speakWord(btn.dataset.shSpeak));
  });

  document.getElementById("shForm").addEventListener("submit", e => {
    e.preventDefault();
    submitSheet();
  });

  const freshSheet = () => {
    initSheet(false);
    sound.playTick();
    render();
  };
  document.getElementById("shNewBtn").addEventListener("click", freshSheet);
  document.getElementById("shResetBottomBtn").addEventListener("click", freshSheet);
  const topNext = document.getElementById("shNextTopBtn");
  if (topNext) topNext.addEventListener("click", freshSheet);
  const topRecheck = document.getElementById("shRecheckTopBtn");
  if (topRecheck) topRecheck.addEventListener("click", submitSheet);
}

// ---------- Navigation & Shortcuts ----------
function updateKbdHint() {
  if (state.tab === "ex1") {
    kbdHintEl.textContent = state.ex1.mode === "type"
      ? "Type [symbol]: height front unrounded long/short • Enter submit / next"
      : "← / → pick • Tab / ↓ next row • Enter check & next • Space hear";
  } else if (state.tab === "ex2") {
    kbdHintEl.textContent = "Tap IPA keys or type • Enter check / next";
  } else {
    kbdHintEl.textContent = "Tab between answers • Click Submit Exam Sheet to grade all 8";
  }
}

function switchTab(newTab) {
  state.tab = newTab;
  navTabs.forEach(btn => {
    const active = btn.dataset.fvTab === newTab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  if (newTab === "ex1" && !state.ex1.target && !state.ex1.finished) initEx1Session();
  if (newTab === "ex2" && !state.ex2.target && !state.ex2.finished) initEx2Session();
  if (newTab === "sheet" && state.sheet.ex1.length === 0) initSheet(true);
  updateKbdHint();
  render();
}

function render() {
  if (state.tab === "ex1") renderEx1();
  else if (state.tab === "ex2") renderEx2();
  else renderSheet();
}

navTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    sound.playTick();
    switchTab(tab.dataset.fvTab);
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
  if (state.tab === "ex1" && state.ex1.mode === "type" && state.ex1.solved && !state.ex1.finished && e.key === "Enter") {
    if (e.target && e.target.id !== "ex1SubmitBtn") {
      e.preventDefault();
      advanceEx1Card();
    }
    return;
  }

  if (state.tab === "ex2" && state.ex2.solved && !state.ex2.finished && e.key === "Enter") {
    if (e.target && e.target.id !== "ex2SubmitBtn" && e.target.id !== "ex2KbSubmitBtn") {
      e.preventDefault();
      advanceEx2Card();
    }
    return;
  }

  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

  if (state.tab === "ex1" && state.ex1.mode === "build" && !state.ex1.finished) {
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
        speakWord(e1.target.word);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      advanceEx1Card();
    } else if (e.key === " " && e1.target) {
      e.preventDefault();
      speakWord(e1.target.word);
    }
  }
});

// Boot
muteBtn.textContent = sound.muted ? "🔇" : "🔊";
initEx1Session();
updateKbdHint();
render();
})();
