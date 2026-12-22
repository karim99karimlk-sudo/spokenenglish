(() => {
const {
  PLACES,
  MANNERS,
  VOICINGS,
  PHONEMES,
  PHONEME_BY_ID,
  TRANSCRIPTION_WORDS,
  IPA_KEYBOARD,
  VOWEL_SPECS,
  VOWEL_FRONT_QUADS,
  VOWEL_I_WORDS,
  BACK_VOWEL_SPECS,
  BACK_VOWEL_PAIRS,
  BACK_LISTEN_PAIRS,
  BACK_VOWEL_WORDS,
  CENTRAL_VOWEL_SPECS,
  CENTRAL_VOWEL_WORDS,
  EXAM_VOWEL_TRANSCRIPTION_WORDS,
  formatDescription,
  getSmartDistractors,
  shuffle
} = window.PhonemeData;
const sound = window.PhonemeAudio;

// ---------- Persistence & Mastery ----------
const STORAGE_KEY = "phoneme_forge_progress_v1";

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        stats: parsed.stats || {},
        blitzBest: parsed.blitzBest || 0,
        matrixBestSec: parsed.matrixBestSec || null
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { stats: {}, blitzBest: 0, matrixBestSec: null };
}

const progress = loadProgress();

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

function getStat(id) {
  if (!progress.stats[id]) {
    progress.stats[id] = { correct: 0, attempts: 0, streak: 0 };
  }
  return progress.stats[id];
}

function recordResult(id, isCorrect) {
  const s = getStat(id);
  s.attempts += 1;
  if (isCorrect) {
    s.correct += 1;
    s.streak += 1;
  } else {
    s.streak = 0;
  }
  saveProgress();
  updateGlobalMasteryUI();
}

function isMastered(id) {
  const s = getStat(id);
  return s.streak >= 2 || (s.attempts >= 3 && s.correct / s.attempts >= 0.8);
}

function masteryRatio(id) {
  const s = getStat(id);
  if (s.attempts === 0) return 0;
  return Math.min(1, s.correct / Math.max(s.attempts, 2));
}

function pickNextPhoneme(lastId = null) {
  const pool = PHONEMES.filter(p => p.id !== lastId);
  if (!state.smartDrill) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  // Weighted selection favoring unmastered or frequently missed phonemes
  const weights = pool.map(p => {
    const s = getStat(p.id);
    if (s.attempts === 0) return 4.5;
    const acc = s.correct / s.attempts;
    const masteredPenalty = isMastered(p.id) ? 0.35 : 1;
    return (1 + (1 - acc) * 5) * masteredPenalty;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// ---------- App State ----------
const state = {
  mode: "exam",
  hints: localStorage.getItem("phoneme_hints") !== "false",
  smartDrill: localStorage.getItem("phoneme_smart") !== "false",

  exam: {
    paperNum: 1,
    ex1: [], // [{ phoneme, answer, result }]
    ex2: [], // [{ item, group, answer, result }]
    ex3: [], // [{ item, answer, result }] — transcribe front, back & central vowels
    ex4: [], // [{ item, answer, result }] — verb ending pronunciation
    ex5: [], // [{ item, answer, result }] — syllable division
    ex6: [], // [{ item, answer, result }] — word stress
    ex7: [], // [{ item, answer, result }] — sentence intonation
    submitted: false,
    recordedFirst: false,
    lastEx2Focus: 0,
    lastEx3Focus: 0,
    lastEx4Focus: 0
  },

  typing: {
    deckMode: "deck", // deck (all 25) | endless
    queue: [],
    totalInDeck: 25,
    index: 0,
    target: null,
    inputValue: "",
    attempts: 0,
    solved: false,
    revealed: false,
    result: null,
    score: 0,
    streak: 0,
    correctCount: 0,
    answeredCount: 0,
    missedIds: [],
    finished: false
  },

  transcribe: {
    scope: "full", // full | consonants
    queue: [],
    totalInDeck: 0,
    index: 0,
    target: null,
    inputValue: "",
    attempts: 0,
    solved: false,
    score: 0,
    streak: 0,
    correctCount: 0,
    answeredCount: 0,
    missedIndices: [],
    finished: false
  },

  vowels: {
    subMode: "build", // build | type | listen | odd
    slowSpeech: false,
    queue: [],
    totalInDeck: 0,
    index: 0,
    target: null,
    // Build mode fields
    selSymbol: null,
    selQuantity: null,
    selHeight: null,
    selBackness: null,
    selRounding: null,
    activeRow: 0,
    checked: false,
    buildResult: null,
    // Type mode fields
    typeInput: "",
    typeAttempts: 0,
    typeSolved: false,
    typeResult: null,
    // Shared stats
    score: 0,
    streak: 0,
    correctCount: 0,
    answeredCount: 0,
    missedIndices: [],
    finished: false,
    focusIdx: 0,
    listenRound: null, // { quad, options, answerIdx, chosenIdx }
    oddRound: null     // { options, oddIdx, majorityVowel, chosenIdx }
  },

  backVowels: {
    subMode: "sort", // sort | build | type | listen | odd
    slowSpeech: false,
    queue: [],
    totalInDeck: 0,
    index: 0,
    target: null,
    chosen: null,
    // Build mode fields
    selSymbol: null,
    selQuantity: null,
    selHeight: null,
    selBackness: null,
    selRounding: null,
    activeRow: 0,
    checked: false,
    buildResult: null,
    // Type mode fields
    typeInput: "",
    typeAttempts: 0,
    typeSolved: false,
    typeResult: null,
    // Shared stats
    score: 0,
    streak: 0,
    correctCount: 0,
    answeredCount: 0,
    missedIndices: [],
    finished: false,
    focusIdx: 0,
    listenRound: null, // { pair, options, answerIdx, chosenIdx }
    oddRound: null     // { options, oddIdx, majorityVowel, chosenIdx }
  },

  forge: {
    target: null,
    selectedPlace: null,
    selectedManner: null,
    selectedVoicing: null,
    checked: false,
    wasCorrect: false,
    score: 0,
    streak: 0,
    round: 1
  },

  sniper: {
    target: null,
    options: [],
    answeredId: null,
    score: 0,
    streak: 0,
    round: 1
  },

  matrix: {
    queue: [],
    placed: {}, // id -> true
    mistakes: 0,
    openGrid: false,
    peekLevel: 0,
    startedAt: null,
    elapsedSec: 0,
    timerHandle: null,
    finished: false,
    flashSlot: null // { key, type }
  },

  blitz: {
    phase: "ready", // ready | playing | over
    timeLeft: 60,
    timerHandle: null,
    advanceHandle: null,
    score: 0,
    streak: 0,
    bestStreak: 0,
    answered: 0,
    correct: 0,
    question: null,
    chosenIndex: null
  },

  study: {
    selectedId: "b",
    sortMode: "default" // default | weakest
  }
};

// ---------- DOM Elements ----------
const stageEl = document.getElementById("gameStage");
const masteryTextEl = document.getElementById("globalMasteryText");
const hintsToggleBtn = document.getElementById("hintsToggleBtn");
const hintsStateLabel = document.getElementById("hintsStateLabel");
const weakestToggleBtn = document.getElementById("weakestToggleBtn");
const weakestStateLabel = document.getElementById("weakestStateLabel");
const muteBtn = document.getElementById("muteBtn");
const kbdHintEl = document.getElementById("kbdHint");
const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));

// ---------- Helpers ----------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHighlightedExample(p) {
  const idx = p.example.toLowerCase().indexOf(p.highlight.toLowerCase());
  if (idx === -1) return escapeHtml(p.example);
  const before = escapeHtml(p.example.slice(0, idx));
  const match = escapeHtml(p.example.slice(idx, idx + p.highlight.length));
  const after = escapeHtml(p.example.slice(idx + p.highlight.length));
  return `${before}<strong>${match}</strong>${after}`;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function updateGlobalMasteryUI() {
  const count = PHONEMES.filter(p => isMastered(p.id)).length;
  masteryTextEl.textContent = `${count} / ${PHONEMES.length} Mastered`;
}

function syncTopbarControls() {
  hintsStateLabel.textContent = state.hints ? "ON" : "OFF";
  hintsToggleBtn.classList.toggle("off", !state.hints);

  weakestStateLabel.textContent = state.smartDrill ? "ON" : "OFF";
  weakestToggleBtn.classList.toggle("off", !state.smartDrill);

  muteBtn.textContent = sound.muted ? "🔇" : "🔊";
}

function clearTimers() {
  if (state.matrix.timerHandle) {
    clearInterval(state.matrix.timerHandle);
    state.matrix.timerHandle = null;
  }
  if (state.blitz.timerHandle) {
    clearInterval(state.blitz.timerHandle);
    state.blitz.timerHandle = null;
  }
  if (state.blitz.advanceHandle) {
    clearTimeout(state.blitz.advanceHandle);
    state.blitz.advanceHandle = null;
  }
}

function switchMode(newMode) {
  clearTimers();
  state.mode = newMode;

  modeTabs.forEach(btn => {
    const active = btn.dataset.mode === newMode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  if (newMode === "exam") {
    if (state.exam.ex1.length === 0) {
      initExamPaper(true);
    }
    kbdHintEl.textContent = "Mock Exam: Tab between answers • Click Submit Exam to grade all 7 exercises";
  } else if (newMode === "typing") {
    if (!state.typing.target && !state.typing.finished) {
      initTypingSession();
    }
    kbdHintEl.textContent = "Pure Recall: Type all 3 features • Enter submit / next";
  } else if (newMode === "transcribe") {
    if (!state.transcribe.target && !state.transcribe.finished) {
      initTranscribeSession();
    }
    kbdHintEl.textContent = "Use your keyboard + on-screen IPA keys • Enter submit / next";
  } else if (newMode === "vowels") {
    if (!state.vowels.target && !state.vowels.finished && (state.vowels.subMode === "build" || state.vowels.subMode === "type")) {
      initVowelDeckSession();
    } else if (state.vowels.subMode === "listen" && !state.vowels.listenRound) {
      nextVowelListenRound();
    } else if (state.vowels.subMode === "odd" && !state.vowels.oddRound) {
      nextVowelOddRound();
    }
    updateVowelKbdHint();
  } else if (newMode === "backVowels") {
    const bv = state.backVowels;
    if (!bv.target && !bv.finished && (bv.subMode === "sort" || bv.subMode === "build" || bv.subMode === "type")) {
      initBackVowelDeckSession();
    } else if (bv.subMode === "listen" && !bv.listenRound) {
      nextBackVowelListenRound();
    } else if (bv.subMode === "odd" && !bv.oddRound) {
      nextBackVowelOddRound();
    }
    updateBackVowelKbdHint();
  } else if (newMode === "forge") {
    if (!state.forge.target) nextForgeRound(true);
    kbdHintEl.textContent = "Shortcuts: Enter check / next phoneme";
  } else if (newMode === "sniper") {
    if (!state.sniper.target) nextSniperRound(true);
    kbdHintEl.textContent = "Shortcuts: 1–4 choose symbol • Enter next";
  } else if (newMode === "matrix") {
    if (state.matrix.queue.length === 0 && !state.matrix.finished) {
      initMatrixGame();
    } else if (!state.matrix.finished && state.matrix.startedAt) {
      startMatrixTicker();
    }
    kbdHintEl.textContent = "Click the exact (Place × Manner × Voicing) cell on the chart";
  } else if (newMode === "blitz") {
    if (state.blitz.phase === "playing") {
      state.blitz.phase = "ready";
    }
    kbdHintEl.textContent = "Shortcuts: 1–4 rapid-fire answer";
  } else if (newMode === "study") {
    kbdHintEl.textContent = "Click any phoneme in the chart to inspect its articulation";
  }

  render();
}

// ============================================================
// MODE 00: MOCK EXAM (Ex 1: 4 Consonants + Ex 2: 4 Vowels + Ex 3: 4 Transcriptions + Ex 4: 4 Verb Endings + Ex 5: 4 Syllable Divisions + Ex 6: 4 Stress + Ex 7: 4 Intonation)
// Points: Ex 1-3 = 4 pts each, Ex 4-7 = 2 pts each (0.5 per item), total 20
// ============================================================
function normalizeExamTranscriptionIpa(raw) {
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

function gradeExamTranscription(rawInput, item) {
  const norm = normalizeExamTranscriptionIpa(rawInput);
  const expectedNorm = normalizeExamTranscriptionIpa(item.ipa);
  return {
    ok: norm === expectedNorm,
    normalized: norm,
    expected: `[${item.ipa}]`
  };
}

// ---------- Exercise 4: verb endings (-s/-es and -ed) ----------
// sound: "s" | "z" | "iz" (plural/3rd person) ; "t" | "d" | "id" (past tense)
const EXAM_VERB_ENDING_WORDS = {
  s: [
    { word: "stops", ending: "s", sound: "s" }, { word: "walks", ending: "s", sound: "s" },
    { word: "laughs", ending: "s", sound: "s" }, { word: "helps", ending: "s", sound: "s" },
    { word: "hopes", ending: "s", sound: "s" }, { word: "looks", ending: "s", sound: "s" },
    { word: "follows", ending: "s", sound: "z" }, { word: "plays", ending: "s", sound: "z" },
    { word: "opens", ending: "s", sound: "z" }, { word: "reads", ending: "s", sound: "z" },
    { word: "calls", ending: "s", sound: "z" }, { word: "begins", ending: "s", sound: "z" },
    { word: "recharges", ending: "es", sound: "iz" }, { word: "washes", ending: "es", sound: "iz" },
    { word: "watches", ending: "es", sound: "iz" }, { word: "misses", ending: "es", sound: "iz" },
    { word: "judges", ending: "es", sound: "iz" }, { word: "pushes", ending: "es", sound: "iz" },
    { word: "changes", ending: "es", sound: "iz" }, { word: "practices", ending: "es", sound: "iz" },
    { word: "asks", ending: "s", sound: "s" }, { word: "talks", ending: "s", sound: "s" },
    { word: "works", ending: "s", sound: "s" }, { word: "likes", ending: "s", sound: "s" },
    { word: "makes", ending: "s", sound: "s" }, { word: "takes", ending: "s", sound: "s" },
    { word: "sleeps", ending: "s", sound: "s" }, { word: "speaks", ending: "s", sound: "s" },
    { word: "wants", ending: "s", sound: "s" }, { word: "writes", ending: "s", sound: "s" },
    { word: "gets", ending: "s", sound: "s" }, { word: "lives", ending: "s", sound: "z" },
    { word: "goes", ending: "s", sound: "z" }, { word: "learns", ending: "s", sound: "z" },
    { word: "cleans", ending: "s", sound: "z" }, { word: "needs", ending: "s", sound: "z" },
    { word: "brings", ending: "s", sound: "z" }, { word: "runs", ending: "s", sound: "z" },
    { word: "sings", ending: "s", sound: "z" }, { word: "tells", ending: "s", sound: "z" },
    { word: "travels", ending: "s", sound: "z" }, { word: "teaches", ending: "es", sound: "iz" },
    { word: "catches", ending: "es", sound: "iz" }, { word: "finishes", ending: "es", sound: "iz" },
    { word: "passes", ending: "es", sound: "iz" }, { word: "kisses", ending: "es", sound: "iz" },
    { word: "fixes", ending: "es", sound: "iz" }, { word: "relaxes", ending: "es", sound: "iz" },
    { word: "reaches", ending: "es", sound: "iz" }, { word: "discusses", ending: "es", sound: "iz" },
    { word: "brushes", ending: "es", sound: "iz" }
  ],
  ed: [
    { word: "practiced", ending: "ed", sound: "t" }, { word: "asked", ending: "ed", sound: "t" },
    { word: "watched", ending: "ed", sound: "t" }, { word: "washed", ending: "ed", sound: "t" },
    { word: "jumped", ending: "ed", sound: "t" }, { word: "kissed", ending: "ed", sound: "t" },
    { word: "laughed", ending: "ed", sound: "t" }, { word: "helped", ending: "ed", sound: "t" },
    { word: "played", ending: "ed", sound: "d" }, { word: "opened", ending: "ed", sound: "d" },
    { word: "called", ending: "ed", sound: "d" }, { word: "loved", ending: "ed", sound: "d" },
    { word: "followed", ending: "ed", sound: "d" }, { word: "cleaned", ending: "ed", sound: "d" },
    { word: "lived", ending: "ed", sound: "d" }, { word: "rained", ending: "ed", sound: "d" },
    { word: "infatuated", ending: "ed", sound: "id" }, { word: "wanted", ending: "ed", sound: "id" },
    { word: "needed", ending: "ed", sound: "id" }, { word: "painted", ending: "ed", sound: "id" },
    { word: "decided", ending: "ed", sound: "id" }, { word: "visited", ending: "ed", sound: "id" },
    { word: "started", ending: "ed", sound: "id" }, { word: "waited", ending: "ed", sound: "id" },
    { word: "worked", ending: "ed", sound: "t" }, { word: "talked", ending: "ed", sound: "t" },
    { word: "liked", ending: "ed", sound: "t" }, { word: "stopped", ending: "ed", sound: "t" },
    { word: "walked", ending: "ed", sound: "t" }, { word: "looked", ending: "ed", sound: "t" },
    { word: "cooked", ending: "ed", sound: "t" }, { word: "danced", ending: "ed", sound: "t" },
    { word: "finished", ending: "ed", sound: "t" }, { word: "missed", ending: "ed", sound: "t" },
    { word: "cleared", ending: "ed", sound: "d" },
    { word: "showed", ending: "ed", sound: "d" }, { word: "enjoyed", ending: "ed", sound: "d" },
    { word: "learned", ending: "ed", sound: "d" }, { word: "travelled", ending: "ed", sound: "d" },
    { word: "answered", ending: "ed", sound: "d" }, { word: "arrived", ending: "ed", sound: "d" },
    { word: "listened", ending: "ed", sound: "d" }, { word: "stayed", ending: "ed", sound: "d" },
    { word: "ended", ending: "ed", sound: "id" }, { word: "added", ending: "ed", sound: "id" },
    { word: "invited", ending: "ed", sound: "id" }, { word: "attended", ending: "ed", sound: "id" },
    { word: "collected", ending: "ed", sound: "id" }, { word: "protected", ending: "ed", sound: "id" },
    { word: "suggested", ending: "ed", sound: "id" }, { word: "planted", ending: "ed", sound: "id" },
    { word: "expected", ending: "ed", sound: "id" }, { word: "repeated", ending: "ed", sound: "id" }
  ]
};
const EXAM_VERB_SOUNDS = { s: ["s", "z", "iz"], ed: ["t", "d", "id"] };

function examEndingHtml(item) {
  const w = item.word;
  const cut = w.length - item.ending.length;
  return escapeHtml(w.slice(0, cut)) +
    `<u style="text-decoration-thickness:2px;text-underline-offset:4px;">${escapeHtml(w.slice(cut))}</u>`;
}

function gradeVerbEnding(rawInput, item) {
  const norm = String(rawInput || "")
    .toLowerCase()
    .replace(/[\s/\[\]()]+/g, "")
    .replace(/ɪ/g, "i");
  return { ok: norm === item.sound, expected: `/${item.sound.replace("i", "ɪ")}/` };
}

// ---------- Exercise 5: syllable division ----------
// "parts" lists every accepted division; the first one is shown as the answer
const EXAM_SYLLABLE_WORDS = [
  { word: "bestowed", parts: ["be/stowed"] },
  { word: "promotional", parts: ["pro/mo/tion/al"] },
  { word: "commute", parts: ["com/mute"] },
  { word: "carpooling", parts: ["car/pool/ing"] },
  { word: "pollution", parts: ["pol/lu/tion"] },
  { word: "recycle", parts: ["re/cy/cle"] },
  { word: "transport", parts: ["trans/port"] },
  { word: "volunteer", parts: ["vol/un/teer"] },
  { word: "community", parts: ["com/mu/ni/ty"] },
  { word: "environment", parts: ["en/vi/ron/ment"] },
  { word: "education", parts: ["ed/u/ca/tion"] },
  { word: "citizenship", parts: ["cit/i/zen/ship"] },
  { word: "opportunity", parts: ["op/por/tu/ni/ty"] },
  { word: "sustainable", parts: ["sus/tain/a/ble"] },
  { word: "development", parts: ["de/vel/op/ment"] },
  { word: "brainstorm", parts: ["brain/storm"] },
  { word: "remarkable", parts: ["re/mark/a/ble"] },
  { word: "entertainment", parts: ["en/ter/tain/ment"] },
    { word: "sunset", parts: ["sun/set"] }, { word: "rabbit", parts: ["rab/bit"] },
    { word: "window", parts: ["win/dow"] }, { word: "picnic", parts: ["pic/nic"] },
    { word: "monster", parts: ["mon/ster"] }, { word: "napkin", parts: ["nap/kin"] },
    { word: "tennis", parts: ["ten/nis"] }, { word: "doctor", parts: ["doc/tor"] },
    { word: "market", parts: ["mar/ket"] }, { word: "pencil", parts: ["pen/cil"] },
    { word: "classroom", parts: ["class/room"] }, { word: "notebook", parts: ["note/book"] },
    { word: "football", parts: ["foot/ball"] }, { word: "postcard", parts: ["post/card"] },
    { word: "bookshop", parts: ["book/shop"] }, { word: "railway", parts: ["rail/way"] },
    { word: "sister", parts: ["sis/ter"] }, { word: "winter", parts: ["win/ter"] },
    { word: "person", parts: ["per/son"] }, { word: "forget", parts: ["for/get"] },
    { word: "until", parts: ["un/til"] }, { word: "after", parts: ["af/ter"] },
    { word: "invent", parts: ["in/vent"] }, { word: "contain", parts: ["con/tain"] },
    { word: "complete", parts: ["com/plete"] }, { word: "explain", parts: ["ex/plain"] },
    { word: "discuss", parts: ["dis/cuss"] }, { word: "protect", parts: ["pro/tect"] },
    { word: "fantastic", parts: ["fan/tas/tic"] }, { word: "important", parts: ["im/por/tant"] },
    { word: "remember", parts: ["re/mem/ber"] }, { word: "september", parts: ["sep/tem/ber"] },
    { word: "importance", parts: ["im/por/tance"] }, { word: "consistent", parts: ["con/sist/ent"] },
    { word: "attention", parts: ["at/ten/tion"] }, { word: "collection", parts: ["col/lec/tion"] },
    { word: "invention", parts: ["in/ven/tion"] }, { word: "prevention", parts: ["pre/ven/tion"] },
    { word: "destruction", parts: ["de/struc/tion"] }
];
const EXAM_SYLLABLE_FIRST_SET = ["bestowed", "promotional", "commute", "carpooling"];

function gradeSyllableDivision(rawInput, item) {
  const norm = String(rawInput || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/^\/+|\/+$/g, "");
  return { ok: item.parts.includes(norm), expected: item.parts[0] };
}

// ---------- Exercise 6: main word stress ----------
// "marked" lists every accepted placement of the stress mark; the first one is shown as the answer
const EXAM_STRESS_WORDS = [
  { word: "comment", verb: true, marked: ["ˈcomment"] },
  { word: "loveable", marked: ["ˈloveable"] },
  { word: "ethnography", marked: ["ethˈnography"] },
  { word: "camera", marked: ["ˈcamera"] },
  { word: "photograph", marked: ["ˈphotograph"] },
  { word: "photography", marked: ["phoˈtography"] },
  { word: "develop", verb: true, marked: ["deˈvelop"] },
  { word: "recycle", verb: true, marked: ["reˈcycle"] },
  { word: "commute", verb: true, marked: ["comˈmute"] },
  { word: "understand", verb: true, marked: ["underˈstand"] },
  { word: "volunteer", marked: ["volunˈteer"] },
  { word: "education", marked: ["eduˈcation"] },
  { word: "economy", marked: ["eˈconomy"] },
  { word: "economic", marked: ["ecoˈnomic"] },
  { word: "pollution", marked: ["polˈlution", "poˈllution"] },
  { word: "environment", marked: ["enˈvironment"] },
  { word: "opportunity", marked: ["opporˈtunity"] },
  { word: "comfortable", marked: ["ˈcomfortable"] },
    { word: "begin", verb: true, marked: ["beˈgin"] }, { word: "decide", verb: true, marked: ["deˈcide"] },
    { word: "forget", verb: true, marked: ["forˈget"] }, { word: "invite", verb: true, marked: ["inˈvite"] },
    { word: "arrive", verb: true, marked: ["arˈrive", "aˈrrive"] }, { word: "complete", verb: true, marked: ["comˈplete"] },
    { word: "protect", verb: true, marked: ["proˈtect"] }, { word: "discuss", verb: true, marked: ["disˈcuss"] },
    { word: "explain", verb: true, marked: ["exˈplain"] }, { word: "agree", verb: true, marked: ["aˈgree"] },
    { word: "enjoy", verb: true, marked: ["enˈjoy"] }, { word: "repeat", verb: true, marked: ["reˈpeat"] },
    { word: "teacher", marked: ["ˈteacher"] }, { word: "window", marked: ["ˈwindow"] },
    { word: "happy", marked: ["ˈhappy"] }, { word: "student", marked: ["ˈstudent"] },
    { word: "family", marked: ["ˈfamily"] }, { word: "hospital", marked: ["ˈhospital"] },
    { word: "beautiful", marked: ["ˈbeautiful"] }, { word: "interesting", marked: ["ˈinteresting"] },
    { word: "library", marked: ["ˈlibrary"] }, { word: "difficult", marked: ["ˈdifficult"] },
    { word: "banana", marked: ["baˈnana"] }, { word: "computer", marked: ["comˈputer"] },
    { word: "tomorrow", marked: ["toˈmorrow"] }, { word: "important", marked: ["imˈportant"] },
    { word: "remember", marked: ["reˈmember"] }, { word: "together", marked: ["toˈgether"] },
    { word: "fantastic", marked: ["fanˈtastic"] }, { word: "potato", marked: ["poˈtato"] },
    { word: "information", marked: ["inforˈmation"] }, { word: "television", marked: ["teleˈvision", "ˈtelevision"] },
    { word: "communication", marked: ["communiˈcation"] }, { word: "population", marked: ["popuˈlation"] },
    { word: "conversation", marked: ["converˈsation"] }, { word: "biology", marked: ["biˈology"] },
    { word: "geography", marked: ["geˈography"] }, { word: "democratic", marked: ["demoˈcratic"] },
    { word: "scientific", marked: ["scienˈtific"] }, { word: "photographic", marked: ["photoˈgraphic"] },
    { word: "Japanese", marked: ["Japaˈnese"] }, { word: "engineer", marked: ["engiˈneer"] },
    { word: "referendum", marked: ["referenˈdum"] }
];
const EXAM_STRESS_FIRST_SET = ["comment", "loveable", "ethnography", "camera"];

function gradeWordStress(rawInput, item) {
  const norm = String(rawInput || "")
    .toLowerCase()
    .trim()
    .replace(/^to\s+/, "")
    .replace(/['’‘′`´]/g, "ˈ")
    .replace(/\s+/g, "");
  return { ok: item.marked.some(m => m.toLowerCase() === norm), expected: item.marked[0] };
}

// ---------- Exercise 7: intonation + justification ----------
const EXAM_INTONATION_TYPES = {
  command: { dir: "falling", label: "it is a command (imperative)", match: /command|imperative|\border\b|instruction/ },
  exclamation: { dir: "falling", label: "it is an exclamation", match: /exclam/ },
  yesno: { dir: "rising", label: "it is a yes-no question", match: /yes\s*(?:[-/–]|or)?\s*no\b/ },
  wh: { dir: "falling", label: "it is a wh-question", match: /\bwh\b|\bwh[\s-]*(?:question|word)|information question/ },
  statement: { dir: "falling", label: "it is a statement", match: /statement|declarative/ }
};
const EXAM_INTONATION_SENTENCES = [
  { text: "Leave this area right now.", type: "command" },
  { text: "What a wonderful place!", type: "exclamation" },
  { text: "Has Amy passed the exam?", type: "yesno" },
  { text: "Who did she study with?", type: "wh" },
  { text: "Close the window, please.", type: "command" },
  { text: "Turn off your phone.", type: "command" },
  { text: "How beautiful this garden is!", type: "exclamation" },
  { text: "What a great idea!", type: "exclamation" },
  { text: "Do you usually carpool to work?", type: "yesno" },
  { text: "Can you help me with this exercise?", type: "yesno" },
  { text: "Where do you live?", type: "wh" },
  { text: "Why are they leaving so early?", type: "wh" },
  { text: "She works in a public library.", type: "statement" },
  { text: "We recycle paper every week.", type: "statement" }
];

// Each sentence: half the mark for the intonation, half for the justification
function gradeIntonation(rawInput, item) {
  const norm = String(rawInput || "").toLowerCase();
  const rising = /\bris(?:e|es|ing)\b|\brais(?:e|es|ing)\b|↗/.test(norm);
  const falling = /\bfall(?:s|ing)?\b|↘/.test(norm);
  const type = EXAM_INTONATION_TYPES[item.type];
  const dirOk = rising !== falling && (type.dir === "rising" ? rising : falling);
  const named = Object.keys(EXAM_INTONATION_TYPES).filter(k => EXAM_INTONATION_TYPES[k].match.test(norm));
  const whyOk = named.length === 1 && named[0] === item.type;
  const share = (dirOk ? 0.5 : 0) + (whyOk ? 0.5 : 0);
  return { ok: share === 1, share, dirOk, whyOk, expected: `It is ${type.dir} because ${type.label}.` };
}

// Ex 1-3 score 1 point per item; Ex 4 to Ex 7 are worth 2 points each
function scoreExamPaper(ex) {
  const count = list => list.filter(x => x.result && x.result.ok).length;
  const ex1 = count(ex.ex1), ex2 = count(ex.ex2), ex3 = count(ex.ex3);
  const ex4 = count(ex.ex4) * 0.5, ex5 = count(ex.ex5) * 0.5;
  const ex6 = count(ex.ex6) * 0.5;
  const ex7 = ex.ex7.reduce((sum, x) => sum + (x.result ? x.result.share * 0.5 : 0), 0);
  return { ex1, ex2, ex3, ex4, ex5, ex6, ex7, total: ex1 + ex2 + ex3 + ex4 + ex5 + ex6 + ex7 };
}

// Underline the grapheme that spells the tested vowel (first vowel letters by default)
const EXAM_UNDERLINE_OVERRIDES = {
  "stewed|uː": { sub: "ew" },
  "system|ɪ": { sub: "y" }, "system|i": { sub: "y" },
  "pretty|i": { sub: "y", last: true }, "pretty|ɪ": { sub: "y", last: true },
  "father|ə": { sub: "er", last: true },
  "sister|ə": { sub: "er", last: true },
  "teacher|ə": { sub: "er", last: true },
  "doctor|ə": { sub: "or", last: true },
  "zebra|ə": { sub: "a", last: true }
};

function examUnderlineVowelHtml(word, vowel) {
  const w = String(word || "");
  const lower = w.toLowerCase();
  let start = -1, len = 0;
  const ov = EXAM_UNDERLINE_OVERRIDES[`${lower}|${vowel}`];
  if (ov) {
    start = ov.last ? lower.lastIndexOf(ov.sub) : lower.indexOf(ov.sub);
    len = ov.sub.length;
  } else {
    const m = /^(.*?)(?<!q)([aeiou]+)/.exec(lower) || /^(.*?)(y)/.exec(lower);
    if (m) { start = m[1].length; len = m[2].length; }
  }
  if (start < 0) return escapeHtml(w);
  return escapeHtml(w.slice(0, start)) +
    `<u style="text-decoration-thickness:2px;text-underline-offset:4px;">${escapeHtml(w.slice(start, start + len))}</u>` +
    escapeHtml(w.slice(start + len));
}

function initExamPaper(isFirst = false) {
  const ex = state.exam;
  if (!isFirst) ex.paperNum += 1;
  ex.submitted = false;
  ex.recordedFirst = false;
  ex.lastEx2Focus = 0;
  ex.lastEx3Focus = 0;
  ex.lastEx4Focus = 0;

  // Exercise 1: 4 random distinct consonants from the 25 learned consonants
  ex.ex1 = shuffle(PHONEMES).slice(0, 4).map(p => ({
    phoneme: p,
    answer: "",
    result: null
  }));

  // Exercise 2: 4 random words, all distinct vowels, at least one from each group (front, back, central)
  const pickVowelMix = () => {
    const f = shuffle(FRONT_VOWELS), b = shuffle(BACK_VOWEL_IDS), c = shuffle(CENTRAL_VOWEL_IDS);
    const chosen = [
      { vw: f.shift(), group: "front" },
      { vw: b.shift(), group: "back" },
      { vw: c.shift(), group: "central" }
    ];
    const rest = shuffle([
      ...f.map(vw => ({ vw, group: "front" })),
      ...b.map(vw => ({ vw, group: "back" })),
      ...c.map(vw => ({ vw, group: "central" }))
    ]);
    chosen.push(rest[0]);
    return chosen;
  };
  const bankFor = { front: VOWEL_I_WORDS, back: BACK_VOWEL_WORDS, central: CENTRAL_VOWEL_WORDS };

  ex.ex2 = shuffle(pickVowelMix().map(({ vw, group }) => {
    const pool = bankFor[group].filter(w => w.vowel === vw);
    return { item: pool[Math.floor(Math.random() * pool.length)], group, answer: "", result: null };
  }));
  const usedInEx2 = new Set(ex.ex2.map(e => e.item.word.toLowerCase()));

  // Exercise 3: 4 random words to transcribe, same front/back/central mix
  ex.ex3 = shuffle(pickVowelMix().map(({ vw, group }) => {
    const all = EXAM_VOWEL_TRANSCRIPTION_WORDS.filter(w => w.group === group && w.vowel === vw);
    const pool = all.filter(w => !usedInEx2.has(w.word.toLowerCase()));
    const src = pool.length ? pool : all;
    return { item: src[Math.floor(Math.random() * src.length)], answer: "", result: null };
  }));

  // Exercise 4: 4 verb endings = 2 past-tense (-ed) + 2 present (-s/-es), two different sounds in each family
  const ex4Pick = family => shuffle(EXAM_VERB_SOUNDS[family]).slice(0, 2).map(snd => {
    const pool = EXAM_VERB_ENDING_WORDS[family].filter(w => w.sound === snd);
    return { item: pool[Math.floor(Math.random() * pool.length)], answer: "", result: null };
  });
  ex.ex4 = shuffle([...ex4Pick("ed"), ...ex4Pick("s")]);

  // Exercise 5: 4 words to divide into syllables (first paper uses the set from the class exam)
  const ex5Words = isFirst
    ? EXAM_SYLLABLE_FIRST_SET.map(w => EXAM_SYLLABLE_WORDS.find(x => x.word === w))
    : shuffle(EXAM_SYLLABLE_WORDS).slice(0, 4);
  ex.ex5 = ex5Words.map(item => ({ item, answer: "", result: null }));

  // Exercise 6: 4 words to stress (first paper uses the class exam set)
  const ex6Words = isFirst
    ? EXAM_STRESS_FIRST_SET.map(w => EXAM_STRESS_WORDS.find(x => x.word === w))
    : shuffle(EXAM_STRESS_WORDS).slice(0, 4);
  ex.ex6 = ex6Words.map(item => ({ item, answer: "", result: null }));

  // Exercise 7: one command, exclamation, yes-no question and wh-question
  const ex7Items = isFirst
    ? EXAM_INTONATION_SENTENCES.slice(0, 4)
    : shuffle(["command", "exclamation", "yesno", "wh"].map(type =>
        shuffle(EXAM_INTONATION_SENTENCES.filter(x => x.type === type))[0]));
  ex.ex7 = ex7Items.map(item => ({ item, answer: "", result: null }));
}

function submitExamPaper() {
  const ex = state.exam;

  ex.ex1.forEach(entry => {
    entry.result = gradeTypedAnswer(entry.answer, entry.phoneme);
    if (!ex.recordedFirst) {
      recordResult(entry.phoneme.id, entry.result.ok);
    }
  });

  ex.ex2.forEach(entry => {
    entry.result = entry.group === "front"
      ? gradeVowelTypedAnswer(entry.answer, entry.item)
      : entry.group === "central"
        ? gradeCentralVowelTypedAnswer(entry.answer, entry.item)
        : gradeBackVowelTypedAnswer(entry.answer, entry.item);
  });

  ex.ex3.forEach(entry => {
    entry.result = gradeExamTranscription(entry.answer, entry.item);
  });

  ex.ex4.forEach(entry => {
    entry.result = gradeVerbEnding(entry.answer, entry.item);
  });

  ex.ex5.forEach(entry => {
    entry.result = gradeSyllableDivision(entry.answer, entry.item);
  });

  ex.ex6.forEach(entry => {
    entry.result = gradeWordStress(entry.answer, entry.item);
  });
  ex.ex7.forEach(entry => {
    entry.result = gradeIntonation(entry.answer, entry.item);
  });

  ex.submitted = true;
  ex.recordedFirst = true;

  const { total } = scoreExamPaper(ex);

  if (total === 20) sound.playVictory();
  else if (total >= 14) sound.playCorrect(3);
  else sound.playWrong();

  render();
}

function renderExam() {
  const ex = state.exam;
  const score = ex.submitted ? scoreExamPaper(ex) : { ex1: 0, ex2: 0, ex3: 0, ex4: 0, ex5: 0, ex6: 0, ex7: 0, total: 0 };
  const total = score.total;
  const pct = ex.submitted ? Math.round((total / 20) * 100) : null;
  const allVowelInsertKeys = [...FRONT_VOWELS, ...BACK_VOWEL_IDS, ...CENTRAL_VOWEL_IDS];

  const renderEx3ConsKey = sym => {
    const p = PHONEME_BY_ID[sym];
    const voiceCls = p ? (p.voicing === "voiced" ? "voiced-key" : "voiceless-key") : "";
    const titleAttr = p && state.hints ? `title="${escapeHtml(p.symbol)} : ${escapeHtml(formatDescription(p))}"` : "";
    return `<button type="button" class="ipa-key ${voiceCls}" data-exam3-key="${escapeHtml(sym)}" ${titleAttr}>${escapeHtml(sym)}</button>`;
  };

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Paper</span><span class="value">#${ex.paperNum}</span></div>
        <div class="stat-chip"><span class="label">Points</span><span class="value">4 + 4 + 4 + 2 + 2 + 2 + 2 (20 pts)</span></div>
        ${ex.submitted ? `
          <div class="stat-chip streak"><span class="label">Score</span><span class="value">${total} / 20 (${pct}%)</span></div>
        ` : ""}
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="examNewPaperBtn">New Exam Paper</button>
      </div>
    </div>

    ${ex.submitted ? `
      <div class="exam-score-bar">
        <div>
          <div class="prompt-kicker">Exam Graded</div>
          <div class="exam-score-big">${total} / 20 &nbsp;(${pct}%)</div>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-top:2px;">
            Ex 1 (Consonants): <strong>${score.ex1}/4</strong> &nbsp;•&nbsp;
            Ex 2 (Quality &amp; Qty): <strong>${score.ex2}/4</strong> &nbsp;•&nbsp;
            Ex 3 (Transcribe): <strong>${score.ex3}/4</strong> &nbsp;•&nbsp;
            Ex 4 (Verb endings): <strong>${score.ex4}/2</strong> &nbsp;•&nbsp;
            Ex 5 (Syllables): <strong>${score.ex5}/2</strong> &nbsp;•&nbsp;
            Ex 6 (Stress): <strong>${score.ex6}/2</strong> &nbsp;•&nbsp;
            Ex 7 (Intonation): <strong>${score.ex7}/2</strong>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${total < 20 ? `<button class="btn btn-sm" id="examRecheckTopBtn">Re-check Edited Answers</button>` : ""}
          <button class="btn btn-primary btn-sm" id="examNextPaperTopBtn">New Random Exam →</button>
        </div>
      </div>
    ` : ""}

    <form class="exam-sheet" id="examForm" autocomplete="off">
      <!-- Exercise 1 -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 1</span>
            Give the features of these sounds: place and manner of articulation
          </h2>
          <p class="exam-instruction">
            e.g. <code>[f]</code> labiodental fricative voiceless. &nbsp;(4 sounds — no hints)
          </p>
        </div>

        <div class="exam-item-list">
          ${ex.ex1.map((entry, idx) => {
            const r = entry.result;
            const itemCls = ex.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = ex.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-item-row">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${idx + 1}.</span>
                    <span class="ipa-tok">${escapeHtml(entry.phoneme.symbol)}</span>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-exam-ex1="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="place manner voicing..."
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${ex.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${ex.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      <span class="ipa-inline">${escapeHtml(entry.phoneme.symbol)}</span>
                      ${escapeHtml(formatDescription(entry.phoneme))}
                      ${!r.noExtra ? `<span style="opacity:0.85;margin-left:6px;">(extra: "<code>${escapeHtml(r.leftover)}</code>")</span>` : ""}
                    </div>
                    <div class="exam-mini-pills">
                      <span class="mini-pill ${r.placeOk ? "ok" : "bad"}">Place ${r.placeOk ? "✓" : "✗"}</span>
                      <span class="mini-pill ${r.mannerOk ? "ok" : "bad"}">Manner ${r.mannerOk ? "✓" : "✗"}</span>
                      <span class="mini-pill ${r.voicingOk ? "ok" : "bad"}">Voicing ${r.voicingOk ? "✓" : "✗"}</span>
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
            Determine the phonetic symbol for each of the sounds in the words below, and state its quality and quantity.
          </h2>
          <p class="exam-instruction">
            e.g. <code>geese [i:]: close front unrounded (long)</code> &nbsp;— 4 words from learned front, back &amp; central vowels only.
          </p>
        </div>

        <div class="vbuild-quick-keys" style="justify-content:flex-start;">
          <span style="font-size:0.74rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Insert vowel:</span>
          ${allVowelInsertKeys.map(vw => `
            <button type="button" class="ipa-key vowel-key" style="height:34px;min-width:42px;font-size:0.96rem;" data-exam-insert="[${escapeHtml(vw)}]: ">[${escapeHtml(vw)}]</button>
          `).join("")}
        </div>

        <div class="exam-item-list">
          ${ex.ex2.map((entry, idx) => {
            const r = entry.result;
            const itemCls = ex.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = ex.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            const modelAns = entry.group === "front"
              ? formatVowelAnswer(entry.item)
              : entry.group === "central"
                ? formatCentralVowelAnswer(entry.item)
                : formatBackVowelAnswer(entry.item);
            return `
              <div class="${itemCls}">
                <div class="exam-item-row">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${idx + 1}.</span>
                    <span>${examUnderlineVowelHtml(entry.item.word, entry.item.vowel)}</span>
                    <button
                      type="button"
                      class="icon-btn"
                      style="width:28px;height:28px;font-size:0.78rem;"
                      data-exam-speak="${idx}"
                      title="Hear pronunciation"
                    >🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-exam-ex2="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="[symbol]: height position rounding long/short..."
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${ex.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${ex.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      <span class="ipa-inline">${escapeHtml(modelAns)}</span>
                      ${!r.noExtra ? `<span style="opacity:0.85;margin-left:6px;">(extra: "<code>${escapeHtml(r.leftover)}</code>")</span>` : ""}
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

      <!-- Exercise 3: Transcribe (Front, Back & Central Vowels) -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 3</span>
            Transcribe the following words (front, back &amp; central vowels only)
          </h2>
          <p class="exam-instruction">
            Click a box and use the on-screen IPA keyboard below (or type directly). e.g. <code>geese → [gi:s]</code>, <code>car → [ka:]</code>
          </p>
        </div>

        <div class="exam-item-list">
          ${ex.ex3.map((entry, idx) => {
            const r = entry.result;
            const itemCls = ex.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = ex.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-item-row">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${idx + 1}.</span>
                    <span>${escapeHtml(entry.item.word)}</span>
                    <button
                      type="button"
                      class="icon-btn"
                      style="width:28px;height:28px;font-size:0.78rem;"
                      data-exam-speak3="${idx}"
                      title="Hear pronunciation"
                    >🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-exam-ex3="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="[IPA transcription...]"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${ex.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${ex.submitted ? `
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

        <div class="ipa-keyboard" style="max-width:100%;" aria-label="Mock Exam Exercise 3 On-Screen IPA Keyboard">
          <div class="kb-section">
            <div class="kb-section-title">
              <span>Learned Vowels Only (4 Front + 5 Back + 3 Central)</span>
              <span>Click any key to insert into focused Ex 3 box</span>
            </div>
            <div class="kb-row">
              <span class="kb-row-label">Front Vowels</span>
              <div class="kb-keys">
                ${FRONT_VOWELS.map(vw => `<button type="button" class="ipa-key vowel-key" data-exam3-key="${escapeHtml(vw)}">${escapeHtml(vw)}</button>`).join("")}
              </div>
            </div>
            <div class="kb-row">
              <span class="kb-row-label">Back Vowels</span>
              <div class="kb-keys">
                ${BACK_VOWEL_IDS.map(vw => `<button type="button" class="ipa-key vowel-key" data-exam3-key="${escapeHtml(vw)}">${escapeHtml(vw)}</button>`).join("")}
              </div>
            </div>
            <div class="kb-row">
              <span class="kb-row-label">Central Vowels</span>
              <div class="kb-keys">
                ${CENTRAL_VOWEL_IDS.map(vw => `<button type="button" class="ipa-key vowel-key" data-exam3-key="${escapeHtml(vw)}">${escapeHtml(vw)}</button>`).join("")}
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
                  ${row.keys.map(renderEx3ConsKey).join("")}
                </div>
              </div>
            `).join("")}
          </div>

          <div class="kb-action-bar">
            <div class="kb-action-group">
              <button type="button" class="ipa-key action-key" id="exam3BsBtn">⌫ Backspace</button>
              <button type="button" class="ipa-key action-key danger" id="exam3ClearBtn">Clear</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Exercise 4: Verb endings -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 4</span>
            Give the right pronunciation of these verb endings (2 pts)
          </h2>
          <p class="exam-instruction">
            Write the sound of the underlined ending. e.g. <code>/s/</code>, <code>/z/</code>, <code>/ɪz/</code>, <code>/d/</code>, <code>/t/</code>, <code>/ɪd/</code>
          </p>
        </div>

        <div class="vbuild-quick-keys" style="justify-content:flex-start;">
          <span style="font-size:0.74rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Insert ending:</span>
          ${["s", "z", "ɪz", "t", "d", "ɪd"].map(snd => `
            <button type="button" class="ipa-key vowel-key" style="height:34px;min-width:42px;font-size:0.96rem;" data-exam-insert4="/${escapeHtml(snd)}/">/${escapeHtml(snd)}/</button>
          `).join("")}
        </div>

        <div class="exam-item-list">
          ${ex.ex4.map((entry, idx) => {
            const r = entry.result;
            const itemCls = ex.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = ex.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-item-row">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${String.fromCharCode(97 + idx)}.</span>
                    <span>${examEndingHtml(entry.item)}</span>
                    <button
                      type="button"
                      class="icon-btn"
                      style="width:28px;height:28px;font-size:0.78rem;"
                      data-exam-speak4="${idx}"
                      title="Hear pronunciation"
                    >🔊</button>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-exam-ex4="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="/ ... /"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${ex.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${ex.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      ${escapeHtml(entry.item.word)} → <span class="ipa-inline">${escapeHtml(r.expected)}</span>
                    </div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <!-- Exercise 5: Syllable division -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 5</span>
            Divide these words into syllables using (/) (2 pts)
          </h2>
          <p class="exam-instruction">
            e.g. <code>Hap/py</code>
          </p>
        </div>

        <div class="exam-item-list">
          ${ex.ex5.map((entry, idx) => {
            const r = entry.result;
            const itemCls = ex.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = ex.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-item-row is-wide">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${String.fromCharCode(97 + idx)}.</span>
                    <span>${escapeHtml(entry.item.word)}</span>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-exam-ex5="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="type the word with / ..."
                    aria-label="Divide ${escapeHtml(entry.item.word)} into syllables"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${ex.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${ex.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      <span class="ipa-inline">${escapeHtml(r.expected)}</span>
                    </div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <!-- Exercise 6 -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 6</span>
            Indicate the main stress: put (ˈ) before the stressed syllable (2 pts)
          </h2>
          <p class="exam-instruction">
            e.g. to <code>proˈceed</code> &nbsp;(you can type an apostrophe <code>'</code>)
          </p>
        </div>

        <div class="exam-item-list">
          ${ex.ex6.map((entry, idx) => {
            const r = entry.result;
            const itemCls = ex.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = ex.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-item-row is-wide">
                  <div class="exam-prompt-token">
                    <span class="idx-dot">${String.fromCharCode(97 + idx)}.</span>
                    <span>${entry.item.verb ? "to " : ""}${escapeHtml(entry.item.word)}</span>
                  </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-exam-ex6="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="type the word with ' before the stress"
                    aria-label="Mark the stress in ${escapeHtml(entry.item.word)}"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${ex.submitted && r.ok ? "readonly" : ""}
                  />
                </div>
                ${ex.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      <span class="ipa-inline">${escapeHtml(r.expected)}</span>
                    </div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <!-- Exercise 7 -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 7</span>
            Indicate the intonation in these sentences and justify your answers (2 pts)
          </h2>
          <p class="exam-instruction">
            e.g. <em>Did he see Alex yesterday?</em> It is rising because it is a yes-no question.
          </p>
        </div>

        <div class="exam-item-list">
          ${ex.ex7.map((entry, idx) => {
            const r = entry.result;
            const itemCls = ex.submitted ? (r.ok ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
            const inpCls = ex.submitted ? (r.ok ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";
            return `
              <div class="${itemCls}">
                <div class="exam-prompt-token" style="margin-bottom:8px;">
                  <span class="idx-dot">${idx + 1}.</span>
                  <span>${escapeHtml(entry.item.text)}</span>
                </div>
                  <input
                    type="text"
                    class="${inpCls}"
                    data-exam-ex7="${idx}"
                    value="${escapeHtml(entry.answer)}"
                    placeholder="It is ... because it is ..."
                    aria-label="Intonation and reason for: ${escapeHtml(entry.item.text)}"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    ${ex.submitted && r.ok ? "readonly" : ""}
                  />
                ${ex.submitted ? `
                  <div class="exam-correction ${r.ok ? "ok" : "bad"}">
                    <div>
                      <strong>${r.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                      ${escapeHtml(r.expected)}
                      ${r.ok ? "" : `<br>Intonation ${r.dirOk ? "✓" : "✗"} &nbsp; Justification ${r.whyOk ? "✓" : "✗"}`}
                    </div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <div class="exam-actions-bar">
        <div style="font-size:0.84rem;color:var(--text-muted);">
          ${ex.submitted
            ? (total === 20
              ? "Perfect 20/20! Generate a fresh exam paper whenever you're ready."
              : "Edit any red answers and click <strong>Re-check Exam</strong> to practice fixing them.")
            : "Fill in all 28 answers, then click <strong>Submit Exam</strong> to grade."}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn" id="examResetBottomBtn">New Exam Paper</button>
          <button type="submit" class="btn btn-primary" id="examSubmitBtn">
            ${ex.submitted ? "Re-check Exam ✓" : "Submit Exam ✓"}
          </button>
        </div>
      </div>
    </form>
  `;

  // Wire Exercise 1 inputs
  stageEl.querySelectorAll("[data-exam-ex1]").forEach(inp => {
    const idx = Number(inp.dataset.examEx1);
    inp.addEventListener("input", e => {
      state.exam.ex1[idx].answer = e.target.value;
    });
  });

  // Wire Exercise 2 inputs + focus tracking for quick vowel symbol insert
  const ex2Inputs = Array.from(stageEl.querySelectorAll("[data-exam-ex2]"));
  ex2Inputs.forEach(inp => {
    const idx = Number(inp.dataset.examEx2);
    inp.addEventListener("focus", () => {
      state.exam.lastEx2Focus = idx;
    });
    inp.addEventListener("input", e => {
      state.exam.ex2[idx].answer = e.target.value;
    });
  });

  // Wire quick-insert vowel buttons
  stageEl.querySelectorAll("[data-exam-insert]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const targetInp = ex2Inputs[state.exam.lastEx2Focus] || ex2Inputs.find(el => !el.readOnly);
      if (!targetInp || targetInp.readOnly) return;
      const idx = Number(targetInp.dataset.examEx2);
      const txt = btn.dataset.examInsert;
      const start = targetInp.selectionStart ?? targetInp.value.length;
      const end = targetInp.selectionEnd ?? targetInp.value.length;
      targetInp.value = targetInp.value.slice(0, start) + txt + targetInp.value.slice(end);
      state.exam.ex2[idx].answer = targetInp.value;
      const pos = start + txt.length;
      targetInp.focus();
      targetInp.setSelectionRange(pos, pos);
      sound.playTick();
    });
  });

  // Wire speaker buttons for Exercise 2 words
  stageEl.querySelectorAll("[data-exam-speak]").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.examSpeak);
      const entry = state.exam.ex2[idx];
      if (!entry) return;
      speakWord(entry.item.word, 0.88, entry.group === "front" ? "en-US" : "en-GB");
    });
  });

  // Wire Exercise 3 inputs + on-screen IPA keyboard
  const ex3Inputs = Array.from(stageEl.querySelectorAll("[data-exam-ex3]"));
  ex3Inputs.forEach(inp => {
    const idx = Number(inp.dataset.examEx3);
    inp.addEventListener("focus", () => {
      state.exam.lastEx3Focus = idx;
    });
    inp.addEventListener("input", e => {
      state.exam.ex3[idx].answer = e.target.value;
    });
  });

  const getActiveEx3 = () => ex3Inputs[state.exam.lastEx3Focus] || ex3Inputs.find(el => !el.readOnly);

  stageEl.querySelectorAll("[data-exam3-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = getActiveEx3();
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.examEx3);
      const txt = btn.dataset.exam3Key;
      const start = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      target.value = target.value.slice(0, start) + txt + target.value.slice(end);
      state.exam.ex3[idx].answer = target.value;
      const pos = start + txt.length;
      target.focus();
      target.setSelectionRange(pos, pos);
      sound.playTick();
    });
  });

  const ex3BsBtn = document.getElementById("exam3BsBtn");
  ex3BsBtn.addEventListener("mousedown", e => e.preventDefault());
  ex3BsBtn.addEventListener("click", () => {
    const target = getActiveEx3();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.examEx3);
    const s = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    if (s !== end) {
      target.value = target.value.slice(0, s) + target.value.slice(end);
      target.setSelectionRange(s, s);
    } else if (s > 0) {
      target.value = target.value.slice(0, s - 1) + target.value.slice(end);
      target.setSelectionRange(s - 1, s - 1);
    }
    state.exam.ex3[idx].answer = target.value;
    target.focus();
    sound.playTick();
  });

  const ex3ClearBtn = document.getElementById("exam3ClearBtn");
  ex3ClearBtn.addEventListener("mousedown", e => e.preventDefault());
  ex3ClearBtn.addEventListener("click", () => {
    const target = getActiveEx3();
    if (!target || target.readOnly) return;
    const idx = Number(target.dataset.examEx3);
    target.value = "";
    state.exam.ex3[idx].answer = "";
    target.focus();
    sound.playTick();
  });

  stageEl.querySelectorAll("[data-exam-speak3]").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.examSpeak3);
      const entry = state.exam.ex3[idx];
      if (!entry) return;
      speakWord(entry.item.word, 0.88, entry.item.group === "front" ? "en-US" : "en-GB");
    });
  });

  // Wire Exercise 4 inputs + quick-insert ending buttons
  const ex4Inputs = Array.from(stageEl.querySelectorAll("[data-exam-ex4]"));
  ex4Inputs.forEach(inp => {
    const idx = Number(inp.dataset.examEx4);
    inp.addEventListener("focus", () => {
      state.exam.lastEx4Focus = idx;
    });
    inp.addEventListener("input", e => {
      state.exam.ex4[idx].answer = e.target.value;
    });
  });

  stageEl.querySelectorAll("[data-exam-insert4]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const target = ex4Inputs[state.exam.lastEx4Focus] || ex4Inputs.find(el => !el.readOnly);
      if (!target || target.readOnly) return;
      const idx = Number(target.dataset.examEx4);
      target.value = btn.dataset.examInsert4;
      state.exam.ex4[idx].answer = target.value;
      target.focus();
      sound.playTick();
    });
  });

  stageEl.querySelectorAll("[data-exam-speak4]").forEach(btn => {
    btn.addEventListener("click", () => {
      const entry = state.exam.ex4[Number(btn.dataset.examSpeak4)];
      if (entry) speakWord(entry.item.word, 0.88, "en-GB");
    });
  });

  // Wire Exercise 5 inputs
  stageEl.querySelectorAll("[data-exam-ex5]").forEach(inp => {
    const idx = Number(inp.dataset.examEx5);
    inp.addEventListener("input", e => {
      state.exam.ex5[idx].answer = e.target.value;
    });
  });

  // Wire Exercise 6 and 7 inputs
  [6, 7].forEach(n => {
    stageEl.querySelectorAll(`[data-exam-ex${n}]`).forEach((inp, idx) => {
      inp.addEventListener("input", e => {
        state.exam[`ex${n}`][idx].answer = e.target.value;
      });
    });
  });

  // Form submit
  document.getElementById("examForm").addEventListener("submit", e => {
    e.preventDefault();
    submitExamPaper();
  });

  // New Exam Paper buttons
  const startFreshPaper = () => {
    initExamPaper(false);
    sound.playTick();
    render();
    const firstInp = stageEl.querySelector("[data-exam-ex1='0']");
    if (firstInp) firstInp.focus();
  };

  document.getElementById("examNewPaperBtn").addEventListener("click", startFreshPaper);
  document.getElementById("examResetBottomBtn").addEventListener("click", startFreshPaper);
  const topNext = document.getElementById("examNextPaperTopBtn");
  if (topNext) topNext.addEventListener("click", startFreshPaper);
  const topRecheck = document.getElementById("examRecheckTopBtn");
  if (topRecheck) topRecheck.addEventListener("click", submitExamPaper);
}

// ============================================================
// MODE 0: TYPE EXAM (Pure No-Hint Free Recall)
// ============================================================
const PLACE_PATTERNS = [
  { canonical: "Palato-alveolar", regex: /\bpalato[\s-]?alveolar\b/i },
  { canonical: "Labiodental", regex: /\blabio[\s-]?dental\b/i },
  { canonical: "Interdental", regex: /\binter[\s-]?dental\b/i },
  { canonical: "Bilabial", regex: /\bbilabial\b/i },
  { canonical: "Alveolar", regex: /\balveolar\b/i },
  { canonical: "Palatal", regex: /\bpalatal\b/i },
  { canonical: "Velar", regex: /\bvelar\b/i },
  { canonical: "Glottal", regex: /\bglottal\b/i }
];

const MANNER_PATTERNS = [
  { canonical: "oral stop", regex: /\boral\s+stop\b/i },
  { canonical: "nasal stop", regex: /\bnasal\s+stop\b/i },
  { canonical: "fricative", regex: /\bfricative\b/i },
  { canonical: "affricate", regex: /\baffricate\b/i },
  { canonical: "lateral", regex: /\blateral\b/i },
  { canonical: "rolled", regex: /\brolled\b/i },
  { canonical: "glide", regex: /\bglide\b/i }
];

const VOICING_PATTERNS = [
  { canonical: "voiceless", regex: /\bvoiceless\b/i },
  { canonical: "voiced", regex: /\bvoiced\b/i }
];

function gradeTypedAnswer(rawInput, target) {
  let cleaned = String(rawInput || "")
    .toLowerCase()
    .replace(/[,:;./()[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  let working = cleaned;

  let foundPlace = null;
  for (const p of PLACE_PATTERNS) {
    if (p.regex.test(working)) {
      foundPlace = p.canonical;
      working = working.replace(p.regex, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  let foundManner = null;
  for (const m of MANNER_PATTERNS) {
    if (m.regex.test(working)) {
      foundManner = m.canonical;
      working = working.replace(m.regex, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  let foundVoicing = null;
  for (const v of VOICING_PATTERNS) {
    if (v.regex.test(working)) {
      foundVoicing = v.canonical;
      working = working.replace(v.regex, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  const leftover = working.replace(/^-+|-+$/g, "").trim();
  const placeOk = foundPlace === target.place;
  const mannerOk = foundManner === target.manner;
  const voicingOk = foundVoicing === target.voicing;
  const noExtra = leftover.length === 0;
  const ok = placeOk && mannerOk && voicingOk && noExtra;

  return {
    ok,
    placeOk,
    mannerOk,
    voicingOk,
    noExtra,
    foundPlace,
    foundManner,
    foundVoicing,
    leftover
  };
}

function initTypingSession(customIds = null) {
  const tp = state.typing;
  tp.score = 0;
  tp.streak = 0;
  tp.correctCount = 0;
  tp.answeredCount = 0;
  tp.missedIds = [];
  tp.finished = false;
  tp.attempts = 0;
  tp.solved = false;
  tp.revealed = false;
  tp.result = null;
  tp.inputValue = "";
  tp.index = 0;

  if (tp.deckMode === "deck") {
    const ids = customIds && customIds.length > 0
      ? shuffle(customIds)
      : shuffle(PHONEMES.map(p => p.id));
    tp.queue = ids;
    tp.totalInDeck = ids.length;
    tp.target = PHONEME_BY_ID[tp.queue[0]];
  } else {
    tp.queue = [];
    tp.totalInDeck = 0;
    tp.target = pickNextPhoneme();
  }
}

function advanceTypingCard() {
  const tp = state.typing;
  tp.attempts = 0;
  tp.solved = false;
  tp.revealed = false;
  tp.result = null;
  tp.inputValue = "";

  if (tp.deckMode === "deck") {
    tp.index += 1;
    if (tp.index >= tp.queue.length) {
      tp.finished = true;
      sound.playVictory();
      render();
      return;
    }
    tp.target = PHONEME_BY_ID[tp.queue[tp.index]];
  } else {
    tp.index += 1;
    tp.target = pickNextPhoneme(tp.target ? tp.target.id : null);
  }

  sound.playTick();
  render();
}

function revealTypingAnswer() {
  const tp = state.typing;
  if (tp.finished || tp.solved || tp.revealed) return;
  if (tp.attempts === 0) {
    tp.answeredCount += 1;
    recordResult(tp.target.id, false);
    tp.streak = 0;
    if (!tp.missedIds.includes(tp.target.id)) {
      tp.missedIds.push(tp.target.id);
    }
  }
  tp.revealed = true;
  if (!tp.result) {
    tp.result = gradeTypedAnswer(tp.inputValue, tp.target);
  }
  sound.playWrong();
  render();
}

function submitTypingAnswer(rawValue) {
  const tp = state.typing;
  if (tp.finished) return;

  if (tp.solved || tp.revealed) {
    advanceTypingCard();
    return;
  }

  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return;

  tp.inputValue = rawValue;
  const isFirstAttempt = tp.attempts === 0;
  tp.attempts += 1;

  const res = gradeTypedAnswer(trimmed, tp.target);
  tp.result = res;

  if (isFirstAttempt) {
    tp.answeredCount += 1;
    recordResult(tp.target.id, res.ok);
  }

  if (res.ok) {
    tp.solved = true;
    if (isFirstAttempt) {
      tp.correctCount += 1;
      tp.streak += 1;
      tp.score += 150 + Math.min(tp.streak - 1, 6) * 25;
    } else {
      tp.score += 75;
    }
    sound.playCorrect(Math.max(1, tp.streak));
  } else {
    if (isFirstAttempt) {
      tp.streak = 0;
      if (!tp.missedIds.includes(tp.target.id)) {
        tp.missedIds.push(tp.target.id);
      }
    }
    sound.playWrong();
  }

  render();
}

function renderTyping() {
  const tp = state.typing;

  if (tp.finished) {
    const acc = tp.answeredCount > 0
      ? Math.round((tp.correctCount / tp.answeredCount) * 100)
      : 0;
    const missedPhonemes = tp.missedIds.map(id => PHONEME_BY_ID[id]).filter(Boolean);

    stageEl.innerHTML = `
      <div class="summary-panel">
        <div class="no-hint-pill">No-Hint Typing Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">Correct</span><span class="value">${tp.correctCount} / ${tp.answeredCount}</span></div>
          <div class="stat-chip"><span class="label">Score</span><span class="value">${tp.score}</span></div>
          <div class="stat-chip"><span class="label">Missed</span><span class="value">${missedPhonemes.length}</span></div>
        </div>
        ${missedPhonemes.length > 0 ? `
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Review what you missed:</div>
          <div class="missed-list">
            ${missedPhonemes.map(p => `
              <div class="missed-item">
                <strong>${escapeHtml(p.symbol)}</strong> : ${escapeHtml(formatDescription(p))}
              </div>
            `).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Flawless run! Every single consonant nailed from pure memory.</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedPhonemes.length > 0 ? `
            <button class="btn btn-primary" id="typingDrillMissedBtn">Drill Missed Only (${missedPhonemes.length})</button>
          ` : ""}
          <button class="btn ${missedPhonemes.length === 0 ? "btn-primary" : ""}" id="typingNewDeckBtn">New Full 25-Card Run</button>
        </div>
      </div>
    `;

    const drillBtn = document.getElementById("typingDrillMissedBtn");
    if (drillBtn) {
      drillBtn.addEventListener("click", () => {
        initTypingSession([...tp.missedIds]);
        sound.playTick();
        render();
      });
    }
    document.getElementById("typingNewDeckBtn").addEventListener("click", () => {
      initTypingSession();
      sound.playTick();
      render();
    });
    return;
  }

  const t = tp.target;
  const r = tp.result;
  const done = tp.solved || tp.revealed;
  const hasAttempt = tp.attempts > 0 || tp.revealed;
  const inputCls = tp.solved
    ? "typing-input is-ok"
    : (hasAttempt ? "typing-input is-bad" : "typing-input");
  const progressLabel = tp.deckMode === "deck"
    ? `${tp.index + 1} / ${tp.totalInDeck}`
    : `#${tp.index + 1}`;

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">${tp.deckMode === "deck" ? "Card" : "Round"}</span><span class="value">${progressLabel}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${tp.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${tp.streak}</span></div>
        <div class="stat-chip"><span class="label">1st-Try Acc</span><span class="value">${tp.answeredCount > 0 ? `${Math.round((tp.correctCount / tp.answeredCount) * 100)}%` : "—"}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="typingDeckToggle">
          ${tp.deckMode === "deck" ? "Mode: All 25 Deck" : "Mode: Endless"}
        </button>
        <button class="btn btn-sm" id="typingRestartBtn">Restart</button>
      </div>
    </div>

    <div class="prompt-card">
      <span class="no-hint-pill">No Hints • Pure Recall</span>
      <div class="ipa-hero">${escapeHtml(t.symbol)}</div>
    </div>

    <form class="typing-form" id="typingForm" autocomplete="off">
      <input
        id="typingInput"
        class="${inputCls}"
        type="text"
        value="${escapeHtml(tp.inputValue)}"
        placeholder="Type full answer..."
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        ${done ? "readonly" : ""}
      />
      <button class="btn btn-primary" type="submit" id="typingSubmitBtn">
        ${done ? "Next →" : (tp.attempts > 0 ? "Retry" : "Check")}
      </button>
      ${!done && tp.attempts > 0 ? `
        <button class="btn" type="button" id="typingSkipBtn">Skip →</button>
      ` : ""}
    </form>

    ${hasAttempt ? `
      <div class="feedback-banner ${tp.solved ? "ok" : "bad"}" style="max-width:720px;width:100%;margin:0 auto;">
        <div>
          ${tp.solved ? `
            <strong>${tp.attempts === 1 ? "Exact match!" : `Got it on attempt #${tp.attempts}!`}</strong>
            <span class="ipa-inline">${escapeHtml(t.symbol)}</span> : ${escapeHtml(formatDescription(t))}
          ` : `
            <strong>Not quite (attempt #${tp.attempts}) — Answer:</strong>
            <span class="ipa-inline">${escapeHtml(t.symbol)}</span> : ${escapeHtml(formatDescription(t))}
            ${!r.noExtra ? `<div style="font-size:0.82rem;margin-top:4px;opacity:0.9;">Check spelling / extra text: "<code>${escapeHtml(r.leftover)}</code>"</div>` : ""}
          `}
        </div>
        <div style="font-size:0.82rem;opacity:0.85;">
          ${done ? "Press <strong>Enter</strong> for next" : "Retype and press <strong>Enter</strong>"}
        </div>
      </div>

      <div class="typing-breakdown">
        <div class="breakdown-card ${r.placeOk ? "ok" : "bad"}">
          <span class="bd-label">Place ${r.placeOk ? "✓" : "✗"}</span>
          <span class="bd-val">${escapeHtml(t.place)}</span>
        </div>
        <div class="breakdown-card ${r.mannerOk ? "ok" : "bad"}">
          <span class="bd-label">Manner ${r.mannerOk ? "✓" : "✗"}</span>
          <span class="bd-val">${escapeHtml(t.manner)}</span>
        </div>
        <div class="breakdown-card ${r.voicingOk ? "ok" : "bad"}">
          <span class="bd-label">Voicing ${r.voicingOk ? "✓" : "✗"}</span>
          <span class="bd-val">${escapeHtml(t.voicing)}</span>
        </div>
      </div>
    ` : `
      <div style="text-align:center;color:var(--text-dim);font-size:0.84rem;">
        Type the full classification from memory and press <strong>Enter</strong>.
      </div>
    `}
  `;

  const inputEl = document.getElementById("typingInput");
  const formEl = document.getElementById("typingForm");

  if (!done && inputEl) {
    inputEl.focus();
    const len = inputEl.value.length;
    inputEl.setSelectionRange(len, len);
    inputEl.addEventListener("input", e => {
      state.typing.inputValue = e.target.value;
    });
  } else if (done) {
    const submitBtn = document.getElementById("typingSubmitBtn");
    if (submitBtn) submitBtn.focus();
  }

  formEl.addEventListener("submit", e => {
    e.preventDefault();
    submitTypingAnswer(inputEl ? inputEl.value : state.typing.inputValue);
  });

  const skipBtn = document.getElementById("typingSkipBtn");
  if (skipBtn) {
    skipBtn.addEventListener("click", advanceTypingCard);
  }

  document.getElementById("typingDeckToggle").addEventListener("click", () => {
    state.typing.deckMode = state.typing.deckMode === "deck" ? "endless" : "deck";
    initTypingSession();
    sound.playTick();
    render();
  });

  document.getElementById("typingRestartBtn").addEventListener("click", () => {
    initTypingSession();
    sound.playTick();
    render();
  });
}

// ============================================================
// MODE 0B: TRANSCRIBE (English Words -> IPA with On-Screen Keyboard)
// ============================================================
function normalizeIpa(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[\s/[\]().,ˈˌ͜͡-]+/g, "")
    .replace(/ɡ/g, "g")
    .replace(/ɹ/g, "r")
    .replace(/:/g, "ː")
    .trim();
}

function gradeTranscription(rawInput, item, scope) {
  const normalized = normalizeIpa(rawInput);
  const validList = scope === "consonants" ? item.consonants : item.accepted;
  const ok = validList.some(v => normalizeIpa(v) === normalized);
  return {
    ok,
    normalized,
    expected: scope === "consonants" ? item.consonants[0] : item.ipa,
    acceptedDisplay: scope === "consonants"
      ? item.consonants.map(c => `[${c}]`).join(" or ")
      : `/${item.ipa}/`
  };
}

function speakWord(word, rate = 0.88, lang = "en-US") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = lang;
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang.toLowerCase()));
    if (match) utter.voice = match;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

const SESSION_WORD_LIMIT = 40;

function initTranscribeSession(customIndices = null) {
  const tr = state.transcribe;
  tr.score = 0;
  tr.streak = 0;
  tr.correctCount = 0;
  tr.answeredCount = 0;
  tr.missedIndices = [];
  tr.finished = false;
  tr.attempts = 0;
  tr.solved = false;
  tr.inputValue = "";
  tr.index = 0;

  const indices = customIndices && customIndices.length > 0
    ? shuffle(customIndices)
    : shuffle(TRANSCRIPTION_WORDS.map((_, idx) => idx)).slice(0, SESSION_WORD_LIMIT);

  tr.queue = indices;
  tr.totalInDeck = indices.length;
  tr.target = TRANSCRIPTION_WORDS[tr.queue[0]];
}

function advanceTranscribeCard() {
  const tr = state.transcribe;
  tr.attempts = 0;
  tr.solved = false;
  tr.inputValue = "";
  tr.index += 1;

  if (tr.index >= tr.queue.length) {
    tr.finished = true;
    sound.playVictory();
    render();
    return;
  }

  tr.target = TRANSCRIPTION_WORDS[tr.queue[tr.index]];
  sound.playTick();
  render();
}

function submitTranscription(rawValue) {
  const tr = state.transcribe;
  if (tr.finished) return;

  if (tr.solved) {
    advanceTranscribeCard();
    return;
  }

  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return;

  tr.inputValue = rawValue;
  const isFirstAttempt = tr.attempts === 0;
  tr.attempts += 1;

  const res = gradeTranscription(trimmed, tr.target, tr.scope);

  if (isFirstAttempt) {
    tr.answeredCount += 1;
    if (Array.isArray(tr.target.focus)) {
      tr.target.focus.forEach(pid => {
        if (PHONEME_BY_ID[pid]) recordResult(pid, res.ok);
      });
    }
  }

  if (res.ok) {
    tr.solved = true;
    if (isFirstAttempt) {
      tr.correctCount += 1;
      tr.streak += 1;
      tr.score += 150 + Math.min(tr.streak - 1, 6) * 25;
    } else {
      tr.score += 75;
    }
    sound.playCorrect(Math.max(1, tr.streak));
  } else {
    if (isFirstAttempt) {
      tr.streak = 0;
      const wordIdx = tr.queue[tr.index];
      if (!tr.missedIndices.includes(wordIdx)) {
        tr.missedIndices.push(wordIdx);
      }
    }
    sound.playWrong();
  }

  render();
}

function renderTranscribe() {
  const tr = state.transcribe;

  if (tr.finished) {
    const acc = tr.answeredCount > 0
      ? Math.round((tr.correctCount / tr.answeredCount) * 100)
      : 0;
    const missedWords = tr.missedIndices
      .map(idx => TRANSCRIPTION_WORDS[idx])
      .filter(Boolean);

    stageEl.innerHTML = `
      <div class="summary-panel">
        <div class="prompt-kicker">Transcription Deck Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${tr.correctCount} / ${tr.answeredCount}</span></div>
          <div class="stat-chip"><span class="label">Score</span><span class="value">${tr.score}</span></div>
          <div class="stat-chip"><span class="label">Missed</span><span class="value">${missedWords.length}</span></div>
        </div>
        ${missedWords.length > 0 ? `
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Review missed transcriptions:</div>
          <div class="missed-list">
            ${missedWords.map(item => `
              <div class="missed-item">
                <strong>${escapeHtml(item.word)}</strong> → /${escapeHtml(tr.scope === "consonants" ? item.consonants[0] : item.ipa)}/
              </div>
            `).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Flawless transcription run!</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `
            <button class="btn btn-primary" id="trDrillMissedBtn">Drill Missed Only (${missedWords.length})</button>
          ` : ""}
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="trNewDeckBtn">New Random ${Math.min(SESSION_WORD_LIMIT, TRANSCRIPTION_WORDS.length)}-Word Run</button>
        </div>
      </div>
    `;

    const drillBtn = document.getElementById("trDrillMissedBtn");
    if (drillBtn) {
      drillBtn.addEventListener("click", () => {
        initTranscribeSession([...tr.missedIndices]);
        sound.playTick();
        render();
      });
    }
    document.getElementById("trNewDeckBtn").addEventListener("click", () => {
      initTranscribeSession();
      sound.playTick();
      render();
    });
    return;
  }

  const item = tr.target;
  const hasAttempt = tr.attempts > 0;
  const isConsonantsOnly = tr.scope === "consonants";
  const expectedDisplay = isConsonantsOnly ? `[${item.consonants[0]}]` : `/${item.ipa}/`;
  const inputCls = tr.solved
    ? "typing-input ipa-field is-ok"
    : (hasAttempt ? "typing-input ipa-field is-bad" : "typing-input ipa-field");

  const renderConsonantKey = sym => {
    const p = PHONEME_BY_ID[sym];
    const voiceCls = p ? (p.voicing === "voiced" ? "voiced-key" : "voiceless-key") : "";
    const titleAttr = p && state.hints ? `title="${escapeHtml(p.symbol)} : ${escapeHtml(formatDescription(p))}"` : "";
    return `
      <button
        type="button"
        class="ipa-key ${voiceCls}"
        data-ipa-key="${escapeHtml(sym)}"
        ${tr.solved ? "disabled" : ""}
        ${titleAttr}
      >${escapeHtml(sym)}</button>
    `;
  };

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Word</span><span class="value">${tr.index + 1} / ${tr.totalInDeck}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${tr.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${tr.streak}</span></div>
        <div class="stat-chip"><span class="label">1st-Try Acc</span><span class="value">${tr.answeredCount > 0 ? `${Math.round((tr.correctCount / tr.answeredCount) * 100)}%` : "—"}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="trScopeToggle" title="Switch between transcribing the full word or only its consonants">
          ${isConsonantsOnly ? "Scope: Consonants Only" : "Scope: Full Word IPA"}
        </button>
        <button class="btn btn-sm" id="trRestartBtn">Restart</button>
      </div>
    </div>

    <div class="prompt-card">
      <div class="prompt-kicker">${isConsonantsOnly ? "Transcribe the Consonants Only" : "Transcribe this Word into IPA"}</div>
      <div class="word-hero-row">
        <div class="word-hero">${escapeHtml(item.word)}</div>
        <button type="button" class="speak-btn" id="trSpeakBtn" title="Listen to pronunciation">
          🔊 Hear
        </button>
      </div>
      ${state.hints ? `<div class="hint-badge">Note: ${escapeHtml(item.note)}</div>` : ""}
    </div>

    <form class="typing-form" id="trForm" autocomplete="off">
      <div class="ipa-input-wrap">
        <span class="ipa-slash left">${isConsonantsOnly ? "[" : "/"}</span>
        <input
          id="trInput"
          class="${inputCls}"
          type="text"
          value="${escapeHtml(tr.inputValue)}"
          placeholder="${isConsonantsOnly ? "e.g. θŋk" : "tap IPA keys or type..."}"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          ${tr.solved ? "readonly" : ""}
        />
        <span class="ipa-slash right">${isConsonantsOnly ? "]" : "/"}</span>
      </div>
      <button class="btn btn-primary" type="submit" id="trSubmitBtn">
        ${tr.solved ? "Next →" : (tr.attempts > 0 ? "Retry" : "Check")}
      </button>
      ${!tr.solved && tr.attempts > 0 ? `
        <button class="btn" type="button" id="trSkipBtn">Skip →</button>
      ` : ""}
    </form>

    ${hasAttempt ? `
      <div class="feedback-banner ${tr.solved ? "ok" : "bad"}" style="max-width:720px;width:100%;margin:0 auto;">
        <div>
          ${tr.solved ? `
            <strong>${tr.attempts === 1 ? "Spot on!" : `Got it on attempt #${tr.attempts}!`}</strong>
            ${escapeHtml(item.word)} → <span class="ipa-inline">${escapeHtml(expectedDisplay)}</span>
          ` : `
            <strong>Not quite (attempt #${tr.attempts}) — Answer:</strong>
            <span class="ipa-inline">${escapeHtml(expectedDisplay)}</span>
            ${item.accepted.length > 1 && !isConsonantsOnly ? `<span style="font-size:0.82rem;opacity:0.85;margin-left:6px;">(also accepts: ${escapeHtml(item.accepted.slice(1).map(a => `/${a}/`).join(", "))})</span>` : ""}
          `}
        </div>
        <div style="font-size:0.82rem;opacity:0.85;">
          ${tr.solved ? "Press <strong>Enter</strong> for next" : "Retype and press <strong>Enter</strong>"}
        </div>
      </div>
    ` : ""}

    <div class="ipa-keyboard" aria-label="On-screen IPA Keyboard">
      <div class="kb-section">
        <div class="kb-section-title">
          <span>Consonants (25)</span>
          <span>Amber = voiceless • Teal = voiced</span>
        </div>
        ${IPA_KEYBOARD.consonantRows.map(row => `
          <div class="kb-row">
            <span class="kb-row-label">${escapeHtml(row.label)}</span>
            <div class="kb-keys">
              ${row.keys.map(renderConsonantKey).join("")}
            </div>
          </div>
        `).join("")}
      </div>

      ${!isConsonantsOnly ? `
        <div class="kb-section" style="padding-top:8px;border-top:1px solid var(--border);">
          <div class="kb-section-title">
            <span>Vowels &amp; Length</span>
            <span>US &amp; UK variants accepted</span>
          </div>
          ${IPA_KEYBOARD.vowelRows.map(row => `
            <div class="kb-row">
              <span class="kb-row-label">${escapeHtml(row.label)}</span>
              <div class="kb-keys">
                ${row.keys.map(v => `
                  <button
                    type="button"
                    class="ipa-key vowel-key"
                    data-ipa-key="${escapeHtml(v)}"
                    ${tr.solved ? "disabled" : ""}
                  >${escapeHtml(v)}</button>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      ` : ""}

      <div class="kb-action-bar">
        <div class="kb-action-group">
          <button type="button" class="ipa-key action-key" id="trBackspaceBtn" ${tr.solved ? "disabled" : ""}>⌫ Backspace</button>
          <button type="button" class="ipa-key action-key danger" id="trClearBtn" ${tr.solved ? "disabled" : ""}>Clear</button>
        </div>
        <div class="kb-action-group">
          <button type="button" class="btn btn-primary btn-sm" id="trKbSubmitBtn">
            ${tr.solved ? "Next Word →" : (tr.attempts > 0 ? "Retry ✓" : "Check ✓")}
          </button>
        </div>
      </div>
    </div>
  `;

  const inputEl = document.getElementById("trInput");
  const formEl = document.getElementById("trForm");

  const focusEnd = () => {
    if (!inputEl || tr.solved) return;
    inputEl.focus();
    const len = inputEl.value.length;
    inputEl.setSelectionRange(len, len);
  };

  if (!tr.solved && inputEl) {
    focusEnd();
    inputEl.addEventListener("input", e => {
      state.transcribe.inputValue = e.target.value;
    });
  } else if (tr.solved) {
    const submitBtn = document.getElementById("trSubmitBtn");
    if (submitBtn) submitBtn.focus();
  }

  const insertAtCursor = text => {
    if (!inputEl || state.transcribe.solved) return;
    const start = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? inputEl.value.length;
    const before = inputEl.value.slice(0, start);
    const after = inputEl.value.slice(end);
    inputEl.value = before + text + after;
    state.transcribe.inputValue = inputEl.value;
    const nextPos = start + text.length;
    inputEl.focus();
    inputEl.setSelectionRange(nextPos, nextPos);
    sound.playTick();
  };

  stageEl.querySelectorAll("[data-ipa-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault()); // keep input selection intact
    btn.addEventListener("click", () => {
      insertAtCursor(btn.dataset.ipaKey);
    });
  });

  const bsBtn = document.getElementById("trBackspaceBtn");
  bsBtn.addEventListener("mousedown", e => e.preventDefault());
  bsBtn.addEventListener("click", () => {
    if (!inputEl || state.transcribe.solved) return;
    const start = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? inputEl.value.length;
    if (start !== end) {
      inputEl.value = inputEl.value.slice(0, start) + inputEl.value.slice(end);
      inputEl.setSelectionRange(start, start);
    } else if (start > 0) {
      inputEl.value = inputEl.value.slice(0, start - 1) + inputEl.value.slice(end);
      inputEl.setSelectionRange(start - 1, start - 1);
    }
    state.transcribe.inputValue = inputEl.value;
    inputEl.focus();
    sound.playTick();
  });

  const clearBtn = document.getElementById("trClearBtn");
  clearBtn.addEventListener("mousedown", e => e.preventDefault());
  clearBtn.addEventListener("click", () => {
    if (!inputEl || state.transcribe.solved) return;
    inputEl.value = "";
    state.transcribe.inputValue = "";
    inputEl.focus();
    sound.playTick();
  });

  formEl.addEventListener("submit", e => {
    e.preventDefault();
    submitTranscription(inputEl ? inputEl.value : state.transcribe.inputValue);
  });

  document.getElementById("trKbSubmitBtn").addEventListener("click", () => {
    submitTranscription(inputEl ? inputEl.value : state.transcribe.inputValue);
  });

  const skipBtn = document.getElementById("trSkipBtn");
  if (skipBtn) {
    skipBtn.addEventListener("click", advanceTranscribeCard);
  }

  document.getElementById("trSpeakBtn").addEventListener("click", () => {
    speakWord(item.word);
  });

  document.getElementById("trScopeToggle").addEventListener("click", () => {
    state.transcribe.scope = state.transcribe.scope === "full" ? "consonants" : "full";
    initTranscribeSession();
    sound.playTick();
    render();
  });

  document.getElementById("trRestartBtn").addEventListener("click", () => {
    initTranscribeSession();
    sound.playTick();
    render();
  });
}

// ============================================================
// MODE 0C: VOWELS [i:] · [i] · [e] · [æ] (Symbol, Quality & Quantity)
// ============================================================
const FRONT_VOWELS = ["i:", "i", "e", "æ"];
const VOWEL_QUANTITIES = ["long", "short"];
const VOWEL_HEIGHTS = ["close", "half-close", "open-mid", "open"];
const VOWEL_BACKNESSES = ["front", "central", "back"];
const VOWEL_ROUNDINGS = ["unrounded", "rounded"];

const VBUILD_ROWS = [
  { key: "selSymbol", label: "1. Phonetic Symbol", options: FRONT_VOWELS, isIpa: true },
  { key: "selQuantity", label: "2. Quantity (Length)", options: VOWEL_QUANTITIES, isIpa: false },
  { key: "selHeight", label: "3. Quality — Tongue Height", options: VOWEL_HEIGHTS, isIpa: false },
  { key: "selBackness", label: "4. Quality — Tongue Position", options: VOWEL_BACKNESSES, isIpa: false },
  { key: "selRounding", label: "5. Quality — Lip Rounding", options: VOWEL_ROUNDINGS, isIpa: false }
];

function vowelLabel(v) {
  const sp = VOWEL_SPECS[v];
  return sp ? `${sp.symbol} ${sp.quantity}` : v;
}

function formatVowelAnswer(item) {
  const sp = VOWEL_SPECS[item.vowel];
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

function vowelClass(v) {
  if (v === "i:") return "long";
  if (v === "i") return "short";
  if (v === "e") return "mid";
  return "low";
}

function updateVowelKbdHint() {
  const sm = state.vowels.subMode;
  if (sm === "build") {
    kbdHintEl.textContent = "Shortcuts: ← / → pick • Tab / ↓ next row • Enter check & next • Space hear";
  } else if (sm === "type") {
    kbdHintEl.textContent = "Type symbol + quality + quantity (e.g. [i:]: close front unrounded long) • Enter check / next";
  } else if (sm === "listen") {
    kbdHintEl.textContent = "Shortcuts: ← / → / Tab select • Enter confirm & next • 1–4 instant • Space replay";
  } else {
    kbdHintEl.textContent = "Shortcuts: ← / → / Tab select • Enter confirm & next • 1–4 instant";
  }
}

function gradeVowelTypedAnswer(rawInput, item) {
  const spec = VOWEL_SPECS[item.vowel];
  let working = String(rawInput || "")
    .toLowerCase()
    .replace(/ː/g, ":")
    .replace(/[>→=]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Strip optional leading word if user copied the "geese > ..." pattern
  const wordRegex = new RegExp(`^${item.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b\\s*`, "i");
  working = working.replace(wordRegex, "").trim();

  // 1. Extract Phonetic Symbol (bracketed, slashed, or leading token)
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

  // Clean punctuation after symbol extraction
  working = working.replace(/[,:;./()[\]]+/g, " ").replace(/\s+/g, " ").trim();

  // 2. Extract Quantity (long / short)
  let foundQuantity = null;
  if (/\blong\b/i.test(working)) {
    foundQuantity = "long";
    working = working.replace(/\blong\b/i, " ").replace(/\s+/g, " ").trim();
  } else if (/\bshort\b/i.test(working)) {
    foundQuantity = "short";
    working = working.replace(/\bshort\b/i, " ").replace(/\s+/g, " ").trim();
  }

  // 3. Extract Height (check compound heights first!)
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

  // 4. Extract Backness (front / central / back)
  let foundBackness = null;
  for (const bk of VOWEL_BACKNESSES) {
    const rx = new RegExp(`\\b${bk}\\b`, "i");
    if (rx.test(working)) {
      foundBackness = bk;
      working = working.replace(rx, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  // 5. Extract Rounding (unrounded / spread / rounded)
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

  // Allow harmless filler words like "vowel", "tense", "lax"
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

  return {
    ok,
    symbolOk,
    quantityOk,
    heightOk,
    backnessOk,
    roundingOk,
    noExtra,
    leftover
  };
}

function resetVowelCardState() {
  const v = state.vowels;
  v.selSymbol = null;
  v.selQuantity = null;
  v.selHeight = null;
  v.selBackness = null;
  v.selRounding = null;
  v.activeRow = 0;
  v.checked = false;
  v.buildResult = null;
  v.typeInput = "";
  v.typeAttempts = 0;
  v.typeSolved = false;
  v.typeResult = null;
  v.focusIdx = 0;
}

const VOWEL_BUILD_ROUND_LIMIT = 4;

function initVowelDeckSession(customIndices = null) {
  const v = state.vowels;
  v.score = 0;
  v.streak = 0;
  v.correctCount = 0;
  v.answeredCount = 0;
  v.missedIndices = [];
  v.finished = false;
  v.index = 0;
  resetVowelCardState();

  let indices;
  if (customIndices && customIndices.length > 0) {
    indices = shuffle(customIndices);
  } else {
    // 4 words per round for Build (1 per front vowel), 40 words for Type (10 per front vowel)
    const limit = v.subMode === "build" ? VOWEL_BUILD_ROUND_LIMIT : SESSION_WORD_LIMIT;
    const perVowel = Math.max(1, Math.floor(limit / FRONT_VOWELS.length));
    const picked = FRONT_VOWELS.flatMap(vw => {
      const matching = [];
      VOWEL_I_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, perVowel);
    });
    indices = shuffle(picked);
  }

  v.queue = indices;
  v.totalInDeck = indices.length;
  v.target = VOWEL_I_WORDS[v.queue[0]];
}

function advanceVowelDeckCard() {
  const v = state.vowels;
  resetVowelCardState();
  v.index += 1;
  if (v.index >= v.queue.length) {
    v.finished = true;
    sound.playVictory();
    render();
    return;
  }
  v.target = VOWEL_I_WORDS[v.queue[v.index]];
  sound.playTick();
  render();
}

function submitVowelBuild() {
  const v = state.vowels;
  if (v.finished) return;
  if (v.checked) {
    advanceVowelDeckCard();
    return;
  }

  const firstUnfilled = VBUILD_ROWS.findIndex(r => v[r.key] === null);
  if (firstUnfilled !== -1) {
    v.activeRow = firstUnfilled;
    sound.playTick();
    render();
    return;
  }

  const spec = VOWEL_SPECS[v.target.vowel];
  const res = {
    symbolOk: v.selSymbol === spec.id,
    quantityOk: v.selQuantity === spec.quantity,
    heightOk: v.selHeight === spec.height,
    backnessOk: v.selBackness === spec.backness,
    roundingOk: v.selRounding === spec.rounding
  };
  res.ok = res.symbolOk && res.quantityOk && res.heightOk && res.backnessOk && res.roundingOk;

  v.checked = true;
  v.buildResult = res;
  v.answeredCount += 1;

  if (res.ok) {
    v.correctCount += 1;
    v.streak += 1;
    v.score += 150 + Math.min(v.streak - 1, 6) * 25;
    sound.playCorrect(v.streak);
  } else {
    v.streak = 0;
    const idx = v.queue[v.index];
    if (!v.missedIndices.includes(idx)) {
      v.missedIndices.push(idx);
    }
    sound.playWrong();
  }
  render();
}

function submitVowelTyped(rawValue) {
  const v = state.vowels;
  if (v.finished) return;
  if (v.typeSolved) {
    advanceVowelDeckCard();
    return;
  }

  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return;

  v.typeInput = rawValue;
  const isFirst = v.typeAttempts === 0;
  v.typeAttempts += 1;
  const res = gradeVowelTypedAnswer(trimmed, v.target);
  v.typeResult = res;

  if (isFirst) {
    v.answeredCount += 1;
  }

  if (res.ok) {
    v.typeSolved = true;
    if (isFirst) {
      v.correctCount += 1;
      v.streak += 1;
      v.score += 180 + Math.min(v.streak - 1, 6) * 25;
    } else {
      v.score += 80;
    }
    sound.playCorrect(Math.max(1, v.streak));
  } else {
    if (isFirst) {
      v.streak = 0;
      const idx = v.queue[v.index];
      if (!v.missedIndices.includes(idx)) {
        v.missedIndices.push(idx);
      }
    }
    sound.playWrong();
  }
  render();
}

function nextVowelListenRound(autoPlay = false) {
  const v = state.vowels;
  const prevWord = v.listenRound ? v.listenRound.options[v.listenRound.answerIdx].word : null;
  const pool = VOWEL_FRONT_QUADS.filter(
    q => !FRONT_VOWELS.some(vw => q[vw].word === prevWord)
  );
  const quad = pool[Math.floor(Math.random() * pool.length)];
  const opts = shuffle(
    FRONT_VOWELS.map(vw => ({ ...quad[vw], vowel: vw }))
  );
  const answerIdx = Math.floor(Math.random() * opts.length);
  v.focusIdx = 0;
  v.listenRound = { quad, options: opts, answerIdx, chosenIdx: null };
  if (autoPlay) {
    setTimeout(() => {
      speakWord(opts[answerIdx].word, v.slowSpeech ? 0.65 : 0.88);
    }, 120);
  }
}

function answerVowelListen(idx) {
  const v = state.vowels;
  const lr = v.listenRound;
  if (!lr || lr.chosenIdx !== null) return;
  lr.chosenIdx = idx;
  v.answeredCount += 1;

  const ok = idx === lr.answerIdx;
  if (ok) {
    v.correctCount += 1;
    v.streak += 1;
    v.score += 120 + Math.min(v.streak - 1, 6) * 20;
    sound.playCorrect(v.streak);
  } else {
    v.streak = 0;
    sound.playWrong();
  }
  render();
}

function nextVowelOddRound() {
  const v = state.vowels;
  const majorityVowel = FRONT_VOWELS[Math.floor(Math.random() * FRONT_VOWELS.length)];
  const otherVowels = FRONT_VOWELS.filter(x => x !== majorityVowel);
  const oddVowel = otherVowels[Math.floor(Math.random() * otherVowels.length)];
  const majorityPool = shuffle(VOWEL_I_WORDS.filter(w => w.vowel === majorityVowel)).slice(0, 3);
  const majWords = new Set(majorityPool.flatMap(m => (m.quad ? m.quad.map(q => q.word) : [m.word])));
  const oddPool = VOWEL_I_WORDS.filter(w => w.vowel === oddVowel && !majWords.has(w.word));
  const oddWord = oddPool[Math.floor(Math.random() * oddPool.length)];
  const options = shuffle([...majorityPool, oddWord]);
  const oddIdx = options.findIndex(o => o.word === oddWord.word);
  v.focusIdx = 0;
  v.oddRound = { options, oddIdx, majorityVowel, chosenIdx: null };
}

function answerVowelOdd(idx) {
  const v = state.vowels;
  const or = v.oddRound;
  if (!or || or.chosenIdx !== null) return;
  or.chosenIdx = idx;
  v.answeredCount += 1;

  const ok = idx === or.oddIdx;
  if (ok) {
    v.correctCount += 1;
    v.streak += 1;
    v.score += 120 + Math.min(v.streak - 1, 6) * 20;
    sound.playCorrect(v.streak);
  } else {
    v.streak = 0;
    sound.playWrong();
  }
  render();
}

function switchVowelSubMode(subMode) {
  const v = state.vowels;
  v.subMode = subMode;
  v.score = 0;
  v.streak = 0;
  v.correctCount = 0;
  v.answeredCount = 0;
  v.finished = false;
  if (subMode === "build" || subMode === "type") {
    initVowelDeckSession();
  } else if (subMode === "listen") {
    nextVowelListenRound(true);
  } else if (subMode === "odd") {
    nextVowelOddRound();
  }
  updateVowelKbdHint();
  render();
}

function renderVowels() {
  const v = state.vowels;
  const isDeckMode = v.subMode === "build" || v.subMode === "type";

  const subNavHtml = `
    <div class="submode-bar" role="tablist" aria-label="Vowel Exercise Type">
      <button class="submode-pill ${v.subMode === "build" ? "active" : ""}" data-vowel-sub="build">
        1. Quality &amp; Quantity (Build)
      </button>
      <button class="submode-pill ${v.subMode === "type" ? "active" : ""}" data-vowel-sub="type">
        2. Quality &amp; Quantity (Type)
      </button>
      <button class="submode-pill ${v.subMode === "listen" ? "active" : ""}" data-vowel-sub="listen">
        3. Listen &amp; Pick
      </button>
      <button class="submode-pill ${v.subMode === "odd" ? "active" : ""}" data-vowel-sub="odd">
        4. Odd One Out
      </button>
    </div>
  `;

  if (isDeckMode && v.finished) {
    const acc = v.answeredCount > 0 ? Math.round((v.correctCount / v.answeredCount) * 100) : 0;
    const missedWords = v.missedIndices.map(i => VOWEL_I_WORDS[i]).filter(Boolean);

    stageEl.innerHTML = `
      ${subNavHtml}
      <div class="summary-panel">
        <div class="prompt-kicker">Front Vowels Exercise Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${v.correctCount} / ${v.answeredCount}</span></div>
          <div class="stat-chip"><span class="label">Score</span><span class="value">${v.score}</span></div>
          <div class="stat-chip"><span class="label">Missed</span><span class="value">${missedWords.length}</span></div>
        </div>
        ${missedWords.length > 0 ? `
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Words to review:</div>
          <div class="missed-list">
            ${missedWords.map(item => `
              <div class="missed-item">
                ${escapeHtml(formatVowelAnswer(item))}
              </div>
            `).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Perfect score on all ${v.totalInDeck} front-vowel words!</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `
            <button class="btn btn-primary" id="vDrillMissedBtn">Drill Missed Only (${missedWords.length})</button>
          ` : ""}
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="vNewDeckBtn">New Random ${v.subMode === "build" ? `${VOWEL_BUILD_ROUND_LIMIT}-Word Round` : `${SESSION_WORD_LIMIT}-Word Run`}</button>
        </div>
      </div>
    `;
    bindVowelSubTabs();
    const drillBtn = document.getElementById("vDrillMissedBtn");
    if (drillBtn) {
      drillBtn.addEventListener("click", () => {
        initVowelDeckSession([...v.missedIndices]);
        sound.playTick();
        render();
      });
    }
    document.getElementById("vNewDeckBtn").addEventListener("click", () => {
      initVowelDeckSession();
      sound.playTick();
      render();
    });
    return;
  }

  const accText = v.answeredCount > 0 ? `${Math.round((v.correctCount / v.answeredCount) * 100)}%` : "—";
  const roundLabel = isDeckMode
    ? `${v.index + 1} / ${v.totalInDeck}`
    : `${v.answeredCount + (
        (v.subMode === "listen" && v.listenRound && v.listenRound.chosenIdx === null) ||
        (v.subMode === "odd" && v.oddRound && v.oddRound.chosenIdx === null)
          ? 1 : 0
      )}`;

  let bodyHtml = "";

  if (v.subMode === "build") {
    const item = v.target;
    const spec = VOWEL_SPECS[item.vowel];
    const allPicked = VBUILD_ROWS.every(r => v[r.key] !== null);
    const actualByRow = {
      selSymbol: spec.id,
      selQuantity: spec.quantity,
      selHeight: spec.height,
      selBackness: spec.backness,
      selRounding: spec.rounding
    };

    const rowStatus = row => {
      if (!v.checked) return "";
      const ok = v[row.key] === actualByRow[row.key];
      const expected = row.key === "selSymbol" ? spec.symbol : actualByRow[row.key];
      return ok
        ? `<span class="selector-status ok">✓ Correct</span>`
        : `<span class="selector-status bad">✗ Answer: ${escapeHtml(expected)}</span>`;
    };

    const chipCls = (row, opt) => {
      const cls = ["choice-chip"];
      if (row.isIpa) cls.push("ipa-chip");
      const actual = actualByRow[row.key];
      const selected = v[row.key];
      if (!v.checked) {
        if (selected === opt) cls.push("selected");
      } else {
        if (opt === actual) cls.push("correct");
        else if (opt === selected && selected !== actual) cls.push("wrong");
      }
      return cls.join(" ");
    };

    bodyHtml = `
      <div class="prompt-card">
        <div class="prompt-kicker">Determine Symbol, Quality &amp; Quantity</div>
        <p class="exam-instruction">
          Determine the phonetic symbol for the vowel sound in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>geese &gt; [i:]: close front unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="vSpeakBtn" title="Hear pronunciation (Space)">
            🔊 Hear
          </button>
        </div>
        ${v.checked ? `
          <div class="contrast-row">
            ${item.quad ? item.quad.map(q => `
              <span class="contrast-chip ${vowelClass(q.vowel)}" style="${q.word === item.word ? "box-shadow:0 0 0 2px rgba(255,255,255,0.35);" : "opacity:0.8;"}">
                ${escapeHtml(q.word)} ${escapeHtml(q.ipa)}
              </span>
            `).join("") : `
              <span class="contrast-chip ${vowelClass(item.vowel)}">
                ${escapeHtml(item.word)} ${escapeHtml(item.ipa)}
              </span>
            `}
          </div>
        ` : ""}
      </div>

      ${v.checked ? `
        <div class="feedback-banner ${v.buildResult.ok ? "ok" : "bad"}" style="max-width:860px;width:100%;margin:0 auto;">
          <div>
            <strong>${v.buildResult.ok ? "Exact!" : "Answer:"}</strong>
            <span class="ipa-inline">${escapeHtml(formatVowelAnswer(item))}</span>
            <div style="font-size:0.82rem;opacity:0.88;margin-top:3px;">${escapeHtml(item.tip)}</div>
          </div>
          <button class="btn btn-primary btn-sm" id="vNextBtn">Next →</button>
        </div>
      ` : ""}

      <div class="vowel-builder">
        ${VBUILD_ROWS.map((row, rIdx) => `
          <div class="vbuild-row ${!v.checked && v.activeRow === rIdx ? "active-row" : ""}">
            <div class="selector-header">
              <span>${escapeHtml(row.label)}</span>
              ${rowStatus(row)}
            </div>
            <div class="chip-row">
              ${row.options.map(opt => `
                <button
                  type="button"
                  class="${chipCls(row, opt)}"
                  data-vbuild-row="${rIdx}"
                  data-vbuild-key="${row.key}"
                  data-vbuild-val="${escapeHtml(opt)}"
                  ${v.checked ? "disabled" : ""}
                >${escapeHtml(row.isIpa ? `[${opt}]` : opt)}</button>
              `).join("")}
            </div>
          </div>
        `).join("")}

        <div class="forge-actions">
          <div style="color:var(--text-muted);font-size:0.84rem;">
            ${v.checked
              ? "Press <strong>Enter</strong> or click Next to continue."
              : allPicked
                ? "All 5 fields selected! Press <strong>Enter</strong> or Check Answer."
                : "Use <strong>← / →</strong> to pick and <strong>Tab</strong> to move down rows."}
          </div>
          <button class="btn btn-primary" id="vBuildSubmitBtn" ${!v.checked && !allPicked ? "disabled" : ""}>
            ${v.checked ? "Next Word →" : "Check Answer"}
          </button>
        </div>
      </div>
    `;
  } else if (v.subMode === "type") {
    const item = v.target;
    const spec = VOWEL_SPECS[item.vowel];
    const r = v.typeResult;
    const hasAttempt = v.typeAttempts > 0;
    const inputCls = v.typeSolved
      ? "typing-input is-ok"
      : (hasAttempt ? "typing-input is-bad" : "typing-input");

    bodyHtml = `
      <div class="prompt-card">
        <span class="no-hint-pill">Exam Format • Free Recall</span>
        <p class="exam-instruction">
          Determine the phonetic symbol for the vowel sound in the word below and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>geese &gt; [i:]: close front unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="vSpeakBtn" title="Hear pronunciation">
            🔊 Hear
          </button>
        </div>
      </div>

      <div class="vbuild-quick-keys">
        <span style="font-size:0.78rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Quick insert:</span>
        ${FRONT_VOWELS.map(vw => `
          <button type="button" class="ipa-key vowel-key" style="height:36px;font-size:1rem;" data-vtype-insert="[${escapeHtml(vw)}]: " ${v.typeSolved ? "disabled" : ""}>[${escapeHtml(vw)}]</button>
        `).join("")}
      </div>

      <form class="typing-form" id="vTypeForm" autocomplete="off" style="max-width:820px;">
        <input
          id="vTypeInput"
          class="${inputCls}"
          type="text"
          value="${escapeHtml(v.typeInput)}"
          placeholder="e.g. [i:]: close front unrounded long"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          ${v.typeSolved ? "readonly" : ""}
        />
        <button class="btn btn-primary" type="submit" id="vTypeSubmitBtn">
          ${v.typeSolved ? "Next →" : (v.typeAttempts > 0 ? "Retry" : "Check")}
        </button>
        ${!v.typeSolved && v.typeAttempts > 0 ? `
          <button class="btn" type="button" id="vTypeSkipBtn">Skip →</button>
        ` : ""}
      </form>

      ${hasAttempt ? `
        <div class="feedback-banner ${v.typeSolved ? "ok" : "bad"}" style="max-width:820px;width:100%;margin:0 auto;">
          <div>
            <strong>${v.typeSolved ? (v.typeAttempts === 1 ? "Exact match!" : `Got it on attempt #${v.typeAttempts}!`) : `Not quite (attempt #${v.typeAttempts}) — Answer:`}</strong>
            <span class="ipa-inline">${escapeHtml(formatVowelAnswer(item))}</span>
            ${!r.noExtra ? `<div style="font-size:0.82rem;margin-top:4px;opacity:0.9;">Check spelling / extra text: "<code>${escapeHtml(r.leftover)}</code>"</div>` : ""}
          </div>
          <div style="font-size:0.82rem;opacity:0.85;">
            ${v.typeSolved ? "Press <strong>Enter</strong> for next" : "Retype and press <strong>Enter</strong>"}
          </div>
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
      ` : `
        <div style="text-align:center;color:var(--text-dim);font-size:0.84rem;">
          Type the phonetic symbol, quality (height · front · unrounded), and quantity (long / short), then press <strong>Enter</strong>.
        </div>
      `}
    `;
  } else if (v.subMode === "listen") {
    const lr = v.listenRound;
    const answered = lr.chosenIdx !== null;
    const answerOpt = lr.options[lr.answerIdx];
    const wasOk = lr.chosenIdx === lr.answerIdx;

    bodyHtml = `
      <div class="prompt-card">
        <div class="prompt-kicker">Listen Carefully &amp; Pick the Word You Hear</div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;margin:6px 0;">
          <button type="button" class="listen-hero-btn" id="vListenPlayBtn">
            🔊 Play Word
          </button>
          <button type="button" class="btn btn-sm" id="vSlowToggleBtn">
            ${v.slowSpeech ? "🐢 Speed: Slow" : "⚡ Speed: Normal"}
          </button>
        </div>
        <div style="font-size:0.82rem;color:var(--text-dim);">Press <strong>Space</strong> to replay</div>
      </div>

      <div class="vowel-choice-grid">
        ${lr.options.map((opt, idx) => {
          let cls = `vowel-btn ${vowelClass(opt.vowel)}-vowel`;
          if (!answered && idx === v.focusIdx) {
            cls += " kbd-focus";
          } else if (answered) {
            if (idx === lr.answerIdx) cls += " correct";
            else if (idx === lr.chosenIdx) cls += " wrong";
          }
          return `
            <button class="${cls}" data-listen-idx="${idx}" ${answered ? "disabled" : ""}>
              <span class="key-badge">${idx + 1}</span>
              <span class="vowel-sym" style="font-family:var(--font-ui);font-size:1.85rem;color:#fff;">${escapeHtml(opt.word)}</span>
              <span class="vowel-desc">${answered ? `${escapeHtml(opt.ipa)} (${vowelLabel(opt.vowel)})` : "← → Tab • Enter"}</span>
            </button>
          `;
        }).join("")}
      </div>

      ${answered ? `
        <div class="feedback-banner ${wasOk ? "ok" : "bad"}" style="max-width:900px;width:100%;margin:0 auto;">
          <div>
            <strong>${wasOk ? "Sharp ear!" : "Close!"}</strong>
            It was <strong>${escapeHtml(answerOpt.word)}</strong> <span class="ipa-inline">${escapeHtml(answerOpt.ipa)}</span>
            (${vowelLabel(answerOpt.vowel)}).
            <div style="display:inline-flex;flex-wrap:wrap;gap:6px;margin-left:8px;">
              ${FRONT_VOWELS.map(vw => `
                <button type="button" class="btn btn-sm" data-compare-word="${escapeHtml(lr.quad[vw].word)}">🔊 ${escapeHtml(lr.quad[vw].word)}</button>
              `).join("")}
            </div>
          </div>
          <button class="btn btn-primary btn-sm" id="vNextBtn">Next →</button>
        </div>
      ` : ""}
    `;
  } else {
    const or = v.oddRound;
    const answered = or.chosenIdx !== null;
    const oddOpt = or.options[or.oddIdx];
    const wasOk = or.chosenIdx === or.oddIdx;

    bodyHtml = `
      <div class="prompt-card">
        <div class="prompt-kicker">Odd One Out — /i:/ · /i/ · /e/ · /æ/</div>
        <div style="font-size:1.2rem;font-weight:700;color:#fff;">
          3 words share the same vowel sound. Pick the <strong>1 word</strong> with the different vowel!
        </div>
      </div>

      <div class="sniper-grid" style="max-width:760px;width:100%;margin:0 auto;">
        ${or.options.map((opt, idx) => {
          let cls = "symbol-option";
          if (!answered && idx === v.focusIdx) {
            cls += " kbd-focus";
          } else if (answered) {
            if (idx === or.oddIdx) cls += " correct";
            else if (idx === or.chosenIdx) cls += " wrong";
          }
          return `
            <button class="${cls}" data-odd-idx="${idx}" ${answered ? "disabled" : ""}>
              <span class="key-badge">${idx + 1}</span>
              <span class="opt-ipa" style="font-family:var(--font-ui);font-size:1.85rem;">${escapeHtml(opt.word)}</span>
              <span class="opt-sub">${answered ? `${escapeHtml(opt.ipa)} • ${vowelLabel(opt.vowel)}` : ""}</span>
            </button>
          `;
        }).join("")}
      </div>

      ${answered ? `
        <div class="feedback-banner ${wasOk ? "ok" : "bad"}" style="max-width:760px;width:100%;margin:0 auto;">
          <div>
            <strong>${wasOk ? "Nailed it!" : "Not quite!"}</strong>
            <strong>${escapeHtml(oddOpt.word)}</strong> (${escapeHtml(oddOpt.ipa)}) has
            <strong>/${oddOpt.vowel}/</strong>, while the other three have <strong>/${or.majorityVowel}/</strong>.
          </div>
          <button class="btn btn-primary btn-sm" id="vNextBtn">Next →</button>
        </div>
      ` : ""}
    `;
  }

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">${isDeckMode ? "Word" : "Round"}</span><span class="value">${roundLabel}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${v.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${v.streak}</span></div>
        <div class="stat-chip"><span class="label">${v.subMode === "type" ? "1st-Try Acc" : "Accuracy"}</span><span class="value">${accText}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="vRestartBtn">Restart</button>
      </div>
    </div>

    ${subNavHtml}
    ${bodyHtml}
  `;

  bindVowelSubTabs();

  document.getElementById("vRestartBtn").addEventListener("click", () => {
    switchVowelSubMode(v.subMode);
    sound.playTick();
  });

  if (v.subMode === "build") {
    stageEl.querySelectorAll("[data-vbuild-key]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (state.vowels.checked) return;
        const key = btn.dataset.vbuildKey;
        const val = btn.dataset.vbuildVal;
        const rowIdx = Number(btn.dataset.vbuildRow);
        state.vowels[key] = val;
        // Auto-advance activeRow to the next unfilled row if available
        const nextRow = VBUILD_ROWS.findIndex((r, i) => i > rowIdx && state.vowels[r.key] === null);
        state.vowels.activeRow = nextRow !== -1 ? nextRow : rowIdx;
        sound.playTick();
        render();
      });
    });
    const speakBtn = document.getElementById("vSpeakBtn");
    if (speakBtn) {
      speakBtn.addEventListener("click", () => speakWord(v.target.word));
    }
    const submitBtn = document.getElementById("vBuildSubmitBtn");
    if (submitBtn) {
      submitBtn.addEventListener("click", submitVowelBuild);
    }
    const nextBtn = document.getElementById("vNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", advanceVowelDeckCard);
    }
  } else if (v.subMode === "type") {
    const inputEl = document.getElementById("vTypeInput");
    const formEl = document.getElementById("vTypeForm");
    if (!v.typeSolved && inputEl) {
      inputEl.focus();
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      inputEl.addEventListener("input", e => {
        state.vowels.typeInput = e.target.value;
      });
    } else if (v.typeSolved) {
      const submitBtn = document.getElementById("vTypeSubmitBtn");
      if (submitBtn) submitBtn.focus();
    }

    stageEl.querySelectorAll("[data-vtype-insert]").forEach(btn => {
      btn.addEventListener("mousedown", e => e.preventDefault());
      btn.addEventListener("click", () => {
        if (!inputEl || state.vowels.typeSolved) return;
        const txt = btn.dataset.vtypeInsert;
        const start = inputEl.selectionStart ?? inputEl.value.length;
        const end = inputEl.selectionEnd ?? inputEl.value.length;
        inputEl.value = inputEl.value.slice(0, start) + txt + inputEl.value.slice(end);
        state.vowels.typeInput = inputEl.value;
        const pos = start + txt.length;
        inputEl.focus();
        inputEl.setSelectionRange(pos, pos);
        sound.playTick();
      });
    });

    formEl.addEventListener("submit", e => {
      e.preventDefault();
      submitVowelTyped(inputEl ? inputEl.value : state.vowels.typeInput);
    });

    const skipBtn = document.getElementById("vTypeSkipBtn");
    if (skipBtn) {
      skipBtn.addEventListener("click", advanceVowelDeckCard);
    }
    const speakBtn = document.getElementById("vSpeakBtn");
    if (speakBtn) {
      speakBtn.addEventListener("click", () => speakWord(v.target.word));
    }
  } else if (v.subMode === "listen") {
    const lr = v.listenRound;
    const playBtn = document.getElementById("vListenPlayBtn");
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        speakWord(lr.options[lr.answerIdx].word, v.slowSpeech ? 0.65 : 0.88);
      });
    }
    const slowBtn = document.getElementById("vSlowToggleBtn");
    if (slowBtn) {
      slowBtn.addEventListener("click", () => {
        v.slowSpeech = !v.slowSpeech;
        sound.playTick();
        render();
      });
    }
    stageEl.querySelectorAll("[data-listen-idx]").forEach(btn => {
      btn.addEventListener("click", () => answerVowelListen(Number(btn.dataset.listenIdx)));
    });
    stageEl.querySelectorAll("[data-compare-word]").forEach(btn => {
      btn.addEventListener("click", () => speakWord(btn.dataset.compareWord, v.slowSpeech ? 0.65 : 0.88));
    });
    const nextBtn = document.getElementById("vNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        nextVowelListenRound(true);
        sound.playTick();
        render();
      });
    }
  } else {
    stageEl.querySelectorAll("[data-odd-idx]").forEach(btn => {
      btn.addEventListener("click", () => answerVowelOdd(Number(btn.dataset.oddIdx)));
    });
    const nextBtn = document.getElementById("vNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        nextVowelOddRound();
        sound.playTick();
        render();
      });
    }
  }
}

function bindVowelSubTabs() {
  stageEl.querySelectorAll("[data-vowel-sub]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.vowelSub !== state.vowels.subMode) {
        sound.playTick();
        switchVowelSubMode(btn.dataset.vowelSub);
      }
    });
  });
}

// ============================================================
// MODE 0D: BACK VOWELS /uː/ · /ʊ/ · /ɔː/ · /ɒ/ · [a:]
// ============================================================
const BACK_VOWEL_IDS = ["uː", "ʊ", "ɔː", "ɒ", "a:"];
const CENTRAL_VOWEL_IDS = ["ɜː", "ə", "ʌ"];
const BACK_BUILD_ROWS = [
  { key: "selSymbol", label: "1. Phonetic Symbol", options: BACK_VOWEL_IDS, isIpa: true },
  { key: "selQuantity", label: "2. Quantity (Length)", options: VOWEL_QUANTITIES, isIpa: false },
  { key: "selHeight", label: "3. Quality — Tongue Height", options: VOWEL_HEIGHTS, isIpa: false },
  { key: "selBackness", label: "4. Quality — Tongue Position", options: VOWEL_BACKNESSES, isIpa: false },
  { key: "selRounding", label: "5. Quality — Lip Rounding", options: VOWEL_ROUNDINGS, isIpa: false }
];

function formatCentralVowelAnswer(item) {
  const sp = CENTRAL_VOWEL_SPECS[item.vowel];
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

function gradeCentralVowelTypedAnswer(rawInput, item) {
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

function formatBackVowelAnswer(item) {
  const sp = BACK_VOWEL_SPECS[item.vowel];
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

function backVowelLabel(vw) {
  if (vw === "uː") return "/uː/ long";
  if (vw === "ʊ") return "/ʊ/ short";
  if (vw === "ɔː") return "/ɔː/ long";
  if (vw === "ɒ") return "/ɒ/ short";
  return "[a:] long";
}

function backVowelClass(vw) {
  if (vw === "uː") return "long";
  if (vw === "ʊ") return "short";
  if (vw === "ɔː") return "mid";
  if (vw === "ɒ") return "low";
  return "open-unrounded";
}

function updateBackVowelKbdHint() {
  const sm = state.backVowels.subMode;
  if (sm === "sort") {
    kbdHintEl.textContent = "Shortcuts: ← / → / Tab select • Enter confirm & next • 1–5 instant • Space hear";
  } else if (sm === "build") {
    kbdHintEl.textContent = "Shortcuts: ← / → pick • Tab / ↓ next row • Enter check & next • Space hear";
  } else if (sm === "type") {
    kbdHintEl.textContent = "Type symbol + quality + quantity (e.g. [a:]: open back unrounded long) • Enter check / next";
  } else if (sm === "listen") {
    kbdHintEl.textContent = "Shortcuts: ← / → / Tab select • Enter confirm & next • 1–2 instant • Space replay";
  } else {
    kbdHintEl.textContent = "Shortcuts: ← / → / Tab select • Enter confirm & next • 1–4 instant";
  }
}

function gradeBackVowelTypedAnswer(rawInput, item) {
  const spec = BACK_VOWEL_SPECS[item.vowel];
  let working = String(rawInput || "")
    .toLowerCase()
    .replace(/[>→=]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const wordRegex = new RegExp(`^${item.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b\\s*`, "i");
  working = working.replace(wordRegex, "").trim();

  // 1. Extract Phonetic Symbol ([uː], [ʊ], [ɔː], [ɒ], [a:] / [ɑː])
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

  // 2. Quantity
  let foundQuantity = null;
  if (/\blong\b/i.test(working)) {
    foundQuantity = "long";
    working = working.replace(/\blong\b/i, " ").replace(/\s+/g, " ").trim();
  } else if (/\bshort\b/i.test(working)) {
    foundQuantity = "short";
    working = working.replace(/\bshort\b/i, " ").replace(/\s+/g, " ").trim();
  }

  // 3. Height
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

  // 4. Backness
  let foundBackness = null;
  for (const bk of VOWEL_BACKNESSES) {
    const rx = new RegExp(`\\b${bk}\\b`, "i");
    if (rx.test(working)) {
      foundBackness = bk;
      working = working.replace(rx, " ").replace(/\s+/g, " ").trim();
      break;
    }
  }

  // 5. Rounding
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

function resetBackVowelCardState() {
  const bv = state.backVowels;
  bv.chosen = null;
  bv.selSymbol = null;
  bv.selQuantity = null;
  bv.selHeight = null;
  bv.selBackness = null;
  bv.selRounding = null;
  bv.activeRow = 0;
  bv.checked = false;
  bv.buildResult = null;
  bv.typeInput = "";
  bv.typeAttempts = 0;
  bv.typeSolved = false;
  bv.typeResult = null;
  bv.focusIdx = 0;
}

function initBackVowelDeckSession(customIndices = null) {
  const bv = state.backVowels;
  bv.score = 0;
  bv.streak = 0;
  bv.correctCount = 0;
  bv.answeredCount = 0;
  bv.missedIndices = [];
  bv.finished = false;
  bv.index = 0;
  resetBackVowelCardState();

  let indices;
  if (customIndices && customIndices.length > 0) {
    indices = shuffle(customIndices);
  } else if (bv.subMode === "build") {
    // 4 words per round for Build: pick 4 distinct back vowels (1 random word each)
    const chosenVowels = shuffle(BACK_VOWEL_IDS).slice(0, VOWEL_BUILD_ROUND_LIMIT);
    const picked = chosenVowels.map(vw => {
      const matching = [];
      BACK_VOWEL_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return matching[Math.floor(Math.random() * matching.length)];
    });
    indices = shuffle(picked);
  } else {
    // Balanced 40-word session for Sort & Type: 8 random words per each of the 5 back vowels
    const perVowel = Math.max(1, Math.floor(SESSION_WORD_LIMIT / BACK_VOWEL_IDS.length));
    const picked = BACK_VOWEL_IDS.flatMap(vw => {
      const matching = [];
      BACK_VOWEL_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, perVowel);
    });
    indices = shuffle(picked);
  }

  bv.queue = indices;
  bv.totalInDeck = indices.length;
  bv.target = BACK_VOWEL_WORDS[bv.queue[0]];
}

function advanceBackVowelDeckCard() {
  const bv = state.backVowels;
  resetBackVowelCardState();
  bv.index += 1;
  if (bv.index >= bv.queue.length) {
    bv.finished = true;
    sound.playVictory();
    render();
    return;
  }
  bv.target = BACK_VOWEL_WORDS[bv.queue[bv.index]];
  sound.playTick();
  render();
}

function answerBackVowelSort(choice) {
  const bv = state.backVowels;
  if (bv.finished || bv.chosen !== null) return;
  bv.chosen = choice;
  bv.answeredCount += 1;

  const ok = choice === bv.target.vowel;
  if (ok) {
    bv.correctCount += 1;
    bv.streak += 1;
    bv.score += 100 + Math.min(bv.streak - 1, 6) * 20;
    sound.playCorrect(bv.streak);
  } else {
    bv.streak = 0;
    const idx = bv.queue[bv.index];
    if (!bv.missedIndices.includes(idx)) {
      bv.missedIndices.push(idx);
    }
    sound.playWrong();
  }
  render();
}

function submitBackVowelBuild() {
  const bv = state.backVowels;
  if (bv.finished) return;
  if (bv.checked) {
    advanceBackVowelDeckCard();
    return;
  }

  const firstUnfilled = BACK_BUILD_ROWS.findIndex(r => bv[r.key] === null);
  if (firstUnfilled !== -1) {
    bv.activeRow = firstUnfilled;
    sound.playTick();
    render();
    return;
  }

  const spec = BACK_VOWEL_SPECS[bv.target.vowel];
  const res = {
    symbolOk: bv.selSymbol === spec.id,
    quantityOk: bv.selQuantity === spec.quantity,
    heightOk: bv.selHeight === spec.height,
    backnessOk: bv.selBackness === spec.backness,
    roundingOk: bv.selRounding === spec.rounding
  };
  res.ok = res.symbolOk && res.quantityOk && res.heightOk && res.backnessOk && res.roundingOk;

  bv.checked = true;
  bv.buildResult = res;
  bv.answeredCount += 1;

  if (res.ok) {
    bv.correctCount += 1;
    bv.streak += 1;
    bv.score += 150 + Math.min(bv.streak - 1, 6) * 25;
    sound.playCorrect(bv.streak);
  } else {
    bv.streak = 0;
    const idx = bv.queue[bv.index];
    if (!bv.missedIndices.includes(idx)) {
      bv.missedIndices.push(idx);
    }
    sound.playWrong();
  }
  render();
}

function submitBackVowelTyped(rawValue) {
  const bv = state.backVowels;
  if (bv.finished) return;
  if (bv.typeSolved) {
    advanceBackVowelDeckCard();
    return;
  }

  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return;

  bv.typeInput = rawValue;
  const isFirst = bv.typeAttempts === 0;
  bv.typeAttempts += 1;
  const res = gradeBackVowelTypedAnswer(trimmed, bv.target);
  bv.typeResult = res;

  if (isFirst) {
    bv.answeredCount += 1;
  }

  if (res.ok) {
    bv.typeSolved = true;
    if (isFirst) {
      bv.correctCount += 1;
      bv.streak += 1;
      bv.score += 180 + Math.min(bv.streak - 1, 6) * 25;
    } else {
      bv.score += 80;
    }
    sound.playCorrect(Math.max(1, bv.streak));
  } else {
    if (isFirst) {
      bv.streak = 0;
      const idx = bv.queue[bv.index];
      if (!bv.missedIndices.includes(idx)) {
        bv.missedIndices.push(idx);
      }
    }
    sound.playWrong();
  }
  render();
}

function nextBackVowelListenRound(autoPlay = false) {
  const bv = state.backVowels;
  const prevWord = bv.listenRound ? bv.listenRound.options[bv.listenRound.answerIdx].word : null;
  const pool = BACK_LISTEN_PAIRS.filter(
    p => p.long.word !== prevWord && p.short.word !== prevWord
  );
  const pair = pool[Math.floor(Math.random() * pool.length)];
  const opts = shuffle([
    { ...pair.long },
    { ...pair.short }
  ]);
  const answerIdx = Math.floor(Math.random() * 2);
  bv.focusIdx = 0;
  bv.listenRound = { pair, options: opts, answerIdx, chosenIdx: null };
  if (autoPlay) {
    setTimeout(() => {
      speakWord(opts[answerIdx].word, bv.slowSpeech ? 0.65 : 0.88, "en-GB");
    }, 120);
  }
}

function answerBackVowelListen(idx) {
  const bv = state.backVowels;
  const lr = bv.listenRound;
  if (!lr || lr.chosenIdx !== null) return;
  lr.chosenIdx = idx;
  bv.answeredCount += 1;

  const ok = idx === lr.answerIdx;
  if (ok) {
    bv.correctCount += 1;
    bv.streak += 1;
    bv.score += 120 + Math.min(bv.streak - 1, 6) * 20;
    sound.playCorrect(bv.streak);
  } else {
    bv.streak = 0;
    sound.playWrong();
  }
  render();
}

function nextBackVowelOddRound() {
  const bv = state.backVowels;
  const majorityVowel = BACK_VOWEL_IDS[Math.floor(Math.random() * BACK_VOWEL_IDS.length)];
  const otherVowels = BACK_VOWEL_IDS.filter(x => x !== majorityVowel);
  const oddVowel = otherVowels[Math.floor(Math.random() * otherVowels.length)];
  const majorityPool = shuffle(BACK_VOWEL_WORDS.filter(w => w.vowel === majorityVowel)).slice(0, 3);
  const majPairs = new Set(majorityPool.map(m => m.pairWord).filter(Boolean));
  const oddPool = BACK_VOWEL_WORDS.filter(w => w.vowel === oddVowel && !majPairs.has(w.word));
  const oddWord = oddPool[Math.floor(Math.random() * oddPool.length)];
  const options = shuffle([...majorityPool, oddWord]);
  const oddIdx = options.findIndex(o => o.word === oddWord.word);
  bv.focusIdx = 0;
  bv.oddRound = { options, oddIdx, majorityVowel, chosenIdx: null };
}

function answerBackVowelOdd(idx) {
  const bv = state.backVowels;
  const or = bv.oddRound;
  if (!or || or.chosenIdx !== null) return;
  or.chosenIdx = idx;
  bv.answeredCount += 1;

  const ok = idx === or.oddIdx;
  if (ok) {
    bv.correctCount += 1;
    bv.streak += 1;
    bv.score += 120 + Math.min(bv.streak - 1, 6) * 20;
    sound.playCorrect(bv.streak);
  } else {
    bv.streak = 0;
    sound.playWrong();
  }
  render();
}

function switchBackVowelSubMode(subMode) {
  const bv = state.backVowels;
  bv.subMode = subMode;
  bv.score = 0;
  bv.streak = 0;
  bv.correctCount = 0;
  bv.answeredCount = 0;
  bv.finished = false;
  if (subMode === "sort" || subMode === "build" || subMode === "type") {
    initBackVowelDeckSession();
  } else if (subMode === "listen") {
    nextBackVowelListenRound(true);
  } else if (subMode === "odd") {
    nextBackVowelOddRound();
  }
  updateBackVowelKbdHint();
  render();
}

function bindBackVowelSubTabs() {
  stageEl.querySelectorAll("[data-bvowel-sub]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.bvowelSub !== state.backVowels.subMode) {
        sound.playTick();
        switchBackVowelSubMode(btn.dataset.bvowelSub);
      }
    });
  });
}

function renderBackVowels() {
  const bv = state.backVowels;
  const isDeckMode = bv.subMode === "sort" || bv.subMode === "build" || bv.subMode === "type";

  const subNavHtml = `
    <div class="submode-bar" role="tablist" aria-label="Back Vowel Exercise Type">
      <button class="submode-pill ${bv.subMode === "sort" ? "active" : ""}" data-bvowel-sub="sort">
        1. Sort /uː/ · /ʊ/ · /ɔː/ · /ɒ/ · [a:]
      </button>
      <button class="submode-pill ${bv.subMode === "build" ? "active" : ""}" data-bvowel-sub="build">
        2. Quality &amp; Quantity (Build)
      </button>
      <button class="submode-pill ${bv.subMode === "type" ? "active" : ""}" data-bvowel-sub="type">
        3. Quality &amp; Quantity (Type)
      </button>
      <button class="submode-pill ${bv.subMode === "listen" ? "active" : ""}" data-bvowel-sub="listen">
        4. Listen &amp; Pick
      </button>
      <button class="submode-pill ${bv.subMode === "odd" ? "active" : ""}" data-bvowel-sub="odd">
        5. Odd One Out
      </button>
    </div>
  `;

  if (isDeckMode && bv.finished) {
    const acc = bv.answeredCount > 0 ? Math.round((bv.correctCount / bv.answeredCount) * 100) : 0;
    const missedWords = bv.missedIndices.map(i => BACK_VOWEL_WORDS[i]).filter(Boolean);

    stageEl.innerHTML = `
      ${subNavHtml}
      <div class="summary-panel">
        <div class="prompt-kicker">Back Vowels (/uː/ · /ʊ/ · /ɔː/ · /ɒ/ · [a:]) Complete</div>
        <div class="summary-score">${acc}%</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${bv.correctCount} / ${bv.answeredCount}</span></div>
          <div class="stat-chip"><span class="label">Score</span><span class="value">${bv.score}</span></div>
          <div class="stat-chip"><span class="label">Missed</span><span class="value">${missedWords.length}</span></div>
        </div>
        ${missedWords.length > 0 ? `
          <div style="margin-top:6px;font-size:0.86rem;color:var(--text-muted);font-weight:600;">Words to review:</div>
          <div class="missed-list">
            ${missedWords.map(item => `
              <div class="missed-item">
                ${escapeHtml(formatBackVowelAnswer(item))}
              </div>
            `).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Perfect score on all ${bv.totalInDeck} back-vowel words!</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `
            <button class="btn btn-primary" id="bvDrillMissedBtn">Drill Missed Only (${missedWords.length})</button>
          ` : ""}
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="bvNewDeckBtn">New Random ${bv.subMode === "build" ? `${VOWEL_BUILD_ROUND_LIMIT}-Word Round` : `${SESSION_WORD_LIMIT}-Word Run`}</button>
        </div>
      </div>
    `;
    bindBackVowelSubTabs();
    const drillBtn = document.getElementById("bvDrillMissedBtn");
    if (drillBtn) {
      drillBtn.addEventListener("click", () => {
        initBackVowelDeckSession([...bv.missedIndices]);
        sound.playTick();
        render();
      });
    }
    document.getElementById("bvNewDeckBtn").addEventListener("click", () => {
      initBackVowelDeckSession();
      sound.playTick();
      render();
    });
    return;
  }

  const accText = bv.answeredCount > 0 ? `${Math.round((bv.correctCount / bv.answeredCount) * 100)}%` : "—";
  const roundLabel = isDeckMode
    ? `${bv.index + 1} / ${bv.totalInDeck}`
    : `${bv.answeredCount + (
        (bv.subMode === "listen" && bv.listenRound && bv.listenRound.chosenIdx === null) ||
        (bv.subMode === "odd" && bv.oddRound && bv.oddRound.chosenIdx === null)
          ? 1 : 0
      )}`;

  let bodyHtml = "";

  if (bv.subMode === "sort") {
    const item = bv.target;
    const answered = bv.chosen !== null;
    const wasOk = bv.chosen === item.vowel;

    const btnCls = (val, idx) => {
      const base = `vowel-btn ${backVowelClass(val)}-vowel`;
      if (!answered) return idx === bv.focusIdx ? `${base} kbd-focus` : base;
      if (val === item.vowel) return `${base} correct`;
      if (val === bv.chosen) return `${base} wrong`;
      return base;
    };

    bodyHtml = `
      <div class="prompt-card">
        <div class="prompt-kicker">Back Vowels — Which sound is in this word?</div>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="bvSpeakBtn" title="Hear pronunciation (Space)">
            🔊 Hear
          </button>
        </div>
        ${answered ? `
          <div class="contrast-row">
            <span class="contrast-chip ${backVowelClass(item.vowel)}">
              ${escapeHtml(item.word)} ${escapeHtml(item.ipa)}
            </span>
            ${item.pairWord ? `
              <span style="color:var(--text-dim);font-size:0.85rem;">vs</span>
              <span class="contrast-chip ${backVowelClass(item.pairVowel || (item.vowel === "uː" ? "ʊ" : "uː"))}">
                ${escapeHtml(item.pairWord)} ${escapeHtml(item.pairIpa)}
              </span>
            ` : ""}
          </div>
        ` : ""}
      </div>

      <div class="vowel-choice-grid five-col">
        <button class="${btnCls("uː", 0)}" data-bvowel-pick="uː" ${answered ? "disabled" : ""}>
          <span class="key-badge">1</span>
          <span class="vowel-sym">/uː/</span>
          <span class="vowel-desc">Long close (<em>fool</em>)</span>
        </button>
        <button class="${btnCls("ʊ", 1)}" data-bvowel-pick="ʊ" ${answered ? "disabled" : ""}>
          <span class="key-badge">2</span>
          <span class="vowel-sym">/ʊ/</span>
          <span class="vowel-desc">Short half-close (<em>full</em>)</span>
        </button>
        <button class="${btnCls("ɔː", 2)}" data-bvowel-pick="ɔː" ${answered ? "disabled" : ""}>
          <span class="key-badge">3</span>
          <span class="vowel-sym">/ɔː/</span>
          <span class="vowel-desc">Long open-mid (<em>port</em>)</span>
        </button>
        <button class="${btnCls("ɒ", 3)}" data-bvowel-pick="ɒ" ${answered ? "disabled" : ""}>
          <span class="key-badge">4</span>
          <span class="vowel-sym">/ɒ/</span>
          <span class="vowel-desc">Short open rounded (<em>pot</em>)</span>
        </button>
        <button class="${btnCls("a:", 4)}" data-bvowel-pick="a:" ${answered ? "disabled" : ""}>
          <span class="key-badge">5</span>
          <span class="vowel-sym">[a:]</span>
          <span class="vowel-desc">Long open unrounded (<em>car</em>)</span>
        </button>
      </div>

      ${answered ? `
        <div class="feedback-banner ${wasOk ? "ok" : "bad"}" style="max-width:900px;width:100%;margin:0 auto;">
          <div>
            <strong>${wasOk ? "Correct!" : "Not quite!"}</strong>
            <span class="ipa-inline">${escapeHtml(formatBackVowelAnswer(item))}</span>
            <div style="font-size:0.82rem;opacity:0.88;margin-top:3px;">${escapeHtml(item.tip)}</div>
          </div>
          <button class="btn btn-primary btn-sm" id="bvNextBtn">Next →</button>
        </div>
      ` : ""}
    `;
  } else if (bv.subMode === "build") {
    const item = bv.target;
    const spec = BACK_VOWEL_SPECS[item.vowel];
    const allPicked = BACK_BUILD_ROWS.every(r => bv[r.key] !== null);
    const actualByRow = {
      selSymbol: spec.id,
      selQuantity: spec.quantity,
      selHeight: spec.height,
      selBackness: spec.backness,
      selRounding: spec.rounding
    };

    const rowStatus = row => {
      if (!bv.checked) return "";
      const ok = bv[row.key] === actualByRow[row.key];
      const expected = row.key === "selSymbol" ? spec.symbol : actualByRow[row.key];
      return ok
        ? `<span class="selector-status ok">✓ Correct</span>`
        : `<span class="selector-status bad">✗ Answer: ${escapeHtml(expected)}</span>`;
    };

    const chipCls = (row, opt) => {
      const cls = ["choice-chip"];
      if (row.isIpa) cls.push("ipa-chip");
      const actual = actualByRow[row.key];
      const selected = bv[row.key];
      if (!bv.checked) {
        if (selected === opt) cls.push("selected");
      } else {
        if (opt === actual) cls.push("correct");
        else if (opt === selected && selected !== actual) cls.push("wrong");
      }
      return cls.join(" ");
    };

    bodyHtml = `
      <div class="prompt-card">
        <div class="prompt-kicker">Back Vowels — Symbol, Quality &amp; Quantity</div>
        <p class="exam-instruction">
          Determine the phonetic symbol (<code>[uː]</code>, <code>[ʊ]</code>, <code>[ɔː]</code>, <code>[ɒ]</code>, or <code>[a:]</code>) and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>car &gt; [a:]: open back unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="bvSpeakBtn" title="Hear pronunciation (Space)">
            🔊 Hear
          </button>
        </div>
      </div>

      ${bv.checked ? `
        <div class="feedback-banner ${bv.buildResult.ok ? "ok" : "bad"}" style="max-width:860px;width:100%;margin:0 auto;">
          <div>
            <strong>${bv.buildResult.ok ? "Exact!" : "Answer:"}</strong>
            <span class="ipa-inline">${escapeHtml(formatBackVowelAnswer(item))}</span>
            <div style="font-size:0.82rem;opacity:0.88;margin-top:3px;">${escapeHtml(item.tip)}</div>
          </div>
          <button class="btn btn-primary btn-sm" id="bvNextBtn">Next →</button>
        </div>
      ` : ""}

      <div class="vowel-builder">
        ${BACK_BUILD_ROWS.map((row, rIdx) => `
          <div class="vbuild-row ${!bv.checked && bv.activeRow === rIdx ? "active-row" : ""}">
            <div class="selector-header">
              <span>${escapeHtml(row.label)}</span>
              ${rowStatus(row)}
            </div>
            <div class="chip-row">
              ${row.options.map(opt => `
                <button
                  type="button"
                  class="${chipCls(row, opt)}"
                  data-bvbuild-row="${rIdx}"
                  data-bvbuild-key="${row.key}"
                  data-bvbuild-val="${escapeHtml(opt)}"
                  ${bv.checked ? "disabled" : ""}
                >${escapeHtml(row.isIpa ? `[${opt}]` : opt)}</button>
              `).join("")}
            </div>
          </div>
        `).join("")}

        <div class="forge-actions">
          <div style="color:var(--text-muted);font-size:0.84rem;">
            ${bv.checked
              ? "Press <strong>Enter</strong> or click Next to continue."
              : allPicked
                ? "All 5 fields selected! Press <strong>Enter</strong> or Check Answer."
                : "Use <strong>← / →</strong> to pick and <strong>Tab</strong> to move down rows."}
          </div>
          <button class="btn btn-primary" id="bvBuildSubmitBtn" ${!bv.checked && !allPicked ? "disabled" : ""}>
            ${bv.checked ? "Next Word →" : "Check Answer"}
          </button>
        </div>
      </div>
    `;
  } else if (bv.subMode === "type") {
    const item = bv.target;
    const spec = BACK_VOWEL_SPECS[item.vowel];
    const r = bv.typeResult;
    const hasAttempt = bv.typeAttempts > 0;
    const inputCls = bv.typeSolved
      ? "typing-input is-ok"
      : (hasAttempt ? "typing-input is-bad" : "typing-input");

    bodyHtml = `
      <div class="prompt-card">
        <span class="no-hint-pill">Back Vowels • Free Recall</span>
        <p class="exam-instruction">
          Determine the phonetic symbol (<code>[uː]</code>, <code>[ʊ]</code>, <code>[ɔː]</code>, <code>[ɒ]</code>, or <code>[a:]</code>) and state its <strong>quality</strong> and <strong>quantity</strong>.
          e.g. <code>car &gt; [a:]: open back unrounded (long)</code>
        </p>
        <div class="word-hero-row">
          <div class="word-hero">${escapeHtml(item.word)}</div>
          <button type="button" class="speak-btn" id="bvSpeakBtn" title="Hear pronunciation">
            🔊 Hear
          </button>
        </div>
      </div>

      <div class="vbuild-quick-keys">
        <span style="font-size:0.78rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Quick insert:</span>
        ${BACK_VOWEL_IDS.map(vw => `
          <button type="button" class="ipa-key vowel-key" style="height:36px;font-size:1rem;" data-bvtype-insert="[${escapeHtml(vw)}]: " ${bv.typeSolved ? "disabled" : ""}>[${escapeHtml(vw)}]</button>
        `).join("")}
      </div>

      <form class="typing-form" id="bvTypeForm" autocomplete="off" style="max-width:820px;">
        <input
          id="bvTypeInput"
          class="${inputCls}"
          type="text"
          value="${escapeHtml(bv.typeInput)}"
          placeholder="e.g. [uː]: close back rounded long"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          ${bv.typeSolved ? "readonly" : ""}
        />
        <button class="btn btn-primary" type="submit" id="bvTypeSubmitBtn">
          ${bv.typeSolved ? "Next →" : (bv.typeAttempts > 0 ? "Retry" : "Check")}
        </button>
        ${!bv.typeSolved && bv.typeAttempts > 0 ? `
          <button class="btn" type="button" id="bvTypeSkipBtn">Skip →</button>
        ` : ""}
      </form>

      ${hasAttempt ? `
        <div class="feedback-banner ${bv.typeSolved ? "ok" : "bad"}" style="max-width:820px;width:100%;margin:0 auto;">
          <div>
            <strong>${bv.typeSolved ? (bv.typeAttempts === 1 ? "Exact match!" : `Got it on attempt #${bv.typeAttempts}!`) : `Not quite (attempt #${bv.typeAttempts}) — Answer:`}</strong>
            <span class="ipa-inline">${escapeHtml(formatBackVowelAnswer(item))}</span>
            ${!r.noExtra ? `<div style="font-size:0.82rem;margin-top:4px;opacity:0.9;">Check spelling / extra text: "<code>${escapeHtml(r.leftover)}</code>"</div>` : ""}
          </div>
          <div style="font-size:0.82rem;opacity:0.85;">
            ${bv.typeSolved ? "Press <strong>Enter</strong> for next" : "Retype and press <strong>Enter</strong>"}
          </div>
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
      ` : `
        <div style="text-align:center;color:var(--text-dim);font-size:0.84rem;">
          Type the phonetic symbol, quality (height · back · rounded), and quantity (long / short), then press <strong>Enter</strong>.
        </div>
      `}
    `;
  } else if (bv.subMode === "listen") {
    const lr = bv.listenRound;
    const answered = lr.chosenIdx !== null;
    const answerOpt = lr.options[lr.answerIdx];
    const wasOk = lr.chosenIdx === lr.answerIdx;

    bodyHtml = `
      <div class="prompt-card">
        <div class="prompt-kicker">Back Vowels — Listen &amp; Pick (/uː/ · /ʊ/ · /ɔː/ · /ɒ/ · [a:])</div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;margin:6px 0;">
          <button type="button" class="listen-hero-btn" id="bvListenPlayBtn">
            🔊 Play Word
          </button>
          <button type="button" class="btn btn-sm" id="bvSlowToggleBtn">
            ${bv.slowSpeech ? "🐢 Speed: Slow" : "⚡ Speed: Normal"}
          </button>
        </div>
        <div style="font-size:0.82rem;color:var(--text-dim);">Press <strong>Space</strong> to replay</div>
      </div>

      <div class="vowel-choice-grid two-col">
        ${lr.options.map((opt, idx) => {
          let cls = `vowel-btn ${backVowelClass(opt.vowel)}-vowel`;
          if (!answered && idx === bv.focusIdx) {
            cls += " kbd-focus";
          } else if (answered) {
            if (idx === lr.answerIdx) cls += " correct";
            else if (idx === lr.chosenIdx) cls += " wrong";
          }
          return `
            <button class="${cls}" data-bvlisten-idx="${idx}" ${answered ? "disabled" : ""}>
              <span class="key-badge">${idx + 1}</span>
              <span class="vowel-sym" style="font-family:var(--font-ui);font-size:2rem;color:#fff;">${escapeHtml(opt.word)}</span>
              <span class="vowel-desc">${answered ? `${escapeHtml(opt.ipa)} (${backVowelLabel(opt.vowel)})` : "← → Tab • Enter"}</span>
            </button>
          `;
        }).join("")}
      </div>

      ${answered ? `
        <div class="feedback-banner ${wasOk ? "ok" : "bad"}" style="max-width:720px;width:100%;margin:0 auto;">
          <div>
            <strong>${wasOk ? "Sharp ear!" : "Close!"}</strong>
            It was <strong>${escapeHtml(answerOpt.word)}</strong> <span class="ipa-inline">${escapeHtml(answerOpt.ipa)}</span>
            (${backVowelLabel(answerOpt.vowel)}).
            <div style="display:inline-flex;flex-wrap:wrap;gap:6px;margin-left:8px;">
              <button type="button" class="btn btn-sm" data-bvcompare-word="${escapeHtml(lr.pair.long.word)}">🔊 ${escapeHtml(lr.pair.long.word)}</button>
              <button type="button" class="btn btn-sm" data-bvcompare-word="${escapeHtml(lr.pair.short.word)}">🔊 ${escapeHtml(lr.pair.short.word)}</button>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" id="bvNextBtn">Next →</button>
        </div>
      ` : ""}
    `;
  } else {
    const or = bv.oddRound;
    const answered = or.chosenIdx !== null;
    const oddOpt = or.options[or.oddIdx];
    const wasOk = or.chosenIdx === or.oddIdx;

    bodyHtml = `
      <div class="prompt-card">
        <div class="prompt-kicker">Odd One Out — /uː/ · /ʊ/ · /ɔː/ · /ɒ/ · [a:]</div>
        <div style="font-size:1.2rem;font-weight:700;color:#fff;">
          3 words share the same back vowel. Pick the <strong>1 word</strong> with the different vowel!
        </div>
      </div>

      <div class="sniper-grid" style="max-width:760px;width:100%;margin:0 auto;">
        ${or.options.map((opt, idx) => {
          let cls = "symbol-option";
          if (!answered && idx === bv.focusIdx) {
            cls += " kbd-focus";
          } else if (answered) {
            if (idx === or.oddIdx) cls += " correct";
            else if (idx === or.chosenIdx) cls += " wrong";
          }
          return `
            <button class="${cls}" data-bvodd-idx="${idx}" ${answered ? "disabled" : ""}>
              <span class="key-badge">${idx + 1}</span>
              <span class="opt-ipa" style="font-family:var(--font-ui);font-size:1.85rem;">${escapeHtml(opt.word)}</span>
              <span class="opt-sub">${answered ? `${escapeHtml(opt.ipa)} • ${backVowelLabel(opt.vowel)}` : ""}</span>
            </button>
          `;
        }).join("")}
      </div>

      ${answered ? `
        <div class="feedback-banner ${wasOk ? "ok" : "bad"}" style="max-width:760px;width:100%;margin:0 auto;">
          <div>
            <strong>${wasOk ? "Nailed it!" : "Not quite!"}</strong>
            <strong>${escapeHtml(oddOpt.word)}</strong> (${escapeHtml(oddOpt.ipa)}) has
            <strong>/${oddOpt.vowel}/</strong>, while the other three have <strong>/${or.majorityVowel}/</strong>.
          </div>
          <button class="btn btn-primary btn-sm" id="bvNextBtn">Next →</button>
        </div>
      ` : ""}
    `;
  }

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">${isDeckMode ? "Word" : "Round"}</span><span class="value">${roundLabel}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${bv.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${bv.streak}</span></div>
        <div class="stat-chip"><span class="label">${bv.subMode === "type" ? "1st-Try Acc" : "Accuracy"}</span><span class="value">${accText}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="bvRestartBtn">Restart</button>
      </div>
    </div>

    ${subNavHtml}
    ${bodyHtml}
  `;

  bindBackVowelSubTabs();

  document.getElementById("bvRestartBtn").addEventListener("click", () => {
    switchBackVowelSubMode(bv.subMode);
    sound.playTick();
  });

  if (bv.subMode === "sort") {
    stageEl.querySelectorAll("[data-bvowel-pick]").forEach(btn => {
      btn.addEventListener("click", () => answerBackVowelSort(btn.dataset.bvowelPick));
    });
    const speakBtn = document.getElementById("bvSpeakBtn");
    if (speakBtn) speakBtn.addEventListener("click", () => speakWord(bv.target.word, 0.88, "en-GB"));
    const nextBtn = document.getElementById("bvNextBtn");
    if (nextBtn) nextBtn.addEventListener("click", advanceBackVowelDeckCard);
  } else if (bv.subMode === "build") {
    stageEl.querySelectorAll("[data-bvbuild-key]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (state.backVowels.checked) return;
        const key = btn.dataset.bvbuildKey;
        const val = btn.dataset.bvbuildVal;
        const rowIdx = Number(btn.dataset.bvbuildRow);
        state.backVowels[key] = val;
        const nextRow = BACK_BUILD_ROWS.findIndex((r, i) => i > rowIdx && state.backVowels[r.key] === null);
        state.backVowels.activeRow = nextRow !== -1 ? nextRow : rowIdx;
        sound.playTick();
        render();
      });
    });
    const speakBtn = document.getElementById("bvSpeakBtn");
    if (speakBtn) speakBtn.addEventListener("click", () => speakWord(bv.target.word, 0.88, "en-GB"));
    const submitBtn = document.getElementById("bvBuildSubmitBtn");
    if (submitBtn) submitBtn.addEventListener("click", submitBackVowelBuild);
    const nextBtn = document.getElementById("bvNextBtn");
    if (nextBtn) nextBtn.addEventListener("click", advanceBackVowelDeckCard);
  } else if (bv.subMode === "type") {
    const inputEl = document.getElementById("bvTypeInput");
    const formEl = document.getElementById("bvTypeForm");
    if (!bv.typeSolved && inputEl) {
      inputEl.focus();
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      inputEl.addEventListener("input", e => {
        state.backVowels.typeInput = e.target.value;
      });
    } else if (bv.typeSolved) {
      const submitBtn = document.getElementById("bvTypeSubmitBtn");
      if (submitBtn) submitBtn.focus();
    }

    stageEl.querySelectorAll("[data-bvtype-insert]").forEach(btn => {
      btn.addEventListener("mousedown", e => e.preventDefault());
      btn.addEventListener("click", () => {
        if (!inputEl || state.backVowels.typeSolved) return;
        const txt = btn.dataset.bvtypeInsert;
        const start = inputEl.selectionStart ?? inputEl.value.length;
        const end = inputEl.selectionEnd ?? inputEl.value.length;
        inputEl.value = inputEl.value.slice(0, start) + txt + inputEl.value.slice(end);
        state.backVowels.typeInput = inputEl.value;
        const pos = start + txt.length;
        inputEl.focus();
        inputEl.setSelectionRange(pos, pos);
        sound.playTick();
      });
    });

    formEl.addEventListener("submit", e => {
      e.preventDefault();
      submitBackVowelTyped(inputEl ? inputEl.value : state.backVowels.typeInput);
    });
    const skipBtn = document.getElementById("bvTypeSkipBtn");
    if (skipBtn) skipBtn.addEventListener("click", advanceBackVowelDeckCard);
    const speakBtn = document.getElementById("bvSpeakBtn");
    if (speakBtn) speakBtn.addEventListener("click", () => speakWord(bv.target.word, 0.88, "en-GB"));
  } else if (bv.subMode === "listen") {
    const lr = bv.listenRound;
    const playBtn = document.getElementById("bvListenPlayBtn");
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        speakWord(lr.options[lr.answerIdx].word, bv.slowSpeech ? 0.65 : 0.88, "en-GB");
      });
    }
    const slowBtn = document.getElementById("bvSlowToggleBtn");
    if (slowBtn) {
      slowBtn.addEventListener("click", () => {
        bv.slowSpeech = !bv.slowSpeech;
        sound.playTick();
        render();
      });
    }
    stageEl.querySelectorAll("[data-bvlisten-idx]").forEach(btn => {
      btn.addEventListener("click", () => answerBackVowelListen(Number(btn.dataset.bvlistenIdx)));
    });
    stageEl.querySelectorAll("[data-bvcompare-word]").forEach(btn => {
      btn.addEventListener("click", () => speakWord(btn.dataset.bvcompareWord, bv.slowSpeech ? 0.65 : 0.88, "en-GB"));
    });
    const nextBtn = document.getElementById("bvNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        nextBackVowelListenRound(true);
        sound.playTick();
        render();
      });
    }
  } else {
    stageEl.querySelectorAll("[data-bvodd-idx]").forEach(btn => {
      btn.addEventListener("click", () => answerBackVowelOdd(Number(btn.dataset.bvoddIdx)));
    });
    const nextBtn = document.getElementById("bvNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        nextBackVowelOddRound();
        sound.playTick();
        render();
      });
    }
  }
}

// ============================================================
// MODE 1: FEATURE FORGE (Symbol -> Place + Manner + Voicing)
// ============================================================
function nextForgeRound(isFirst = false) {
  const prevId = state.forge.target ? state.forge.target.id : null;
  state.forge.target = pickNextPhoneme(prevId);
  state.forge.selectedPlace = null;
  state.forge.selectedManner = null;
  state.forge.selectedVoicing = null;
  state.forge.checked = false;
  state.forge.wasCorrect = false;
  if (!isFirst) state.forge.round += 1;
}

function submitForge() {
  const f = state.forge;
  if (f.checked) {
    nextForgeRound();
    sound.playTick();
    render();
    return;
  }
  if (!f.selectedPlace || !f.selectedManner || !f.selectedVoicing) return;

  const t = f.target;
  const placeOk = f.selectedPlace === t.place;
  const mannerOk = f.selectedManner === t.manner;
  const voicingOk = f.selectedVoicing === t.voicing;
  const allOk = placeOk && mannerOk && voicingOk;

  f.checked = true;
  f.wasCorrect = allOk;
  recordResult(t.id, allOk);

  if (allOk) {
    f.streak += 1;
    f.score += 100 + Math.min(f.streak - 1, 5) * 20;
    sound.playCorrect(f.streak);
  } else {
    f.streak = 0;
    sound.playWrong();
  }
  render();
}

function renderForge() {
  const f = state.forge;
  const t = f.target;
  const canSubmit = Boolean(f.selectedPlace && f.selectedManner && f.selectedVoicing);

  const statusBadge = (selected, actual) => {
    if (!f.checked) return "";
    return selected === actual
      ? `<span class="selector-status ok">✓ Correct</span>`
      : `<span class="selector-status bad">✗ Answer: ${escapeHtml(actual)}</span>`;
  };

  const chipClass = (value, selected, actual, extra = "") => {
    const cls = ["choice-chip", extra];
    if (!f.checked) {
      if (selected === value) cls.push("selected");
    } else {
      if (value === actual) cls.push("correct");
      else if (value === selected && selected !== actual) cls.push("wrong");
    }
    return cls.filter(Boolean).join(" ");
  };

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Round</span><span class="value">${f.round}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${f.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${f.streak}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="forgeResetSession">Reset Score</button>
      </div>
    </div>

    <div class="prompt-card">
      <div class="prompt-kicker">Forge the 3 Articulatory Features</div>
      <div class="ipa-hero">${escapeHtml(t.symbol)}</div>
      ${state.hints ? `<div class="hint-badge">Example: ${renderHighlightedExample(t)}</div>` : ""}
    </div>

    ${f.checked ? `
      <div class="feedback-banner ${f.wasCorrect ? "ok" : "bad"}">
        <div>
          <strong>${f.wasCorrect ? "Perfect articulation!" : "Not quite — review the highlighted features:"}</strong>
          <span class="ipa-inline">${escapeHtml(t.symbol)}</span> : ${escapeHtml(formatDescription(t))}
        </div>
        <div style="font-size:0.84rem;opacity:0.9">${escapeHtml(t.tip)}</div>
      </div>
    ` : ""}

    <div class="forge-grid">
      <div class="selector-group">
        <div class="selector-header">
          <span>1. Place of Articulation</span>
          ${statusBadge(f.selectedPlace, t.place)}
        </div>
        <div class="chip-row">
          ${PLACES.map(place => `
            <button
              class="${chipClass(place, f.selectedPlace, t.place)}"
              data-forge-place="${escapeHtml(place)}"
              ${f.checked ? "disabled" : ""}
            >${escapeHtml(place)}</button>
          `).join("")}
        </div>
      </div>

      <div class="selector-group">
        <div class="selector-header">
          <span>2. Manner of Articulation</span>
          ${statusBadge(f.selectedManner, t.manner)}
        </div>
        <div class="chip-row">
          ${MANNERS.map(manner => `
            <button
              class="${chipClass(manner, f.selectedManner, t.manner)}"
              data-forge-manner="${escapeHtml(manner)}"
              ${f.checked ? "disabled" : ""}
            >${escapeHtml(manner)}</button>
          `).join("")}
        </div>
      </div>

      <div class="selector-group">
        <div class="selector-header">
          <span>3. Voicing</span>
          ${statusBadge(f.selectedVoicing, t.voicing)}
        </div>
        <div class="chip-row">
          ${VOICINGS.map(voicing => `
            <button
              class="${chipClass(voicing, f.selectedVoicing, t.voicing, voicing === "voiced" ? "voiced-opt" : "voiceless-opt")}"
              data-forge-voicing="${escapeHtml(voicing)}"
              ${f.checked ? "disabled" : ""}
            >${voicing === "voiced" ? "🔊 voiced" : "💨 voiceless"}</button>
          `).join("")}
        </div>
      </div>
    </div>

    <div class="forge-actions">
      <div style="color:var(--text-muted);font-size:0.86rem;">
        ${f.checked
          ? "Press <strong>Enter</strong> or click Next to continue."
          : canSubmit
            ? "Ready! Press <strong>Enter</strong> or Check Answer."
            : "Select Place, Manner, and Voicing to forge this consonant."}
      </div>
      <button class="btn btn-primary" id="forgeSubmitBtn" ${!f.checked && !canSubmit ? "disabled" : ""}>
        ${f.checked ? "Next Phoneme →" : "Check Answer"}
      </button>
    </div>
  `;

  stageEl.querySelectorAll("[data-forge-place]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.forge.selectedPlace = btn.dataset.forgePlace;
      sound.playTick();
      render();
    });
  });
  stageEl.querySelectorAll("[data-forge-manner]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.forge.selectedManner = btn.dataset.forgeManner;
      sound.playTick();
      render();
    });
  });
  stageEl.querySelectorAll("[data-forge-voicing]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.forge.selectedVoicing = btn.dataset.forgeVoicing;
      sound.playTick();
      render();
    });
  });

  document.getElementById("forgeSubmitBtn").addEventListener("click", submitForge);
  document.getElementById("forgeResetSession").addEventListener("click", () => {
    state.forge.score = 0;
    state.forge.streak = 0;
    state.forge.round = 1;
    nextForgeRound(true);
    render();
  });
}

// ============================================================
// MODE 2: SYMBOL SNIPER (Features -> Symbol)
// ============================================================
function nextSniperRound(isFirst = false) {
  const prevId = state.sniper.target ? state.sniper.target.id : null;
  const target = pickNextPhoneme(prevId);
  const distractors = getSmartDistractors(target, 3);
  state.sniper.target = target;
  state.sniper.options = shuffle([target, ...distractors]);
  state.sniper.answeredId = null;
  if (!isFirst) state.sniper.round += 1;
}

function chooseSniperOption(id) {
  const s = state.sniper;
  if (s.answeredId) return;
  s.answeredId = id;
  const ok = id === s.target.id;
  recordResult(s.target.id, ok);

  if (ok) {
    s.streak += 1;
    s.score += 100 + Math.min(s.streak - 1, 6) * 15;
    sound.playCorrect(s.streak);
  } else {
    s.streak = 0;
    sound.playWrong();
  }
  render();
}

function renderSniper() {
  const s = state.sniper;
  const t = s.target;
  const answered = Boolean(s.answeredId);
  const wasOk = s.answeredId === t.id;
  const chosen = s.answeredId ? PHONEME_BY_ID[s.answeredId] : null;

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Round</span><span class="value">${s.round}</span></div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${s.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${s.streak}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="sniperResetBtn">Reset Score</button>
      </div>
    </div>

    <div class="prompt-card">
      <div class="prompt-kicker">Identify the IPA Symbol</div>
      <div class="feature-hero">
        <span class="feature-pill place">${escapeHtml(t.place)}</span>
        <span class="feature-pill manner">${escapeHtml(t.manner)}</span>
        <span class="feature-pill ${t.voicing}">${escapeHtml(t.voicing)}</span>
      </div>
      ${state.hints ? `<div class="hint-badge">Example cue: ${renderHighlightedExample(t)}</div>` : ""}
    </div>

    <div class="sniper-grid">
      ${s.options.map((opt, idx) => {
        let cls = "symbol-option";
        if (answered) {
          if (opt.id === t.id) cls += " correct";
          else if (opt.id === s.answeredId) cls += " wrong";
        }
        return `
          <button class="${cls}" data-sniper-id="${escapeHtml(opt.id)}" ${answered ? "disabled" : ""}>
            <span class="key-badge">${idx + 1}</span>
            <span class="opt-ipa">${escapeHtml(opt.symbol)}</span>
            <span class="opt-sub">${answered ? escapeHtml(formatDescription(opt)) : ""}</span>
          </button>
        `;
      }).join("")}
    </div>

    ${answered ? `
      <div class="feedback-banner ${wasOk ? "ok" : "bad"}">
        <div>
          ${wasOk
            ? `<strong>Spot on!</strong> <span class="ipa-inline">${escapeHtml(t.symbol)}</span> is <em>${escapeHtml(formatDescription(t))}</em>.`
            : `<strong>Close!</strong> You picked <span class="ipa-inline">${escapeHtml(chosen.symbol)}</span> (${escapeHtml(formatDescription(chosen))}). Correct answer: <span class="ipa-inline">${escapeHtml(t.symbol)}</span>.`
          }
        </div>
        <button class="btn btn-primary btn-sm" id="sniperNextBtn">Next →</button>
      </div>
    ` : ""}
  `;

  stageEl.querySelectorAll("[data-sniper-id]").forEach(btn => {
    btn.addEventListener("click", () => chooseSniperOption(btn.dataset.sniperId));
  });

  const nextBtn = document.getElementById("sniperNextBtn");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      nextSniperRound();
      sound.playTick();
      render();
    });
  }

  document.getElementById("sniperResetBtn").addEventListener("click", () => {
    state.sniper.score = 0;
    state.sniper.streak = 0;
    state.sniper.round = 1;
    nextSniperRound(true);
    render();
  });
}

// ============================================================
// MODE 3: IPA MATRIX (Interactive 8x7 Articulatory Chart)
// ============================================================
function getPhonemeAt(place, manner, voicing) {
  return PHONEMES.find(
    p => p.place === place && p.manner === manner && p.voicing === voicing
  ) || null;
}

function startMatrixTicker() {
  if (state.matrix.timerHandle) clearInterval(state.matrix.timerHandle);
  state.matrix.timerHandle = setInterval(() => {
    if (state.mode !== "matrix" || state.matrix.finished) return;
    state.matrix.elapsedSec = Math.floor((Date.now() - state.matrix.startedAt) / 1000);
    const el = document.getElementById("matrixTimerVal");
    if (el) el.textContent = formatTime(state.matrix.elapsedSec);
  }, 500);
}

function initMatrixGame() {
  clearTimers();
  state.matrix.queue = shuffle(PHONEMES.map(p => p.id));
  state.matrix.placed = {};
  state.matrix.mistakes = 0;
  state.matrix.peekLevel = 0;
  state.matrix.startedAt = Date.now();
  state.matrix.elapsedSec = 0;
  state.matrix.finished = false;
  state.matrix.flashSlot = null;
  startMatrixTicker();
}

function handleMatrixSlotClick(place, manner, voicing) {
  const m = state.matrix;
  if (m.finished || m.queue.length === 0) return;

  const currentId = m.queue[0];
  const current = PHONEME_BY_ID[currentId];
  const slotKey = `${place}|${manner}|${voicing}`;

  const isCorrect =
    current.place === place &&
    current.manner === manner &&
    current.voicing === voicing;

  if (isCorrect) {
    m.placed[currentId] = true;
    m.queue.shift();
    m.peekLevel = 0;
    m.flashSlot = { key: slotKey, type: "ok" };
    recordResult(currentId, true);

    if (m.queue.length === 0) {
      m.finished = true;
      clearTimers();
      m.elapsedSec = Math.floor((Date.now() - m.startedAt) / 1000);
      if (progress.matrixBestSec === null || m.elapsedSec < progress.matrixBestSec) {
        progress.matrixBestSec = m.elapsedSec;
        saveProgress();
      }
      sound.playVictory();
    } else {
      sound.playCorrect(Object.keys(m.placed).length);
    }
  } else {
    m.mistakes += 1;
    m.flashSlot = { key: slotKey, type: "bad" };
    recordResult(currentId, false);
    sound.playWrong();
  }

  render();
  setTimeout(() => {
    if (state.matrix.flashSlot && state.matrix.flashSlot.key === slotKey) {
      state.matrix.flashSlot = null;
    }
  }, 450);
}

function renderMatrix() {
  const m = state.matrix;
  const placedCount = Object.keys(m.placed).length;
  const current = m.queue.length > 0 ? PHONEME_BY_ID[m.queue[0]] : null;

  let peekText = "";
  if (current && m.peekLevel > 0) {
    const clues = [];
    if (m.peekLevel >= 1) clues.push(`Place: ${current.place}`);
    if (m.peekLevel >= 2) clues.push(`Manner: ${current.manner}`);
    if (m.peekLevel >= 3) clues.push(`Voicing: ${current.voicing}`);
    peekText = clues.join(" • ");
  }

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Placed</span><span class="value">${placedCount} / ${PHONEMES.length}</span></div>
        <div class="stat-chip"><span class="label">Mistakes</span><span class="value">${m.mistakes}</span></div>
        <div class="stat-chip timer"><span class="label">Time</span><span class="value" id="matrixTimerVal">${formatTime(m.elapsedSec)}</span></div>
        ${progress.matrixBestSec !== null ? `<div class="stat-chip"><span class="label">Best</span><span class="value">${formatTime(progress.matrixBestSec)}</span></div>` : ""}
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="matrixGridToggle" title="Toggle between guided 25 slots or fully open exam grid">
          ${m.openGrid ? "Grid: Open (Hard)" : "Grid: Guided"}
        </button>
        <button class="btn btn-sm" id="matrixRestartBtn">Restart</button>
      </div>
    </div>

    ${m.finished ? `
      <div class="feedback-banner ok">
        <div>
          <strong>Chart Complete!</strong> You placed all 25 consonants in <strong>${formatTime(m.elapsedSec)}</strong> with <strong>${m.mistakes}</strong> mistake${m.mistakes === 1 ? "" : "s"}.
        </div>
        <button class="btn btn-primary btn-sm" id="matrixPlayAgain">Play Again</button>
      </div>
    ` : `
      <div class="matrix-banner">
        <div class="matrix-deal">
          <div class="deal-tile">${escapeHtml(current.symbol)}</div>
          <div class="deal-meta">
            <h3>Place <span style="font-family:var(--font-ipa)">${escapeHtml(current.symbol)}</span> on the IPA Chart</h3>
            <p>
              ${state.hints ? `Example: ${renderHighlightedExample(current)} • ` : ""}
              Left slot = <strong style="color:var(--voiceless)">voiceless</strong>, Right slot = <strong style="color:var(--voiced)">voiced</strong>
            </p>
            ${peekText ? `<p style="color:#fde68a;margin-top:4px;font-weight:600">Hint: ${escapeHtml(peekText)}</p>` : ""}
          </div>
        </div>
        <button class="btn btn-sm" id="matrixPeekBtn" ${m.peekLevel >= 3 ? "disabled" : ""}>
          💡 Reveal Clue (${m.peekLevel}/3)
        </button>
      </div>
    `}

    <div class="chart-scroll">
      <table class="ipa-chart" aria-label="Interactive IPA Consonant Chart">
        <thead>
          <tr>
            <th class="row-head">Manner \\ Place</th>
            ${PLACES.map(pl => `<th>${escapeHtml(pl)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${MANNERS.map(manner => `
            <tr>
              <th class="row-head">${escapeHtml(manner)}</th>
              ${PLACES.map(place => {
                const vl = getPhonemeAt(place, manner, "voiceless");
                const vd = getPhonemeAt(place, manner, "voiced");
                const hasAny = Boolean(vl || vd);

                const renderSlot = (phoneme, voicing) => {
                  const key = `${place}|${manner}|${voicing}`;
                  const isPlaced = phoneme && m.placed[phoneme.id];
                  const isInteractive = !m.finished && (m.openGrid || Boolean(phoneme)) && !isPlaced;
                  const flash = m.flashSlot && m.flashSlot.key === key
                    ? (m.flashSlot.type === "ok" ? "flash-ok" : "flash-bad")
                    : "";

                  if (!phoneme && !m.openGrid) {
                    return `<button class="slot-btn inactive" tabindex="-1" aria-hidden="true"></button>`;
                  }

                  if (isPlaced) {
                    return `
                      <button class="slot-btn filled ${voicing}-slot ${flash}" disabled title="${escapeHtml(phoneme.symbol)} : ${escapeHtml(formatDescription(phoneme))}">
                        ${escapeHtml(phoneme.ipa)}
                      </button>
                    `;
                  }

                  return `
                    <button
                      class="slot-btn ${voicing}-slot ${flash}"
                      data-slot-place="${escapeHtml(place)}"
                      data-slot-manner="${escapeHtml(manner)}"
                      data-slot-voicing="${escapeHtml(voicing)}"
                      ${isInteractive ? "" : "disabled"}
                      title="${escapeHtml(place)} ${escapeHtml(manner)} ${escapeHtml(voicing)}"
                    >
                      <span class="slot-tiny">${voicing === "voiceless" ? "VL" : "VD"}</span>
                    </button>
                  `;
                };

                return `
                  <td>
                    <div class="chart-cell ${!hasAny && !m.openGrid ? "empty-cell" : ""}">
                      ${renderSlot(vl, "voiceless")}
                      ${renderSlot(vd, "voiced")}
                    </div>
                  </td>
                `;
              }).join("")}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  stageEl.querySelectorAll("[data-slot-place]").forEach(btn => {
    btn.addEventListener("click", () => {
      handleMatrixSlotClick(
        btn.dataset.slotPlace,
        btn.dataset.slotManner,
        btn.dataset.slotVoicing
      );
    });
  });

  document.getElementById("matrixRestartBtn").addEventListener("click", () => {
    initMatrixGame();
    sound.playTick();
    render();
  });

  const playAgain = document.getElementById("matrixPlayAgain");
  if (playAgain) {
    playAgain.addEventListener("click", () => {
      initMatrixGame();
      sound.playTick();
      render();
    });
  }

  const peekBtn = document.getElementById("matrixPeekBtn");
  if (peekBtn) {
    peekBtn.addEventListener("click", () => {
      if (state.matrix.peekLevel < 3) {
        state.matrix.peekLevel += 1;
        sound.playTick();
        render();
      }
    });
  }

  document.getElementById("matrixGridToggle").addEventListener("click", () => {
    state.matrix.openGrid = !state.matrix.openGrid;
    sound.playTick();
    render();
  });
}

// ============================================================
// MODE 4: 60s BLITZ (Mixed Rapid-Fire Arcade)
// ============================================================
function generateBlitzQuestion() {
  const types = ["desc_to_symbol", "voicing_twin", "symbol_to_place", "symbol_to_manner", "odd_place"];
  const kind = types[Math.floor(Math.random() * types.length)];

  if (kind === "voicing_twin") {
    const paired = PHONEMES.filter(p => p.pair);
    const target = paired[Math.floor(Math.random() * paired.length)];
    const partner = PHONEME_BY_ID[target.pair];
    const distractors = getSmartDistractors(partner, 4).filter(d => d.id !== target.id).slice(0, 3);
    const opts = shuffle([partner, ...distractors]);
    return {
      kicker: "Voicing Twin",
      promptHtml: `What is the <span class="feature-pill ${partner.voicing}">${partner.voicing}</span> counterpart of <span class="ipa-hero" style="font-size:2.4rem;vertical-align:middle">${escapeHtml(target.symbol)}</span> ?`,
      options: opts.map(o => ({ label: o.symbol, sub: "", isIpa: true })),
      correctIndex: opts.findIndex(o => o.id === partner.id),
      phonemeId: partner.id
    };
  }

  if (kind === "symbol_to_place") {
    const target = pickNextPhoneme();
    const otherPlaces = shuffle(PLACES.filter(pl => pl !== target.place)).slice(0, 3);
    const opts = shuffle([target.place, ...otherPlaces]);
    return {
      kicker: "Place of Articulation",
      promptHtml: `<div class="ipa-hero">${escapeHtml(target.symbol)}</div>`,
      options: opts.map(pl => ({ label: pl, sub: "", isIpa: false })),
      correctIndex: opts.indexOf(target.place),
      phonemeId: target.id
    };
  }

  if (kind === "symbol_to_manner") {
    const target = pickNextPhoneme();
    const otherManners = shuffle(MANNERS.filter(mn => mn !== target.manner)).slice(0, 3);
    const opts = shuffle([target.manner, ...otherManners]);
    return {
      kicker: "Manner of Articulation",
      promptHtml: `<div class="ipa-hero">${escapeHtml(target.symbol)}</div>`,
      options: opts.map(mn => ({ label: mn, sub: "", isIpa: false })),
      correctIndex: opts.indexOf(target.manner),
      phonemeId: target.id
    };
  }

  if (kind === "odd_place") {
    // Pick a place with at least 3 consonants (Bilabial, Alveolar, Palato-alveolar, Velar)
    const richPlaces = PLACES.filter(pl => PHONEMES.filter(p => p.place === pl).length >= 3);
    const place = richPlaces[Math.floor(Math.random() * richPlaces.length)];
    const samePlace = shuffle(PHONEMES.filter(p => p.place === place)).slice(0, 3);
    const outsiders = PHONEMES.filter(p => p.place !== place);
    const oddOne = outsiders[Math.floor(Math.random() * outsiders.length)];
    const opts = shuffle([...samePlace, oddOne]);
    return {
      kicker: "Odd One Out",
      promptHtml: `Which consonant is <strong>NOT</strong> <span class="feature-pill place">${escapeHtml(place)}</span> ?`,
      options: opts.map(o => ({ label: o.symbol, sub: "", isIpa: true })),
      correctIndex: opts.findIndex(o => o.id === oddOne.id),
      phonemeId: oddOne.id
    };
  }

  // Default: desc_to_symbol
  const target = pickNextPhoneme();
  const distractors = getSmartDistractors(target, 3);
  const opts = shuffle([target, ...distractors]);
  return {
    kicker: "Symbol Match",
    promptHtml: `
      <div class="feature-hero">
        <span class="feature-pill place">${escapeHtml(target.place)}</span>
        <span class="feature-pill manner">${escapeHtml(target.manner)}</span>
        <span class="feature-pill ${target.voicing}">${escapeHtml(target.voicing)}</span>
      </div>
    `,
    options: opts.map(o => ({ label: o.symbol, sub: "", isIpa: true })),
    correctIndex: opts.findIndex(o => o.id === target.id),
    phonemeId: target.id
  };
}

function startBlitz() {
  clearTimers();
  const b = state.blitz;
  b.phase = "playing";
  b.timeLeft = 60;
  b.score = 0;
  b.streak = 0;
  b.bestStreak = 0;
  b.answered = 0;
  b.correct = 0;
  b.chosenIndex = null;
  b.question = generateBlitzQuestion();

  b.timerHandle = setInterval(() => {
    if (state.mode !== "blitz" || b.phase !== "playing") return;
    b.timeLeft -= 1;
    if (b.timeLeft <= 10 && b.timeLeft > 0) {
      sound.playTickUrgent();
    }
    if (b.timeLeft <= 0) {
      b.timeLeft = 0;
      b.phase = "over";
      clearTimers();
      if (b.score > progress.blitzBest) {
        progress.blitzBest = b.score;
        saveProgress();
      }
      sound.playVictory();
      render();
      return;
    }
    const timerVal = document.getElementById("blitzTimerVal");
    const timerChip = document.getElementById("blitzTimerChip");
    const fill = document.getElementById("blitzProgressFill");
    if (timerVal) timerVal.textContent = `${b.timeLeft}s`;
    if (timerChip) timerChip.classList.toggle("urgent", b.timeLeft <= 10);
    if (fill) {
      fill.style.width = `${(b.timeLeft / 60) * 100}%`;
      fill.classList.toggle("urgent", b.timeLeft <= 10);
    }
  }, 1000);

  sound.playTick();
  render();
}

function answerBlitz(index) {
  const b = state.blitz;
  if (b.phase !== "playing" || b.chosenIndex !== null) return;
  b.chosenIndex = index;
  b.answered += 1;

  const ok = index === b.question.correctIndex;
  recordResult(b.question.phonemeId, ok);

  if (ok) {
    b.correct += 1;
    b.streak += 1;
    b.bestStreak = Math.max(b.bestStreak, b.streak);
    const mult = Math.min(4, 1 + Math.floor(b.streak / 3));
    b.score += 100 * mult;
    sound.playCorrect(b.streak);
  } else {
    b.streak = 0;
    sound.playWrong();
  }
  render();

  b.advanceHandle = setTimeout(() => {
    if (state.mode === "blitz" && b.phase === "playing") {
      b.chosenIndex = null;
      b.question = generateBlitzQuestion();
      render();
    }
  }, ok ? 380 : 820);
}

function renderBlitz() {
  const b = state.blitz;

  if (b.phase === "ready") {
    stageEl.innerHTML = `
      <div class="blitz-start-panel">
        <div class="ipa-hero">⚡ 60s Blitz</div>
        <h2 style="font-size:1.35rem;">Mixed Articulatory Arcade Challenge</h2>
        <p style="max-width:540px;color:var(--text-muted);">
          60 seconds of rapid-fire Symbol Matching, Voicing Twins, Place &amp; Manner identification, and Odd-One-Out rounds. Chain combos for up to <strong>4×</strong> multiplier!
        </p>
        ${progress.blitzBest > 0 ? `<div class="stat-chip streak"><span class="label">High Score</span><span class="value">${progress.blitzBest}</span></div>` : ""}
        <button class="btn btn-primary" id="blitzStartBtn" style="padding:13px 28px;font-size:1rem;">Start 60s Blitz</button>
      </div>
    `;
    document.getElementById("blitzStartBtn").addEventListener("click", startBlitz);
    return;
  }

  if (b.phase === "over") {
    const acc = b.answered > 0 ? Math.round((b.correct / b.answered) * 100) : 0;
    stageEl.innerHTML = `
      <div class="summary-panel">
        <div class="prompt-kicker">Time's Up!</div>
        <div class="summary-score">${b.score}</div>
        <div class="summary-grid">
          <div class="stat-chip"><span class="label">Accuracy</span><span class="value">${acc}%</span></div>
          <div class="stat-chip"><span class="label">Correct</span><span class="value">${b.correct} / ${b.answered}</span></div>
          <div class="stat-chip streak"><span class="label">Best Streak</span><span class="value">🔥 ${b.bestStreak}</span></div>
          <div class="stat-chip"><span class="label">All-Time Best</span><span class="value">${progress.blitzBest}</span></div>
        </div>
        <button class="btn btn-primary" id="blitzReplayBtn" style="margin-top:8px;">Play Another 60s Round</button>
      </div>
    `;
    document.getElementById("blitzReplayBtn").addEventListener("click", startBlitz);
    return;
  }

  const q = b.question;
  const mult = Math.min(4, 1 + Math.floor(b.streak / 3));
  const answered = b.chosenIndex !== null;

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip timer ${b.timeLeft <= 10 ? "urgent" : ""}" id="blitzTimerChip">
          <span class="label">Time</span><span class="value" id="blitzTimerVal">${b.timeLeft}s</span>
        </div>
        <div class="stat-chip"><span class="label">Score</span><span class="value">${b.score}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${b.streak} (${mult}×)</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="blitzStopBtn">End Run</button>
      </div>
    </div>

    <div class="blitz-progress-track">
      <div class="blitz-progress-fill ${b.timeLeft <= 10 ? "urgent" : ""}" id="blitzProgressFill" style="width:${(b.timeLeft / 60) * 100}%"></div>
    </div>

    <div class="prompt-card">
      <div class="prompt-kicker">${escapeHtml(q.kicker)}</div>
      <div style="font-size:1.35rem;font-weight:700;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;">
        ${q.promptHtml}
      </div>
    </div>

    <div class="sniper-grid">
      ${q.options.map((opt, idx) => {
        let cls = "symbol-option";
        if (answered) {
          if (idx === q.correctIndex) cls += " correct";
          else if (idx === b.chosenIndex) cls += " wrong";
        }
        return `
          <button class="${cls}" data-blitz-idx="${idx}" ${answered ? "disabled" : ""}>
            <span class="key-badge">${idx + 1}</span>
            <span class="opt-ipa" style="${opt.isIpa ? "" : "font-family:var(--font-ui);font-size:1.35rem;"}">${escapeHtml(opt.label)}</span>
          </button>
        `;
      }).join("")}
    </div>
  `;

  stageEl.querySelectorAll("[data-blitz-idx]").forEach(btn => {
    btn.addEventListener("click", () => answerBlitz(Number(btn.dataset.blitzIdx)));
  });

  document.getElementById("blitzStopBtn").addEventListener("click", () => {
    clearTimers();
    state.blitz.phase = "ready";
    render();
  });
}

// ============================================================
// MODE 5: STUDY LAB (Full Reference Chart + Mastery Inspector)
// ============================================================
function renderStudy() {
  const sel = PHONEME_BY_ID[state.study.selectedId] || PHONEMES[0];
  const stat = getStat(sel.id);
  const acc = stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : null;
  const partner = sel.pair ? PHONEME_BY_ID[sel.pair] : null;

  const listPhonemes = [...PHONEMES];
  if (state.study.sortMode === "weakest") {
    listPhonemes.sort((a, b) => masteryRatio(a.id) - masteryRatio(b.id));
  }

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Total Consonants</span><span class="value">${PHONEMES.length}</span></div>
        <div class="stat-chip"><span class="label">Mastered</span><span class="value">${PHONEMES.filter(p => isMastered(p.id)).length} / ${PHONEMES.length}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="studySortBtn">
          Sort: ${state.study.sortMode === "weakest" ? "Weakest First" : "Original Order"}
        </button>
        <button class="btn btn-sm" id="resetProgressBtn">Reset Mastery</button>
      </div>
    </div>

    <div class="inspector-card">
      <div class="inspector-symbol ${sel.voicing}">${escapeHtml(sel.symbol)}</div>
      <div class="inspector-body">
        <h3>${escapeHtml(sel.place)} • ${escapeHtml(sel.manner)} • ${escapeHtml(sel.voicing)}</h3>
        <div class="verbatim">${escapeHtml(sel.symbol)} : ${escapeHtml(formatDescription(sel))}</div>
        <p class="tip">Example: ${renderHighlightedExample(sel)} — ${escapeHtml(sel.tip)}</p>
      </div>
      <div class="inspector-meta">
        <div class="stat-chip">
          <span class="label">Accuracy</span>
          <span class="value">${acc === null ? "—" : `${acc}% (${stat.correct}/${stat.attempts})`}</span>
        </div>
        ${partner
          ? `<button class="btn btn-sm" id="jumpPartnerBtn">Voicing Twin: ${escapeHtml(partner.symbol)}</button>`
          : `<span style="font-size:0.78rem;color:var(--text-dim);">No voicing pair</span>`
        }
      </div>
    </div>

    <div class="chart-scroll">
      <table class="ipa-chart" aria-label="Study Lab IPA Chart">
        <thead>
          <tr>
            <th class="row-head">Manner \\ Place</th>
            ${PLACES.map(pl => `<th>${escapeHtml(pl)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${MANNERS.map(manner => `
            <tr>
              <th class="row-head">${escapeHtml(manner)}</th>
              ${PLACES.map(place => {
                const vl = getPhonemeAt(place, manner, "voiceless");
                const vd = getPhonemeAt(place, manner, "voiced");

                const renderStudySlot = (p, voicing) => {
                  if (!p) return `<button class="slot-btn inactive" tabindex="-1" aria-hidden="true"></button>`;
                  const pct = Math.round(masteryRatio(p.id) * 100);
                  const isSel = p.id === sel.id;
                  return `
                    <button
                      class="slot-btn filled ${voicing}-slot ${isSel ? "selected-inspect" : ""}"
                      data-study-id="${escapeHtml(p.id)}"
                      title="${escapeHtml(p.symbol)} : ${escapeHtml(formatDescription(p))}"
                    >
                      <span>${escapeHtml(p.ipa)}</span>
                      <span class="mastery-bar-mini"><span style="width:${pct}%"></span></span>
                    </button>
                  `;
                };

                return `
                  <td>
                    <div class="chart-cell ${!vl && !vd ? "empty-cell" : ""}">
                      ${renderStudySlot(vl, "voiceless")}
                      ${renderStudySlot(vd, "voiced")}
                    </div>
                  </td>
                `;
              }).join("")}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:8px;margin-top:4px;">
      ${listPhonemes.map(p => {
        const pct = Math.round(masteryRatio(p.id) * 100);
        const active = p.id === sel.id;
        return `
          <button
            class="choice-chip ${active ? "selected" : ""}"
            data-study-id="${escapeHtml(p.id)}"
            style="display:flex;align-items:center;justify-content:space-between;text-align:left;padding:9px 12px;gap:10px;"
          >
            <span>
              <strong style="font-family:var(--font-ipa);font-size:1.05rem;margin-right:6px;color:${p.voicing === "voiced" ? "#99f6e4" : "#fed7aa"}">${escapeHtml(p.symbol)}</strong>
              <span style="font-size:0.8rem;color:var(--text-muted)">${escapeHtml(formatDescription(p))}</span>
            </span>
            <span style="font-family:var(--font-mono);font-size:0.74rem;color:${isMastered(p.id) ? "var(--ok)" : "var(--text-dim)"}">${pct}%</span>
          </button>
        `;
      }).join("")}
    </div>
  `;

  stageEl.querySelectorAll("[data-study-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.study.selectedId = btn.dataset.studyId;
      sound.playTick();
      render();
    });
  });

  const jumpBtn = document.getElementById("jumpPartnerBtn");
  if (jumpBtn && partner) {
    jumpBtn.addEventListener("click", () => {
      state.study.selectedId = partner.id;
      sound.playTick();
      render();
    });
  }

  document.getElementById("studySortBtn").addEventListener("click", () => {
    state.study.sortMode = state.study.sortMode === "default" ? "weakest" : "default";
    sound.playTick();
    render();
  });

  document.getElementById("resetProgressBtn").addEventListener("click", () => {
    if (confirm("Reset all phoneme mastery stats and high scores?")) {
      progress.stats = {};
      progress.blitzBest = 0;
      progress.matrixBestSec = null;
      saveProgress();
      updateGlobalMasteryUI();
      render();
    }
  });
}

// ============================================================
// MAIN RENDER & EVENT WIRING
// ============================================================
function render() {
  if (state.mode === "exam") renderExam();
  else if (state.mode === "typing") renderTyping();
  else if (state.mode === "transcribe") renderTranscribe();
  else if (state.mode === "vowels") renderVowels();
  else if (state.mode === "backVowels") renderBackVowels();
  else if (state.mode === "forge") renderForge();
  else if (state.mode === "sniper") renderSniper();
  else if (state.mode === "matrix") renderMatrix();
  else if (state.mode === "blitz") renderBlitz();
  else if (state.mode === "study") renderStudy();
}

modeTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    sound.playTick();
    switchMode(tab.dataset.mode);
  });
});

hintsToggleBtn.addEventListener("click", () => {
  state.hints = !state.hints;
  localStorage.setItem("phoneme_hints", String(state.hints));
  sound.playTick();
  syncTopbarControls();
  render();
});

weakestToggleBtn.addEventListener("click", () => {
  state.smartDrill = !state.smartDrill;
  localStorage.setItem("phoneme_smart", String(state.smartDrill));
  sound.playTick();
  syncTopbarControls();
});

muteBtn.addEventListener("click", () => {
  sound.toggleMute();
  syncTopbarControls();
});

// Keyboard shortcuts
window.addEventListener("keydown", e => {
  if (
    state.mode === "typing" &&
    e.key === "Enter" &&
    (state.typing.solved || state.typing.revealed) &&
    !state.typing.finished
  ) {
    if (e.target && e.target.id !== "typingSubmitBtn") {
      e.preventDefault();
      advanceTypingCard();
    }
    return;
  }

  if (
    state.mode === "transcribe" &&
    e.key === "Enter" &&
    state.transcribe.solved &&
    !state.transcribe.finished
  ) {
    if (e.target && e.target.id !== "trSubmitBtn" && e.target.id !== "trKbSubmitBtn") {
      e.preventDefault();
      advanceTranscribeCard();
    }
    return;
  }

  if (
    state.mode === "vowels" &&
    state.vowels.subMode === "type" &&
    e.key === "Enter" &&
    state.vowels.typeSolved &&
    !state.vowels.finished
  ) {
    if (e.target && e.target.id !== "vTypeSubmitBtn") {
      e.preventDefault();
      advanceVowelDeckCard();
    }
    return;
  }

  if (
    state.mode === "backVowels" &&
    state.backVowels.subMode === "type" &&
    e.key === "Enter" &&
    state.backVowels.typeSolved &&
    !state.backVowels.finished
  ) {
    if (e.target && e.target.id !== "bvTypeSubmitBtn") {
      e.preventDefault();
      advanceBackVowelDeckCard();
    }
    return;
  }

  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

  if (state.mode === "vowels") {
    const v = state.vowels;
    const moveFocus = (delta, count) => {
      e.preventDefault();
      v.focusIdx = (v.focusIdx + delta + count) % count;
      sound.playTick();
      render();
    };

    if (v.subMode === "build" && !v.finished) {
      if (!v.checked) {
        const row = VBUILD_ROWS[v.activeRow] || VBUILD_ROWS[0];
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const curIdx = row.options.indexOf(v[row.key]);
          const delta = e.key === "ArrowRight" ? 1 : -1;
          const nextIdx = curIdx === -1
            ? (delta > 0 ? 0 : row.options.length - 1)
            : (curIdx + delta + row.options.length) % row.options.length;
          v[row.key] = row.options[nextIdx];
          sound.playTick();
          render();
        } else if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const dir = (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) ? -1 : 1;
          v.activeRow = (v.activeRow + dir + VBUILD_ROWS.length) % VBUILD_ROWS.length;
          sound.playTick();
          render();
        } else if (e.key === "Enter") {
          e.preventDefault();
          submitVowelBuild();
        } else if (e.key === " " && v.target) {
          e.preventDefault();
          speakWord(v.target.word);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        advanceVowelDeckCard();
      } else if (e.key === " " && v.target) {
        e.preventDefault();
        speakWord(v.target.word);
      }
    } else if (v.subMode === "listen" && v.listenRound) {
      const lr = v.listenRound;
      if (e.key === " ") {
        e.preventDefault();
        speakWord(lr.options[lr.answerIdx].word, v.slowSpeech ? 0.65 : 0.88);
      } else if (lr.chosenIdx === null) {
        if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
          moveFocus(1, 4);
        } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
          moveFocus(-1, 4);
        } else if (e.key === "Enter") {
          e.preventDefault();
          answerVowelListen(v.focusIdx);
        } else if (["1", "2", "3", "4"].includes(e.key)) {
          answerVowelListen(Number(e.key) - 1);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        nextVowelListenRound(true);
        sound.playTick();
        render();
      }
    } else if (v.subMode === "odd" && v.oddRound) {
      const or = v.oddRound;
      if (or.chosenIdx === null) {
        if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
          moveFocus(1, 4);
        } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
          moveFocus(-1, 4);
        } else if (e.key === "ArrowDown") {
          moveFocus(2, 4);
        } else if (e.key === "ArrowUp") {
          moveFocus(-2, 4);
        } else if (e.key === "Enter") {
          e.preventDefault();
          answerVowelOdd(v.focusIdx);
        } else if (["1", "2", "3", "4"].includes(e.key)) {
          answerVowelOdd(Number(e.key) - 1);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        nextVowelOddRound();
        sound.playTick();
        render();
      }
    }
    return;
  }

  if (state.mode === "backVowels") {
    const bv = state.backVowels;
    const moveFocus = (delta, count) => {
      e.preventDefault();
      bv.focusIdx = (bv.focusIdx + delta + count) % count;
      sound.playTick();
      render();
    };

    if (bv.subMode === "sort" && !bv.finished) {
      if (bv.chosen === null) {
        if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
          moveFocus(1, 5);
        } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
          moveFocus(-1, 5);
        } else if (e.key === "Enter") {
          e.preventDefault();
          answerBackVowelSort(BACK_VOWEL_IDS[bv.focusIdx] || "uː");
        } else if (e.key === "1") {
          answerBackVowelSort("uː");
        } else if (e.key === "2") {
          answerBackVowelSort("ʊ");
        } else if (e.key === "3") {
          answerBackVowelSort("ɔː");
        } else if (e.key === "4") {
          answerBackVowelSort("ɒ");
        } else if (e.key === "5") {
          answerBackVowelSort("a:");
        } else if (e.key === " " && bv.target) {
          e.preventDefault();
          speakWord(bv.target.word, 0.88, "en-GB");
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        advanceBackVowelDeckCard();
      } else if (e.key === " " && bv.target) {
        e.preventDefault();
        speakWord(bv.target.word, 0.88, "en-GB");
      }
    } else if (bv.subMode === "build" && !bv.finished) {
      if (!bv.checked) {
        const row = BACK_BUILD_ROWS[bv.activeRow] || BACK_BUILD_ROWS[0];
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const curIdx = row.options.indexOf(bv[row.key]);
          const delta = e.key === "ArrowRight" ? 1 : -1;
          const nextIdx = curIdx === -1
            ? (delta > 0 ? 0 : row.options.length - 1)
            : (curIdx + delta + row.options.length) % row.options.length;
          bv[row.key] = row.options[nextIdx];
          sound.playTick();
          render();
        } else if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const dir = (e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey)) ? -1 : 1;
          bv.activeRow = (bv.activeRow + dir + BACK_BUILD_ROWS.length) % BACK_BUILD_ROWS.length;
          sound.playTick();
          render();
        } else if (e.key === "Enter") {
          e.preventDefault();
          submitBackVowelBuild();
        } else if (e.key === " " && bv.target) {
          e.preventDefault();
          speakWord(bv.target.word, 0.88, "en-GB");
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        advanceBackVowelDeckCard();
      } else if (e.key === " " && bv.target) {
        e.preventDefault();
        speakWord(bv.target.word, 0.88, "en-GB");
      }
    } else if (bv.subMode === "listen" && bv.listenRound) {
      const lr = bv.listenRound;
      if (e.key === " ") {
        e.preventDefault();
        speakWord(lr.options[lr.answerIdx].word, bv.slowSpeech ? 0.65 : 0.88, "en-GB");
      } else if (lr.chosenIdx === null) {
        if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
          moveFocus(1, 2);
        } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
          moveFocus(-1, 2);
        } else if (e.key === "Enter") {
          e.preventDefault();
          answerBackVowelListen(bv.focusIdx);
        } else if (["1", "2"].includes(e.key)) {
          answerBackVowelListen(Number(e.key) - 1);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        nextBackVowelListenRound(true);
        sound.playTick();
        render();
      }
    } else if (bv.subMode === "odd" && bv.oddRound) {
      const or = bv.oddRound;
      if (or.chosenIdx === null) {
        if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
          moveFocus(1, 4);
        } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
          moveFocus(-1, 4);
        } else if (e.key === "ArrowDown") {
          moveFocus(2, 4);
        } else if (e.key === "ArrowUp") {
          moveFocus(-2, 4);
        } else if (e.key === "Enter") {
          e.preventDefault();
          answerBackVowelOdd(bv.focusIdx);
        } else if (["1", "2", "3", "4"].includes(e.key)) {
          answerBackVowelOdd(Number(e.key) - 1);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        nextBackVowelOddRound();
        sound.playTick();
        render();
      }
    }
    return;
  }

  if (state.mode === "forge" && e.key === "Enter") {
    e.preventDefault();
    submitForge();
    return;
  }

  if (state.mode === "sniper") {
    if (["1", "2", "3", "4"].includes(e.key) && !state.sniper.answeredId) {
      const idx = Number(e.key) - 1;
      const opt = state.sniper.options[idx];
      if (opt) chooseSniperOption(opt.id);
    } else if (e.key === "Enter" && state.sniper.answeredId) {
      e.preventDefault();
      nextSniperRound();
      sound.playTick();
      render();
    }
    return;
  }

  if (state.mode === "blitz" && state.blitz.phase === "playing") {
    if (["1", "2", "3", "4"].includes(e.key)) {
      answerBlitz(Number(e.key) - 1);
    }
  }
});

// Boot
syncTopbarControls();
updateGlobalMasteryUI();
initExamPaper(true);
kbdHintEl.textContent = "Mock Exam: Tab between answers • Click Submit Exam to grade all 7 exercises";
render();
})();