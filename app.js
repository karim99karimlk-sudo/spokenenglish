(() => {
const {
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
      return { stats: parsed.stats || {} };
    }
  } catch {
    // ignore corrupted storage
  }
  return { stats: {} };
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

// ---------- App State ----------
const state = {
  drills: {},
  mode: "exam",
  hints: localStorage.getItem("phoneme_hints") !== "false",

  exam: {
    paperNum: 1,
    ex1: [], // [{ phoneme, answer, result }]
    ex2: [], // [{ item, group, answer, result }]
    ex3: [], // [{ item, answer, result }] — transcribe front, back, central vowels & diphthongs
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
    subMode: "type", // type | build | listen | odd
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
    listenRound: null, // { options, compareList, lang, answerIdx, chosenIdx }
    oddRound: null     // { options, oddIdx, majorityVowel, chosenIdx }
  }
};

// ---------- DOM Elements ----------
const stageEl = document.getElementById("gameStage");
const masteryTextEl = document.getElementById("globalMasteryText");
const hintsToggleBtn = document.getElementById("hintsToggleBtn");
const hintsStateLabel = document.getElementById("hintsStateLabel");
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

function updateGlobalMasteryUI() {
  const count = PHONEMES.filter(p => isMastered(p.id)).length;
  masteryTextEl.textContent = `${count} / ${PHONEMES.length} Mastered`;
}

function syncTopbarControls() {
  hintsStateLabel.textContent = state.hints ? "ON" : "OFF";
  hintsToggleBtn.classList.toggle("off", !state.hints);

  muteBtn.textContent = sound.muted ? "🔇" : "🔊";
}

function switchMode(newMode) {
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
  } else if (DRILLS[newMode]) {
    if (!state.drills[newMode]) initDrill(newMode);
    kbdHintEl.textContent = "Enter check / next";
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
    .replace(/3[ː:]/g, "ɜː")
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

const EXAM_DIPHTHONG_IDS = ["ɪə", "eə", "ʊə", "eɪ", "aɪ", "ɔɪ", "əʊ", "aʊ"];

const EXAM_DIPHTHONG_TRANSCRIPTION_WORDS = [
  { word: "peer", ipa: "pɪə", vowel: "ɪə", group: "diphthong", note: "Centring diphthong /ɪə/" },
  { word: "here", ipa: "hɪə", vowel: "ɪə", group: "diphthong", note: "Centring diphthong /ɪə/" },
  { word: "near", ipa: "nɪə", vowel: "ɪə", group: "diphthong", note: "Centring diphthong /ɪə/" },
  { word: "beer", ipa: "bɪə", vowel: "ɪə", group: "diphthong", note: "Centring diphthong /ɪə/" },
  { word: "pair", ipa: "peə", vowel: "eə", group: "diphthong", note: "Centring diphthong /eə/" },
  { word: "care", ipa: "keə", vowel: "eə", group: "diphthong", note: "Centring diphthong /eə/" },
  { word: "chair", ipa: "tʃeə", vowel: "eə", group: "diphthong", note: "Centring diphthong /eə/" },
  { word: "bear", ipa: "beə", vowel: "eə", group: "diphthong", note: "Centring diphthong /eə/" },
  { word: "poor", ipa: "pʊə", vowel: "ʊə", group: "diphthong", note: "Centring diphthong /ʊə/" },
  { word: "tour", ipa: "tʊə", vowel: "ʊə", group: "diphthong", note: "Centring diphthong /ʊə/" },
  { word: "cure", ipa: "kjʊə", vowel: "ʊə", group: "diphthong", note: "Centring diphthong /ʊə/" },
  { word: "bay", ipa: "beɪ", vowel: "eɪ", group: "diphthong", note: "Closing diphthong /eɪ/" },
  { word: "day", ipa: "deɪ", vowel: "eɪ", group: "diphthong", note: "Closing diphthong /eɪ/" },
  { word: "rain", ipa: "reɪn", vowel: "eɪ", group: "diphthong", note: "Closing diphthong /eɪ/" },
  { word: "make", ipa: "meɪk", vowel: "eɪ", group: "diphthong", note: "Closing diphthong /eɪ/" },
  { word: "time", ipa: "taɪm", vowel: "aɪ", group: "diphthong", note: "Closing diphthong /aɪ/" },
  { word: "high", ipa: "haɪ", vowel: "aɪ", group: "diphthong", note: "Closing diphthong /aɪ/" },
  { word: "my", ipa: "maɪ", vowel: "aɪ", group: "diphthong", note: "Closing diphthong /aɪ/" },
  { word: "boy", ipa: "bɔɪ", vowel: "ɔɪ", group: "diphthong", note: "Closing diphthong /ɔɪ/" },
  { word: "toy", ipa: "tɔɪ", vowel: "ɔɪ", group: "diphthong", note: "Closing diphthong /ɔɪ/" },
  { word: "coin", ipa: "kɔɪn", vowel: "ɔɪ", group: "diphthong", note: "Closing diphthong /ɔɪ/" },
  { word: "voice", ipa: "vɔɪs", vowel: "ɔɪ", group: "diphthong", note: "Closing diphthong /ɔɪ/" },
  { word: "know", ipa: "nəʊ", vowel: "əʊ", group: "diphthong", note: "Closing diphthong /əʊ/" },
  { word: "go", ipa: "gəʊ", vowel: "əʊ", group: "diphthong", note: "Closing diphthong /əʊ/" },
  { word: "home", ipa: "həʊm", vowel: "əʊ", group: "diphthong", note: "Closing diphthong /əʊ/" },
  { word: "boat", ipa: "bəʊt", vowel: "əʊ", group: "diphthong", note: "Closing diphthong /əʊ/" },
  { word: "now", ipa: "naʊ", vowel: "aʊ", group: "diphthong", note: "Closing diphthong /aʊ/" },
  { word: "house", ipa: "haʊs", vowel: "aʊ", group: "diphthong", note: "Closing diphthong /aʊ/" },
  { word: "town", ipa: "taʊn", vowel: "aʊ", group: "diphthong", note: "Closing diphthong /aʊ/" },
  { word: "loud", ipa: "laʊd", vowel: "aʊ", group: "diphthong", note: "Closing diphthong /aʊ/" }
];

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
    { word: "brushes", ending: "es", sound: "iz" },
    { word: "jumps", ending: "s", sound: "s" }, { word: "drops", ending: "s", sound: "s" },
    { word: "cooks", ending: "s", sound: "s" }, { word: "picks", ending: "s", sound: "s" },
    { word: "bakes", ending: "s", sound: "s" }, { word: "checks", ending: "s", sound: "s" },
    { word: "claps", ending: "s", sound: "s" }, { word: "coughs", ending: "s", sound: "s" },
    { word: "loves", ending: "s", sound: "z" }, { word: "smiles", ending: "s", sound: "z" },
    { word: "stays", ending: "s", sound: "z" }, { word: "shows", ending: "s", sound: "z" },
    { word: "plans", ending: "s", sound: "z" }, { word: "dreams", ending: "s", sound: "z" },
    { word: "climbs", ending: "s", sound: "z" }, { word: "breathes", ending: "s", sound: "z" },
    { word: "dances", ending: "es", sound: "iz" }, { word: "notices", ending: "es", sound: "iz" },
    { word: "boxes", ending: "es", sound: "iz" }, { word: "sneezes", ending: "es", sound: "iz" },
    { word: "buzzes", ending: "es", sound: "iz" }, { word: "causes", ending: "es", sound: "iz" },
    { word: "matches", ending: "es", sound: "iz" }, { word: "freezes", ending: "es", sound: "iz" }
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
    { word: "expected", ending: "ed", sound: "id" }, { word: "repeated", ending: "ed", sound: "id" },
    { word: "clapped", ending: "ed", sound: "t" }, { word: "dropped", ending: "ed", sound: "t" },
    { word: "picked", ending: "ed", sound: "t" }, { word: "baked", ending: "ed", sound: "t" },
    { word: "checked", ending: "ed", sound: "t" }, { word: "coughed", ending: "ed", sound: "t" },
    { word: "fixed", ending: "ed", sound: "t" }, { word: "pushed", ending: "ed", sound: "t" },
    { word: "smiled", ending: "ed", sound: "d" }, { word: "cried", ending: "ed", sound: "d" },
    { word: "tried", ending: "ed", sound: "d" }, { word: "climbed", ending: "ed", sound: "d" },
    { word: "planned", ending: "ed", sound: "d" }, { word: "grabbed", ending: "ed", sound: "d" },
    { word: "rubbed", ending: "ed", sound: "d" }, { word: "breathed", ending: "ed", sound: "d" },
    { word: "hated", ending: "ed", sound: "id" }, { word: "wasted", ending: "ed", sound: "id" },
    { word: "avoided", ending: "ed", sound: "id" }, { word: "arrested", ending: "ed", sound: "id" },
    { word: "admitted", ending: "ed", sound: "id" }, { word: "competed", ending: "ed", sound: "id" },
    { word: "printed", ending: "ed", sound: "id" }, { word: "rented", ending: "ed", sound: "id" }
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
  { word: "importance", parts: ["im/por/tance"] }, { word: "consistent", parts: ["con/sist/ent", "con/sis/tent"] },
  { word: "attention", parts: ["at/ten/tion"] }, { word: "collection", parts: ["col/lec/tion"] },
  { word: "invention", parts: ["in/ven/tion"] }, { word: "prevention", parts: ["pre/ven/tion"] },
  { word: "destruction", parts: ["de/struc/tion", "des/truc/tion"] },
  { word: "apple", parts: ["ap/ple"] }, { word: "table", parts: ["ta/ble"] },
  { word: "paper", parts: ["pa/per"] }, { word: "water", parts: ["wa/ter"] },
  { word: "garden", parts: ["gar/den"] }, { word: "music", parts: ["mu/sic"] },
  { word: "planet", parts: ["plan/et"] }, { word: "river", parts: ["riv/er"] },
  { word: "ticket", parts: ["tick/et"] }, { word: "basket", parts: ["bas/ket"] },
  { word: "number", parts: ["num/ber"] }, { word: "summer", parts: ["sum/mer"] },
  { word: "dinner", parts: ["din/ner"] }, { word: "butter", parts: ["but/ter"] },
  { word: "letter", parts: ["let/ter"] }, { word: "cotton", parts: ["cot/ton"] },
  { word: "button", parts: ["but/ton"] }, { word: "carpet", parts: ["car/pet"] },
  { word: "sunrise", parts: ["sun/rise"] }, { word: "airplane", parts: ["air/plane"] },
  { word: "rainbow", parts: ["rain/bow"] }, { word: "airport", parts: ["air/port"] },
  { word: "sunlight", parts: ["sun/light"] }, { word: "homework", parts: ["home/work"] },
  { word: "backpack", parts: ["back/pack"] }, { word: "animal", parts: ["an/i/mal"] },
  { word: "banana", parts: ["ba/na/na"] }, { word: "tomato", parts: ["to/ma/to"] },
  { word: "potato", parts: ["po/ta/to"] }, { word: "calendar", parts: ["cal/en/dar"] },
  { word: "elephant", parts: ["el/e/phant"] }, { word: "bicycle", parts: ["bi/cy/cle"] },
  { word: "umbrella", parts: ["um/brel/la"] }, { word: "chocolate", parts: ["choc/o/late", "choco/late"] },
  { word: "festival", parts: ["fes/ti/val"] }, { word: "hospital", parts: ["hos/pi/tal"] },
  { word: "discover", parts: ["dis/cov/er"] }, { word: "consider", parts: ["con/sid/er"] },
  { word: "computer", parts: ["com/pu/ter"] }, { word: "tomorrow", parts: ["to/mor/row"] },
  { word: "understand", parts: ["un/der/stand"] }, { word: "information", parts: ["in/for/ma/tion"] },
  { word: "imagination", parts: ["i/mag/i/na/tion"] }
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
  { word: "information", marked: ["inforˈmation"] }, { word: "television", marked: ["ˈtelevision", "teleˈvision"] },
  { word: "communication", marked: ["communiˈcation"] }, { word: "population", marked: ["popuˈlation"] },
  { word: "conversation", marked: ["converˈsation"] }, { word: "biology", marked: ["biˈology"] },
  { word: "geography", marked: ["geˈography"] }, { word: "democratic", marked: ["demoˈcratic"] },
  { word: "scientific", marked: ["scienˈtific"] }, { word: "photographic", marked: ["photoˈgraphic"] },
  { word: "Japanese", marked: ["Japaˈnese"] }, { word: "engineer", marked: ["engiˈneer"] },
  { word: "referendum", marked: ["refeˈrendum"] },
  { word: "answer", marked: ["ˈanswer"] }, { word: "apple", marked: ["ˈapple"] },
  { word: "garden", marked: ["ˈgarden"] }, { word: "market", marked: ["ˈmarket"] },
  { word: "music", marked: ["ˈmusic"] }, { word: "ticket", marked: ["ˈticket"] },
  { word: "planet", marked: ["ˈplanet"] }, { word: "pocket", marked: ["ˈpocket"] },
  { word: "coffee", marked: ["ˈcoffee"] }, { word: "table", marked: ["ˈtable"] },
  { word: "become", verb: true, marked: ["beˈcome"] }, { word: "belong", verb: true, marked: ["beˈlong"] },
  { word: "prepare", verb: true, marked: ["preˈpare"] }, { word: "receive", verb: true, marked: ["reˈceive"] },
  { word: "believe", verb: true, marked: ["beˈlieve"] }, { word: "prefer", verb: true, marked: ["preˈfer"] },
  { word: "permit", verb: true, marked: ["perˈmit"] }, { word: "allow", verb: true, marked: ["aˈllow", "alˈlow"] },
  { word: "provide", verb: true, marked: ["proˈvide"] }, { word: "discover", verb: true, marked: ["disˈcover"] },
  { word: "consider", verb: true, marked: ["conˈsider"] }, { word: "umbrella", marked: ["umˈbrella"] },
  { word: "museum", marked: ["muˈseum"] }, { word: "hotel", marked: ["hoˈtel"] },
  { word: "police", marked: ["poˈlice"] }, { word: "machine", marked: ["maˈchine"] },
  { word: "guitar", marked: ["guiˈtar"] }, { word: "unique", marked: ["uˈnique"] },
  { word: "antique", marked: ["anˈtique"] }, { word: "Chinese", marked: ["Chiˈnese"] },
  { word: "employee", marked: ["employˈee"] }, { word: "refugee", marked: ["refuˈgee"] },
  { word: "pioneer", marked: ["pioˈneer"] }, { word: "electric", marked: ["eˈlectric"] },
  { word: "romantic", marked: ["roˈmantic"] }, { word: "athletic", marked: ["athˈletic"] },
  { word: "ability", marked: ["aˈbility"] }, { word: "activity", marked: ["acˈtivity"] },
  { word: "community", marked: ["comˈmunity"] }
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
  statement: { dir: "falling", label: "it is a statement", match: /statement|declarative/ },
  tag: { dir: "rising", label: "it is a question tag that shows uncertainty and requires an answer (a real question)", match: /\btags?\b|real question|uncertain|unsure|not (?:sure|certain)/ }
};
const EXAM_INTONATION_SENTENCES = [
  { text: "Leave this area right now.", type: "command" },
  { text: "What a wonderful place!", type: "exclamation" },
  { text: "Has Amy passed the exam?", type: "yesno" },
  { text: "Who did she study with?", type: "wh" },
  { text: "Close the window, please.", type: "command" },
  { text: "Turn off your phone.", type: "command" },
  { text: "Open your books to page ten.", type: "command" },
  { text: "Stop talking during the exam.", type: "command" },
  { text: "Put your bag under the desk.", type: "command" },
  { text: "Listen carefully to the instructions.", type: "command" },
  { text: "Write your name at the top.", type: "command" },
  { text: "Come back before five o'clock.", type: "command" },
  { text: "Sit down and stay quiet.", type: "command" },
  { text: "How beautiful this garden is!", type: "exclamation" },
  { text: "What a great idea!", type: "exclamation" },
  { text: "How fast time flies!", type: "exclamation" },
  { text: "What a terrible mistake!", type: "exclamation" },
  { text: "How cold the water is!", type: "exclamation" },
  { text: "What an amazing view!", type: "exclamation" },
  { text: "What a noisy street!", type: "exclamation" },
  { text: "How kindly she spoke to us!", type: "exclamation" },
  { text: "What a difficult test that was!", type: "exclamation" },
  { text: "Do you usually carpool to work?", type: "yesno" },
  { text: "Can you help me with this exercise?", type: "yesno" },
  { text: "Are you ready for the test?", type: "yesno" },
  { text: "Did they finish the project?", type: "yesno" },
  { text: "Is there a bank near here?", type: "yesno" },
  { text: "Will she join us tonight?", type: "yesno" },
  { text: "Have you visited London before?", type: "yesno" },
  { text: "Does he speak Arabic fluently?", type: "yesno" },
  { text: "Should we take the bus home?", type: "yesno" },
  { text: "Where do you live?", type: "wh" },
  { text: "Why are they leaving so early?", type: "wh" },
  { text: "When does the train arrive?", type: "wh" },
  { text: "What did you buy yesterday?", type: "wh" },
  { text: "How many students attended class?", type: "wh" },
  { text: "Which book did you choose?", type: "wh" },
  { text: "How long have you waited here?", type: "wh" },
  { text: "What time does the lesson start?", type: "wh" },
  { text: "Where did I leave my keys?", type: "wh" },
  { text: "She works in a public library.", type: "statement" },
  { text: "We recycle paper every week.", type: "statement" },
  { text: "The exam starts at nine o'clock.", type: "statement" },
  { text: "They moved to a new apartment.", type: "statement" },
  { text: "My brother studies medicine at university.", type: "statement" },
  { text: "I forgot my notebook on the desk.", type: "statement" },
  { text: "It rained heavily throughout the morning.", type: "statement" },
  { text: "The teacher explained the lesson clearly.", type: "statement" },
  { text: "She drinks coffee every morning.", type: "statement" },
  { text: "We arrived home just before sunset.", type: "statement" },
  { text: "We've met already, haven't we?", type: "tag" },
  { text: "You like fish, don't you?", type: "tag" },
  { text: "You're a new student, aren't you?", type: "tag" },
  { text: "The view is beautiful, isn't it?", type: "tag" }
];

// Each sentence: half the mark for the intonation, half for the justification
function gradeIntonation(rawInput, item) {
  const norm = String(rawInput || "").toLowerCase();
  const rising = /\bris(?:e|es|ing)\b|\brais(?:e|es|ing)\b|[↗➚]/.test(norm);
  const falling = /\bfall(?:s|ing)?\b|[↘➘]/.test(norm);
  const type = EXAM_INTONATION_TYPES[item.type];
  const dirOk = rising !== falling && (type.dir === "rising" ? rising : falling);
  let named = Object.keys(EXAM_INTONATION_TYPES).filter(k => EXAM_INTONATION_TYPES[k].match.test(norm));
  // A tag follows a statement and asks for yes or no, so mentioning those is not a second reason
  if (item.type === "tag" && named.includes("tag")) {
    named = named.filter(k => k !== "statement" && k !== "yesno");
  }
  const whyOk = named.length === 1 && named[0] === item.type;
  const share = (dirOk ? 0.5 : 0) + (whyOk ? 0.5 : 0);
  // For tags, the correction also shows where the voice rises
  const marked = item.type === "tag" ? ` ${item.text.replace(", ", ", ➚")}` : "";
  return { ok: share === 1, share, dirOk, whyOk, expected: `It is ${type.dir} because ${type.label}.${marked}` };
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
  "machine|i:": { sub: "i" },
  "police|i:": { sub: "i" },
  "says|e": { sub: "ay" },
  "guest|e": { sub: "e" },
  "guilt|i": { sub: "i" },
  "wooed|uː": { sub: "oo" },
  "cooed|uː": { sub: "oo" },
  "shooed|uː": { sub: "oo" },
  "crew|uː": { sub: "ew" },
  "chew|uː": { sub: "ew" },
  "stewed|uː": { sub: "ew" },
  "guard|a:": { sub: "a" },
  "system|ɪ": { sub: "y" }, "system|i": { sub: "y" },
  "pretty|i": { sub: "e" }, "pretty|ɪ": { sub: "e" },
  "sofa|ə": { sub: "a", last: true },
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

  // Exercise 3: 4 random words to transcribe = 1 front + 1 back + 1 central + 1 diphthong
  const ex3Monophthongs = [
    { vw: shuffle(FRONT_VOWELS)[0], group: "front" },
    { vw: shuffle(BACK_VOWEL_IDS)[0], group: "back" },
    { vw: shuffle(CENTRAL_VOWEL_IDS)[0], group: "central" }
  ].map(({ vw, group }) => {
    const all = EXAM_VOWEL_TRANSCRIPTION_WORDS.filter(w => w.group === group && w.vowel === vw);
    const pool = all.filter(w => !usedInEx2.has(w.word.toLowerCase()));
    const src = pool.length ? pool : all;
    return { item: src[Math.floor(Math.random() * src.length)], answer: "", result: null };
  });
  const ex3DiphthongItem = shuffle(EXAM_DIPHTHONG_TRANSCRIPTION_WORDS)[0];
  ex.ex3 = shuffle([
    ...ex3Monophthongs,
    { item: ex3DiphthongItem, answer: "", result: null }
  ]);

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

  // Exercise 7: 4 distinct sentence types (first paper uses the class exam set; later papers always have one question tag + 3 other types)
  const ex7Items = isFirst
    ? EXAM_INTONATION_SENTENCES.slice(0, 4)
    : shuffle(["tag", ...shuffle(["command", "exclamation", "yesno", "wh", "statement"]).slice(0, 3)]).map(type =>
        shuffle(EXAM_INTONATION_SENTENCES.filter(x => x.type === type))[0]);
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
                    placeholder="[symbol]: quality (length)"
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

      <!-- Exercise 3: Transcribe (Front, Back, Central Vowels & Diphthongs) -->
      <section class="exam-section">
        <div class="exam-section-head">
          <h2>
            <span class="exam-num-badge">Exercise 3</span>
            Transcribe the following words (front, back, central vowels &amp; diphthongs)
          </h2>
          <p class="exam-instruction">
            Click a box and use the on-screen IPA keyboard below (or type directly). e.g. <code>geese → [gi:s]</code>, <code>car → [ka:]</code>, <code>boy → [bɔɪ]</code>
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
              <span>Learned Vowels &amp; Diphthongs (4 Front + 5 Back + 3 Central + 8 Diphthongs)</span>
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
            <div class="kb-row">
              <span class="kb-row-label">Diphthongs</span>
              <div class="kb-keys">
                ${EXAM_DIPHTHONG_IDS.map(dp => `<button type="button" class="ipa-key vowel-key" data-exam3-key="${escapeHtml(dp)}">${escapeHtml(dp)}</button>`).join("")}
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
                    placeholder="e.g. pro'ceed"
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
    stageEl.querySelectorAll(`[data-exam-ex${n}]`).forEach(inp => {
      const idx = Number(inp.dataset[`examEx${n}`]);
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
// CONSONANT FEATURE GRADER (used by Mock Exam Exercise 1)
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
// MODE 0C: ALL 12 VOWELS — Front, Back & Central (Quality, Quantity, Listen & Odd)
// ============================================================
const FRONT_VOWELS = ["i:", "i", "e", "æ"];
const BACK_VOWEL_IDS = ["uː", "ʊ", "ɔː", "ɒ", "a:"];
const CENTRAL_VOWEL_IDS = ["ɜː", "ə", "ʌ"];
const ALL_VOWEL_IDS = [...FRONT_VOWELS, ...BACK_VOWEL_IDS, ...CENTRAL_VOWEL_IDS];

const VOWEL_QUANTITIES = ["long", "short"];
const VOWEL_HEIGHTS = ["close", "half-close", "mid", "open-mid", "open"];
const VOWEL_BACKNESSES = ["front", "central", "back"];
const VOWEL_ROUNDINGS = ["unrounded", "rounded"];

const ALL_VOWEL_WORDS = [
  ...VOWEL_I_WORDS.map(w => ({ ...w, group: "front" })),
  ...BACK_VOWEL_WORDS.map(w => ({ ...w, group: "back" })),
  ...CENTRAL_VOWEL_WORDS.map(w => ({ ...w, group: "central" }))
];

const CENTRAL_LISTEN_PAIRS = [
  { a: { word: "bird", ipa: "/bɜːd/", vowel: "ɜː" }, b: { word: "bud", ipa: "/bʌd/", vowel: "ʌ" } },
  { a: { word: "shirt", ipa: "/ʃɜːt/", vowel: "ɜː" }, b: { word: "shut", ipa: "/ʃʌt/", vowel: "ʌ" } },
  { a: { word: "hurt", ipa: "/hɜːt/", vowel: "ɜː" }, b: { word: "hut", ipa: "/hʌt/", vowel: "ʌ" } },
  { a: { word: "turn", ipa: "/tɜːn/", vowel: "ɜː" }, b: { word: "ton", ipa: "/tʌn/", vowel: "ʌ" } },
  { a: { word: "burn", ipa: "/bɜːn/", vowel: "ɜː" }, b: { word: "bun", ipa: "/bʌn/", vowel: "ʌ" } },
  { a: { word: "fern", ipa: "/fɜːn/", vowel: "ɜː" }, b: { word: "fun", ipa: "/fʌn/", vowel: "ʌ" } }
];

const VBUILD_ROWS = [
  { key: "selSymbol", label: "1. Phonetic Symbol", options: ALL_VOWEL_IDS, isIpa: true },
  { key: "selQuantity", label: "2. Quantity (Length)", options: VOWEL_QUANTITIES, isIpa: false },
  { key: "selHeight", label: "3. Quality — Tongue Height", options: VOWEL_HEIGHTS, isIpa: false },
  { key: "selBackness", label: "4. Quality — Tongue Position", options: VOWEL_BACKNESSES, isIpa: false },
  { key: "selRounding", label: "5. Quality — Lip Rounding", options: VOWEL_ROUNDINGS, isIpa: false }
];

function getAnyVowelSpec(entry) {
  if (!entry) return null;
  if (entry.group === "back" || BACK_VOWEL_SPECS[entry.vowel]) return BACK_VOWEL_SPECS[entry.vowel];
  if (entry.group === "central" || CENTRAL_VOWEL_SPECS[entry.vowel]) return CENTRAL_VOWEL_SPECS[entry.vowel];
  return VOWEL_SPECS[entry.vowel];
}

function vowelLabel(v) {
  const sp = VOWEL_SPECS[v] || BACK_VOWEL_SPECS[v] || CENTRAL_VOWEL_SPECS[v];
  return sp ? `${sp.symbol} ${sp.quantity}` : v;
}

function formatVowelAnswer(item) {
  const sp = VOWEL_SPECS[item.vowel];
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

function formatAnyVowelAnswer(item) {
  const sp = getAnyVowelSpec(item);
  return `${item.word} > ${sp.symbol}: ${sp.quality} (${sp.quantity})`;
}

function vowelClass(v) {
  if (v === "i:" || v === "uː" || v === "ɜː") return "long";
  if (v === "i" || v === "ʊ" || v === "ə") return "short";
  if (v === "e" || v === "ɔː" || v === "ʌ") return "mid";
  if (v === "a:") return "open-unrounded";
  return "low";
}

function gradeAnyVowelTypedAnswer(rawInput, item) {
  if (item.group === "back") return gradeBackVowelTypedAnswer(rawInput, item);
  if (item.group === "central") return gradeCentralVowelTypedAnswer(rawInput, item);
  return gradeVowelTypedAnswer(rawInput, item);
}

function speakAnyVowelWord(item, rate = 0.88) {
  const lang = item && item.group === "front" ? "en-US" : "en-GB";
  speakWord(item.word, rate, lang);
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
  } else if (v.subMode === "build") {
    // 6 words per round for Build: 2 front + 2 back + 2 central (all distinct vowels)
    const chosenVowels = [
      ...shuffle(FRONT_VOWELS).slice(0, 2),
      ...shuffle(BACK_VOWEL_IDS).slice(0, 2),
      ...shuffle(CENTRAL_VOWEL_IDS).slice(0, 2)
    ];
    const picked = chosenVowels.map(vw => {
      const matching = [];
      ALL_VOWEL_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return matching[Math.floor(Math.random() * matching.length)];
    });
    indices = shuffle(picked);
  } else {
    // 24 balanced words for Type: 2 random words from each of the 12 vowels
    const picked = ALL_VOWEL_IDS.flatMap(vw => {
      const matching = [];
      ALL_VOWEL_WORDS.forEach((w, idx) => {
        if (w.vowel === vw) matching.push(idx);
      });
      return shuffle(matching).slice(0, 2);
    });
    indices = shuffle(picked);
  }

  v.queue = indices;
  v.totalInDeck = indices.length;
  v.target = ALL_VOWEL_WORDS[v.queue[0]];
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
  v.target = ALL_VOWEL_WORDS[v.queue[v.index]];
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

  const spec = getAnyVowelSpec(v.target);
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
  const res = gradeAnyVowelTypedAnswer(trimmed, v.target);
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
  const groups = ["front", "back", "central"];
  const pickedGroup = groups[Math.floor(Math.random() * groups.length)];

  let opts = [];
  let compareList = [];
  let lang = "en-US";

  if (pickedGroup === "front") {
    const pool = VOWEL_FRONT_QUADS.filter(q => !FRONT_VOWELS.some(vw => q[vw].word === prevWord));
    const quad = pool[Math.floor(Math.random() * pool.length)];
    compareList = FRONT_VOWELS.map(vw => ({ ...quad[vw], vowel: vw }));
    opts = shuffle(compareList);
    lang = "en-US";
  } else if (pickedGroup === "back") {
    const pool = BACK_LISTEN_PAIRS.filter(p => p.long.word !== prevWord && p.short.word !== prevWord);
    const pair = pool[Math.floor(Math.random() * pool.length)];
    compareList = [{ ...pair.long }, { ...pair.short }];
    opts = shuffle(compareList);
    lang = "en-GB";
  } else {
    const pool = CENTRAL_LISTEN_PAIRS.filter(p => p.a.word !== prevWord && p.b.word !== prevWord);
    const pair = pool[Math.floor(Math.random() * pool.length)];
    compareList = [{ ...pair.a }, { ...pair.b }];
    opts = shuffle(compareList);
    lang = "en-GB";
  }

  const answerIdx = Math.floor(Math.random() * opts.length);
  v.focusIdx = 0;
  v.listenRound = { options: opts, compareList, lang, answerIdx, chosenIdx: null };
  if (autoPlay) {
    setTimeout(() => {
      speakWord(opts[answerIdx].word, v.slowSpeech ? 0.65 : 0.88, lang);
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
  const majorityVowel = ALL_VOWEL_IDS[Math.floor(Math.random() * ALL_VOWEL_IDS.length)];
  const otherVowels = ALL_VOWEL_IDS.filter(x => x !== majorityVowel);
  const oddVowel = otherVowels[Math.floor(Math.random() * otherVowels.length)];
  const majorityPool = shuffle(ALL_VOWEL_WORDS.filter(w => w.vowel === majorityVowel)).slice(0, 3);
  const majWords = new Set(majorityPool.flatMap(m => (m.quad ? m.quad.map(q => q.word) : [m.word])));
  const oddPool = ALL_VOWEL_WORDS.filter(w => w.vowel === oddVowel && !majWords.has(w.word));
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
      <button class="submode-pill ${v.subMode === "type" ? "active" : ""}" data-vowel-sub="type">
        1. Quality &amp; Quantity (Type)
      </button>
      <button class="submode-pill ${v.subMode === "build" ? "active" : ""}" data-vowel-sub="build">
        2. Quality &amp; Quantity (Build)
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
    const missedWords = v.missedIndices.map(i => ALL_VOWEL_WORDS[i]).filter(Boolean);

    stageEl.innerHTML = `
      ${subNavHtml}
      <div class="summary-panel">
        <div class="prompt-kicker">All 12 Vowels Exercise Complete</div>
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
                ${escapeHtml(formatAnyVowelAnswer(item))}
              </div>
            `).join("")}
          </div>
        ` : `<p style="color:var(--ok);font-weight:700;">Perfect score on all ${v.totalInDeck} vowel words!</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px;">
          ${missedWords.length > 0 ? `
            <button class="btn btn-primary" id="vDrillMissedBtn">Drill Missed Only (${missedWords.length})</button>
          ` : ""}
          <button class="btn ${missedWords.length === 0 ? "btn-primary" : ""}" id="vNewDeckBtn">New Random ${v.subMode === "build" ? "6-Word Round" : "24-Word Run"}</button>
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

  if (v.subMode === "type") {
    const item = v.target;
    const r = v.typeResult;
    const hasAttempt = v.typeAttempts > 0;
    const itemCls = hasAttempt ? (v.typeSolved ? "exam-item is-ok" : "exam-item is-bad") : "exam-item";
    const inpCls = hasAttempt ? (v.typeSolved ? "exam-input is-ok" : "exam-input is-bad") : "exam-input";

    bodyHtml = `
      <form class="exam-sheet" id="vTypeForm" autocomplete="off">
        <section class="exam-section">
          <div class="exam-section-head">
            <h2>
              <span class="exam-num-badge">Exercise 2</span>
              Determine the phonetic symbol for each of the sounds in the words below, and state its quality and quantity.
            </h2>
            <p class="exam-instruction">
              e.g. <code>geese [i:]: close front unrounded (long)</code> &nbsp;— All 12 learned front, back &amp; central vowels.
            </p>
          </div>

          <div class="vbuild-quick-keys" style="justify-content:flex-start;">
            <span style="font-size:0.74rem;color:var(--text-dim);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Insert vowel:</span>
            ${ALL_VOWEL_IDS.map(vw => `
              <button type="button" class="ipa-key vowel-key" style="height:34px;min-width:42px;font-size:0.96rem;" data-vtype-insert="[${escapeHtml(vw)}]: " ${v.typeSolved ? "disabled" : ""}>[${escapeHtml(vw)}]</button>
            `).join("")}
          </div>

          <div class="exam-item-list">
            <div class="${itemCls}">
              <div class="exam-item-row">
                <div class="exam-prompt-token">
                  <span class="idx-dot">${v.index + 1}.</span>
                  <span>${examUnderlineVowelHtml(item.word, item.vowel)}</span>
                  <button
                    type="button"
                    class="icon-btn"
                    style="width:28px;height:28px;font-size:0.78rem;"
                    id="vSpeakBtn"
                    title="Hear pronunciation"
                  >🔊</button>
                </div>
                <input
                  id="vTypeInput"
                  type="text"
                  class="${inpCls}"
                  value="${escapeHtml(v.typeInput)}"
                  placeholder="[symbol]: quality (length)"
                  autocomplete="off"
                  autocorrect="off"
                  autocapitalize="off"
                  spellcheck="false"
                  ${v.typeSolved ? "readonly" : ""}
                />
              </div>

              ${hasAttempt ? `
                <div class="exam-correction ${v.typeSolved ? "ok" : "bad"}">
                  <div>
                    <strong>${v.typeSolved ? "✓ Correct:" : "✗ Answer:"}</strong>
                    <span class="ipa-inline">${escapeHtml(formatAnyVowelAnswer(item))}</span>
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
          </div>

          <div class="exam-actions-bar">
            <div style="font-size:0.84rem;color:var(--text-muted);">
              ${v.typeSolved
                ? "Press <strong>Enter</strong> or click <strong>Next Word</strong> to continue."
                : hasAttempt
                  ? "Edit your answer and press <strong>Enter</strong> to retry, or skip."
                  : "Type <code>[symbol]: quality (length)</code>, then click <strong>Check Answer</strong>."}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              ${!v.typeSolved && hasAttempt ? `
                <button class="btn" type="button" id="vTypeSkipBtn">Skip →</button>
              ` : ""}
              <button class="btn btn-primary" type="submit" id="vTypeSubmitBtn">
                ${v.typeSolved ? "Next Word →" : (hasAttempt ? "Retry ✓" : "Check Answer ✓")}
              </button>
            </div>
          </div>
        </section>
      </form>
    `;
  } else if (v.subMode === "build") {
    const item = v.target;
    const spec = getAnyVowelSpec(item);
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
      <div class="exam-sheet">
        <section class="exam-section">
          <div class="exam-section-head">
            <h2>
              <span class="exam-num-badge">Exercise 2</span>
              Determine the phonetic symbol for each of the sounds in the words below, and state its quality and quantity.
            </h2>
            <p class="exam-instruction">
              e.g. <code>geese [i:]: close front unrounded (long)</code> &nbsp;— Build mode (click each row).
            </p>
          </div>

          <div class="exam-item-list">
            <div class="exam-item ${v.checked ? (v.buildResult.ok ? "is-ok" : "is-bad") : ""}">
              <div class="exam-prompt-token">
                <span class="idx-dot">${v.index + 1}.</span>
                <span>${examUnderlineVowelHtml(item.word, item.vowel)}</span>
                <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.78rem;" id="vSpeakBtn" title="Hear pronunciation (Space)">🔊</button>
              </div>
              ${v.checked ? `
                <div class="exam-correction ${v.buildResult.ok ? "ok" : "bad"}">
                  <div>
                    <strong>${v.buildResult.ok ? "✓ Correct:" : "✗ Answer:"}</strong>
                    <span class="ipa-inline">${escapeHtml(formatAnyVowelAnswer(item))}</span>
                    <div style="font-size:0.82rem;opacity:0.88;margin-top:3px;">${escapeHtml(item.tip)}</div>
                  </div>
                </div>
              ` : ""}
            </div>
          </div>

          <div class="vowel-builder" style="max-width:100%;">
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
          </div>

          <div class="exam-actions-bar">
            <div style="color:var(--text-muted);font-size:0.84rem;">
              ${v.checked
                ? "Press <strong>Enter</strong> or click Next to continue."
                : allPicked
                  ? "All 5 fields selected! Press <strong>Enter</strong> or Check Answer."
                  : "Use <strong>← / →</strong> to pick and <strong>Tab</strong> to move down rows."}
            </div>
            <button class="btn btn-primary" id="vBuildSubmitBtn" ${!v.checked && !allPicked ? "disabled" : ""}>
              ${v.checked ? "Next Word →" : "Check Answer ✓"}
            </button>
          </div>
        </section>
      </div>
    `;
  } else if (v.subMode === "listen") {
    const lr = v.listenRound;
    const answered = lr.chosenIdx !== null;
    const answerOpt = lr.options[lr.answerIdx];
    const wasOk = lr.chosenIdx === lr.answerIdx;
    const gridCls = lr.options.length === 2 ? "vowel-choice-grid two-col" : "vowel-choice-grid";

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

      <div class="${gridCls}">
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
              ${lr.compareList.map(c => `
                <button type="button" class="btn btn-sm" data-compare-word="${escapeHtml(c.word)}">🔊 ${escapeHtml(c.word)}</button>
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
        <div class="prompt-kicker">Odd One Out — All 12 Vowels (Front · Back · Central)</div>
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
      speakBtn.addEventListener("click", () => speakAnyVowelWord(v.target));
    }
    const submitBtn = document.getElementById("vBuildSubmitBtn");
    if (submitBtn) {
      submitBtn.addEventListener("click", submitVowelBuild);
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
      speakBtn.addEventListener("click", () => speakAnyVowelWord(v.target));
    }
  } else if (v.subMode === "listen") {
    const lr = v.listenRound;
    const playBtn = document.getElementById("vListenPlayBtn");
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        speakWord(lr.options[lr.answerIdx].word, v.slowSpeech ? 0.65 : 0.88, lr.lang);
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
      btn.addEventListener("click", () => speakWord(btn.dataset.compareWord, v.slowSpeech ? 0.65 : 0.88, lr.lang));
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

// Shared Back & Central Vowel Graders (used by All 12 Vowels & Mock Exam)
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


// ============================================================
// PRACTICE DRILLS: separate exercises for Mock Exam Ex 4 to Ex 7
// ============================================================
const pickRandom = (list, n) => shuffle(list).slice(0, n);
const pickPerGroup = (list, key, groups, n) =>
  shuffle(groups.flatMap(g => pickRandom(list.filter(x => x[key] === g), n)));

// Diphthongs: divided into 3 levels by ending sound
const DIPHTHONG_LEVELS = [
  { id: "centring", label: "Level 1: Centring (→ /ə/)", sounds: ["ɪə", "eə", "ʊə"] },
  { id: "closing-i", label: "Level 2: Closing (→ /ɪ/)", sounds: ["eɪ", "aɪ", "ɔɪ"] },
  { id: "closing-u", label: "Level 3: Closing (→ /ʊ/)", sounds: ["əʊ", "aʊ"] }
];

// Each word is [before, letters that spell the diphthong, after]
const DIPHTHONG_WORDS = Object.entries({
  "ɪə": [["p","eer",""], ["h","ere",""], ["n","ear",""], ["b","eer",""]],
  "eə": [["p","air",""], ["c","are",""], ["ch","air",""], ["b","ear",""]],
  "ʊə": [["p","oor",""], ["t","our",""], ["c","ure",""]],
  "eɪ": [["b","ay",""], ["d","ay",""], ["r","ai","n"], ["m","a","ke"]],
  "aɪ": [["b","y",""], ["t","i","me"], ["h","igh",""], ["m","y",""]],
  "ɔɪ": [["b","oy",""], ["t","oy",""], ["c","oi","n"], ["v","oi","ce"]],
  "əʊ": [["kn","ow",""], ["g","o",""], ["h","o","me"], ["b","oa","t"]],
  "aʊ": [["n","ow",""], ["h","ou","se"], ["t","ow","n"], ["l","ou","d"]]
}).flatMap(([sound, words]) => words.map(([pre, mid, post]) => ({ word: pre + mid + post, pre, mid, post, sound })));

const diphthongType = snd => snd.endsWith("ə") ? "centring" : "closing";

function gradeDiphthong(rawInput, item) {
  const text = String(rawInput).toLowerCase().replace(/centering/g, "centring");
  const type = diphthongType(item.sound);
  const words = text.match(/centring|closing/g) || [];
  const symbol = text.replace(/centring|closing|[\s\/\[\]:,.\-]/g, "");
  return {
    ok: symbol === item.sound && words.length === 1 && words[0] === type,
    expected: `/${item.sound}/ ${type}`
  };
}

const DRILLS = {
  diphthongs: {
    title: "Diphthongs",
    instruction: "Write the diphthong spelled by the underlined letters, then say if it is centring or closing. e.g. /ɔɪ/ closing",
    placeholder: "/ ... / centring or closing",
    keys: ["ɪ", "ʊ", "ə", "e", "a", "ɔ", "centring", "closing"],
    levels: DIPHTHONG_LEVELS,
    // 2 words per diphthong in the active level
    deck: (levelIdx = 0) => {
      const lv = DIPHTHONG_LEVELS[levelIdx] || DIPHTHONG_LEVELS[0];
      return pickPerGroup(DIPHTHONG_WORDS, "sound", lv.sounds, 2);
    },
    prompt: item => `${item.pre}<u>${item.mid}</u>${item.post}`,
    label: item => item.word,
    grade: gradeDiphthong,
    speak: item => item.word,
    rule: item => item.sound.endsWith("ə")
      ? "Centring diphthongs end in /ə/: /ɪə/ peer, /eə/ pair, /ʊə/ poor."
      : item.sound.endsWith("ɪ")
        ? "Closing diphthongs ending in /ɪ/: /eɪ/ bay, /aɪ/ by, /ɔɪ/ boy."
        : "Closing diphthongs ending in /ʊ/: /əʊ/ know, /aʊ/ now."
  },
  endings: {
    title: "Exercise 4: Verb Endings",
    instruction: "Write the sound of the underlined ending: /s/, /z/, /ɪz/, /t/, /d/ or /ɪd/.",
    placeholder: "/ ... /",
    keys: ["/s/", "/z/", "/ɪz/", "/t/", "/d/", "/ɪd/"],
    replace: true, // a key replaces the whole answer
    // 2 words for each of the 6 sounds
    deck: () => shuffle([
      ...pickPerGroup(EXAM_VERB_ENDING_WORDS.s, "sound", EXAM_VERB_SOUNDS.s, 2),
      ...pickPerGroup(EXAM_VERB_ENDING_WORDS.ed, "sound", EXAM_VERB_SOUNDS.ed, 2)
    ]),
    prompt: examEndingHtml,
    label: item => item.word,
    grade: gradeVerbEnding,
    speak: item => item.word,
    rule: item => item.ending === "ed"
      ? "-ed: /ɪd/ after the sounds /t/ and /d/, /t/ after other voiceless sounds, /d/ after other voiced sounds."
      : "-s / -es: /ɪz/ after /s, z, ʃ, ʒ, tʃ, dʒ/, /s/ after other voiceless sounds, /z/ after other voiced sounds."
  },
  syllables: {
    title: "Exercise 5: Syllable Division",
    instruction: "Type the word and divide it into syllables using /. e.g. hap/py",
    placeholder: "type the word with / ...",
    keys: [],
    deck: () => pickRandom(EXAM_SYLLABLE_WORDS, 10),
    prompt: item => escapeHtml(item.word),
    label: item => item.word,
    grade: gradeSyllableDivision
  },
  stress: {
    title: "Exercise 6: Word Stress",
    instruction: "Type the word and put ˈ before the stressed syllable. You can use an apostrophe. e.g. pro'ceed",
    placeholder: "e.g. pro'ceed",
    keys: ["ˈ"],
    deck: () => pickRandom(EXAM_STRESS_WORDS, 10),
    prompt: item => (item.verb ? "to " : "") + escapeHtml(item.word),
    label: item => item.word,
    grade: gradeWordStress,
    speak: item => item.word
  },
  intonation: {
    title: "Exercise 7: Intonation",
    instruction: "Give the intonation and justify it. e.g. It is rising because it is a yes-no question.",
    placeholder: "It is ... because it is ...",
    keys: [],
    // 2 sentences of each of the 6 types
    deck: () => pickPerGroup(EXAM_INTONATION_SENTENCES, "type", Object.keys(EXAM_INTONATION_TYPES), 2),
    prompt: item => escapeHtml(item.text),
    label: item => item.text,
    grade: gradeIntonation,
    speak: item => item.text,
    longPrompt: true,
    rule: () => "Commands, exclamations, wh-questions and statements fall. Yes-no questions and question tags that show uncertainty (real questions) rise."
  }
};

function initDrill(id, items = null, levelIdx = null) {
  const prevLevel = state.drills[id] ? state.drills[id].level : 0;
  const level = levelIdx !== null ? levelIdx : prevLevel;
  state.drills[id] = {
    level,
    queue: items ? shuffle(items) : DRILLS[id].deck(level),
    index: 0, input: "", result: null, attempts: 0,
    correct: 0, streak: 0, missed: []
  };
}

function nextDrillItem(d) {
  d.index += 1;
  d.input = "";
  d.result = null;
  d.attempts = 0;
  if (d.index >= d.queue.length) sound.playVictory();
  else sound.playTick();
  render();
}

function submitDrill(cfg, d) {
  if (d.result && d.result.ok) return nextDrillItem(d);
  if (!d.input.trim()) return;
  const item = d.queue[d.index];
  d.result = cfg.grade(d.input, item);
  d.attempts += 1;
  if (d.result.ok) {
    if (d.attempts === 1) {
      d.correct += 1;
      d.streak += 1;
    }
    sound.playCorrect(Math.max(1, d.streak));
  } else {
    if (d.attempts === 1) {
      d.streak = 0;
      d.missed.push(item);
    }
    sound.playWrong();
  }
  render();
}

function renderDrill() {
  const id = state.mode;
  const cfg = DRILLS[id];
  const d = state.drills[id];
  const restart = (items = null, levelIdx = d.level) => {
    initDrill(id, items, levelIdx);
    sound.playTick();
    render();
  };

  const levelBarHtml = cfg.levels ? `
    <div class="submode-bar" role="tablist" aria-label="${escapeHtml(cfg.title)} Levels">
      ${cfg.levels.map((lv, idx) => `
        <button type="button" class="submode-pill ${d.level === idx ? "active" : ""}" data-drill-level="${idx}">
          ${escapeHtml(lv.label)}
        </button>
      `).join("")}
    </div>
  ` : "";

  const bindLevelTabs = () => {
    stageEl.querySelectorAll("[data-drill-level]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.drillLevel);
        if (idx !== d.level) restart(null, idx);
      });
    });
  };

  if (d.index >= d.queue.length) {
    const hasNextLevel = cfg.levels && d.level < cfg.levels.length - 1;
    const activeTitle = cfg.levels ? `${cfg.title} — ${cfg.levels[d.level].label}` : cfg.title;

    stageEl.innerHTML = `
      ${levelBarHtml}
      <div class="summary-panel">
        <div class="prompt-kicker">${escapeHtml(activeTitle)}: Round Complete</div>
        <div class="summary-score">${Math.round((d.correct / d.queue.length) * 100)}%</div>
        <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${d.correct} / ${d.queue.length}</span></div>
        ${d.missed.length ? `
          <div class="missed-list">
            ${d.missed.map(item => `
              <div class="missed-item"><strong>${escapeHtml(cfg.label(item))}</strong> → ${escapeHtml(cfg.grade("", item).expected)}</div>
            `).join("")}
          </div>
          <button class="btn btn-primary" id="drillMissedBtn">Drill Missed Only (${d.missed.length})</button>
        ` : `<p style="color:var(--ok);font-weight:700;">Perfect round!</p>`}
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
          ${hasNextLevel ? `<button class="btn btn-primary" id="drillNextLevelBtn">Next Level →</button>` : ""}
          <button class="btn" id="drillNewBtn">New Round</button>
        </div>
      </div>
    `;
    bindLevelTabs();
    const missedBtn = document.getElementById("drillMissedBtn");
    if (missedBtn) missedBtn.addEventListener("click", () => restart(d.missed));
    const nextLvBtn = document.getElementById("drillNextLevelBtn");
    if (nextLvBtn) nextLvBtn.addEventListener("click", () => restart(null, d.level + 1));
    document.getElementById("drillNewBtn").addEventListener("click", () => restart());
    return;
  }

  const item = d.queue[d.index];
  const r = d.result;
  const solved = Boolean(r && r.ok);
  const inputCls = r ? (r.ok ? "typing-input is-ok" : "typing-input is-bad") : "typing-input";
  const kickerTitle = cfg.levels ? `${cfg.title} • ${cfg.levels[d.level].label}` : cfg.title;

  stageEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-stats">
        <div class="stat-chip"><span class="label">Item</span><span class="value">${d.index + 1} / ${d.queue.length}</span></div>
        <div class="stat-chip"><span class="label">1st-Try Correct</span><span class="value">${d.correct}</span></div>
        <div class="stat-chip streak"><span class="label">Streak</span><span class="value">🔥 ${d.streak}</span></div>
      </div>
      <div class="hud-actions">
        <button class="btn btn-sm" id="drillRestartBtn">Restart</button>
      </div>
    </div>

    ${levelBarHtml}

    <div class="prompt-card">
      <div class="prompt-kicker">${escapeHtml(kickerTitle)}</div>
      <p class="exam-instruction">${escapeHtml(cfg.instruction)}</p>
      <div class="word-hero-row">
        <div class="word-hero" ${cfg.longPrompt ? 'style="font-size:1.8rem;"' : ""}>${cfg.prompt(item)}</div>
        ${cfg.speak && r ? `<button type="button" class="speak-btn" id="drillSpeakBtn">🔊 Hear</button>` : ""}
      </div>
    </div>

    ${cfg.keys.length && !solved ? `
      <div class="vbuild-quick-keys">
        ${cfg.keys.map(k => `<button type="button" class="ipa-key vowel-key" data-drill-key="${k}">${k}</button>`).join("")}
      </div>
    ` : ""}

    <form class="typing-form" id="drillForm" autocomplete="off">
      <input id="drillInput" class="${inputCls}" type="text" value="${escapeHtml(d.input)}"
        placeholder="${cfg.placeholder}" aria-label="Your answer"
        autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${solved ? "readonly" : ""} />
      <button class="btn btn-primary" type="submit" id="drillSubmitBtn">${solved ? "Next →" : (r ? "Retry" : "Check")}</button>
      ${r && !solved ? `<button class="btn" type="button" id="drillSkipBtn">Skip →</button>` : ""}
    </form>

    ${r ? `
      <div class="feedback-banner ${solved ? "ok" : "bad"}" style="max-width:720px;width:100%;margin:0 auto;">
        <div>
          <strong>${solved ? "Correct:" : "Not quite. Answer:"}</strong>
          <span class="ipa-inline">${escapeHtml(r.expected)}</span>
          ${cfg.rule ? `<div style="font-size:0.82rem;margin-top:4px;opacity:0.9;">${escapeHtml(cfg.rule(item))}</div>` : ""}
        </div>
      </div>
    ` : ""}
  `;

  bindLevelTabs();

  const inputEl = document.getElementById("drillInput");
  inputEl.addEventListener("input", e => { d.input = e.target.value; });
  if (solved) document.getElementById("drillSubmitBtn").focus();
  else inputEl.focus();

  stageEl.querySelectorAll("[data-drill-key]").forEach(btn => {
    btn.addEventListener("mousedown", e => e.preventDefault());
    btn.addEventListener("click", () => {
      const start = cfg.replace ? 0 : inputEl.selectionStart;
      const end = cfg.replace ? inputEl.value.length : inputEl.selectionEnd;
      const key = btn.dataset.drillKey;
      const gap = key.length > 1 && /[^\s]$/.test(inputEl.value.slice(0, start)) && !cfg.replace ? " " : "";
      inputEl.setRangeText(gap + key, start, end, "end");
      d.input = inputEl.value;
      inputEl.focus();
      sound.playTick();
    });
  });

  document.getElementById("drillForm").addEventListener("submit", e => {
    e.preventDefault();
    submitDrill(cfg, d);
  });
  document.getElementById("drillRestartBtn").addEventListener("click", () => restart());
  const skipBtn = document.getElementById("drillSkipBtn");
  if (skipBtn) skipBtn.addEventListener("click", () => nextDrillItem(d));
  const speakBtn = document.getElementById("drillSpeakBtn");
  if (speakBtn) speakBtn.addEventListener("click", () => speakWord(cfg.speak(item), 0.88, "en-GB"));
}

// ============================================================
// MAIN RENDER & EVENT WIRING
// ============================================================
function render() {
  if (DRILLS[state.mode]) renderDrill();
  else if (state.mode === "exam") renderExam();
  else if (state.mode === "transcribe") renderTranscribe();
  else if (state.mode === "vowels") renderVowels();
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

muteBtn.addEventListener("click", () => {
  sound.toggleMute();
  syncTopbarControls();
});

// Keyboard shortcuts
window.addEventListener("keydown", e => {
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
          speakAnyVowelWord(v.target);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        advanceVowelDeckCard();
      } else if (e.key === " " && v.target) {
        e.preventDefault();
        speakAnyVowelWord(v.target);
      }
    } else if (v.subMode === "listen" && v.listenRound) {
      const lr = v.listenRound;
      const optCount = lr.options.length;
      if (e.key === " ") {
        e.preventDefault();
        speakWord(lr.options[lr.answerIdx].word, v.slowSpeech ? 0.65 : 0.88, lr.lang);
      } else if (lr.chosenIdx === null) {
        if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
          moveFocus(1, optCount);
        } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
          moveFocus(-1, optCount);
        } else if (e.key === "Enter") {
          e.preventDefault();
          answerVowelListen(v.focusIdx);
        } else if (["1", "2", "3", "4"].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < optCount) answerVowelListen(idx);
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

});

// Boot
syncTopbarControls();
updateGlobalMasteryUI();
initExamPaper(true);
kbdHintEl.textContent = "Mock Exam: Tab between answers • Click Submit Exam to grade all 7 exercises";
render();
})();
