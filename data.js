// Exact 25 consonant phonemes and articulatory taxonomy
window.PhonemeData = (() => {
  const PLACES = [
    "Bilabial",
    "Labiodental",
    "Interdental",
    "Alveolar",
    "Palato-alveolar",
    "Palatal",
    "Velar",
    "Glottal"
  ];

  const MANNERS = [
    "oral stop",
    "nasal stop",
    "fricative",
    "affricate",
    "lateral",
    "rolled",
    "glide"
  ];

  const VOICINGS = ["voiceless", "voiced"];

  const PHONEMES = [
    {
      id: "b",
      symbol: "[b]",
      ipa: "b",
      place: "Bilabial",
      manner: "oral stop",
      voicing: "voiced",
      pair: "p",
      example: "bat",
      highlight: "b",
      tip: "Both lips seal completely, vocal folds vibrate on release."
    },
    {
      id: "p",
      symbol: "[p]",
      ipa: "p",
      place: "Bilabial",
      manner: "oral stop",
      voicing: "voiceless",
      pair: "b",
      example: "pat",
      highlight: "p",
      tip: "Both lips seal completely, puff of air without vocal fold vibration."
    },
    {
      id: "m",
      symbol: "[m]",
      ipa: "m",
      place: "Bilabial",
      manner: "nasal stop",
      voicing: "voiced",
      pair: null,
      example: "mat",
      highlight: "m",
      tip: "Both lips closed while airflow resonates through the nasal cavity."
    },
    {
      id: "f",
      symbol: "[f]",
      ipa: "f",
      place: "Labiodental",
      manner: "fricative",
      voicing: "voiceless",
      pair: "v",
      example: "fan",
      highlight: "f",
      tip: "Upper teeth lightly touch lower lip, continuous voiceless hiss."
    },
    {
      id: "v",
      symbol: "[v]",
      ipa: "v",
      place: "Labiodental",
      manner: "fricative",
      voicing: "voiced",
      pair: "f",
      example: "van",
      highlight: "v",
      tip: "Upper teeth on lower lip with steady vocal fold buzz."
    },
    {
      id: "θ",
      symbol: "[θ]",
      ipa: "θ",
      place: "Interdental",
      manner: "fricative",
      voicing: "voiceless",
      pair: "ð",
      example: "think",
      highlight: "th",
      tip: "Tongue tip between the teeth, voiceless airflow."
    },
    {
      id: "ð",
      symbol: "[ð]",
      ipa: "ð",
      place: "Interdental",
      manner: "fricative",
      voicing: "voiced",
      pair: "θ",
      example: "this",
      highlight: "th",
      tip: "Tongue tip between the teeth with vocal fold vibration."
    },
    {
      id: "t",
      symbol: "[t]",
      ipa: "t",
      place: "Alveolar",
      manner: "oral stop",
      voicing: "voiceless",
      pair: "d",
      example: "top",
      highlight: "t",
      tip: "Tongue tip seals against the alveolar ridge, voiceless release."
    },
    {
      id: "d",
      symbol: "[d]",
      ipa: "d",
      place: "Alveolar",
      manner: "oral stop",
      voicing: "voiced",
      pair: "t",
      example: "dog",
      highlight: "d",
      tip: "Tongue tip seals against the alveolar ridge, voiced release."
    },
    {
      id: "s",
      symbol: "[s]",
      ipa: "s",
      place: "Alveolar",
      manner: "fricative",
      voicing: "voiceless",
      pair: "z",
      example: "sip",
      highlight: "s",
      tip: "Narrow groove at the alveolar ridge produces a sharp voiceless hiss."
    },
    {
      id: "z",
      symbol: "[z]",
      ipa: "z",
      place: "Alveolar",
      manner: "fricative",
      voicing: "voiced",
      pair: "s",
      example: "zip",
      highlight: "z",
      tip: "Alveolar constriction with voiced buzzing."
    },
    {
      id: "n",
      symbol: "[n]",
      ipa: "n",
      place: "Alveolar",
      manner: "nasal stop",
      voicing: "voiced",
      pair: null,
      example: "nap",
      highlight: "n",
      tip: "Tongue tip blocks the alveolar ridge while air exits through the nose."
    },
    {
      id: "l",
      symbol: "[l]",
      ipa: "l",
      place: "Alveolar",
      manner: "lateral",
      voicing: "voiced",
      pair: null,
      example: "lip",
      highlight: "l",
      tip: "Tongue tip touches the alveolar ridge while air flows around the sides."
    },
    {
      id: "r",
      symbol: "[r]",
      ipa: "r",
      place: "Alveolar",
      manner: "rolled",
      voicing: "voiced",
      pair: null,
      example: "rolled r (perro)",
      highlight: "rr",
      tip: "Tongue tip trills/rolls rapidly against the alveolar ridge, voiced."
    },
    {
      id: "ʃ",
      symbol: "[ʃ]",
      ipa: "ʃ",
      place: "Palato-alveolar",
      manner: "fricative",
      voicing: "voiceless",
      pair: "ʒ",
      example: "ship",
      highlight: "sh",
      tip: "Tongue blade raised just behind the alveolar ridge, voiceless hush."
    },
    {
      id: "ʒ",
      symbol: "[ʒ]",
      ipa: "ʒ",
      place: "Palato-alveolar",
      manner: "fricative",
      voicing: "voiced",
      pair: "ʃ",
      example: "measure",
      highlight: "s",
      tip: "Voiced counterpart of [ʃ], as in 'measure' or 'vision'."
    },
    {
      id: "tʃ",
      symbol: "[tʃ]",
      ipa: "tʃ",
      place: "Palato-alveolar",
      manner: "affricate",
      voicing: "voiceless",
      pair: "dʒ",
      example: "chip",
      highlight: "ch",
      tip: "Begins as a stop and releases smoothly into a voiceless fricative."
    },
    {
      id: "dʒ",
      symbol: "[dʒ]",
      ipa: "dʒ",
      place: "Palato-alveolar",
      manner: "affricate",
      voicing: "voiced",
      pair: "tʃ",
      example: "judge",
      highlight: "j",
      tip: "Stop closure released into a voiced palato-alveolar fricative."
    },
    {
      id: "j",
      symbol: "[j]",
      ipa: "j",
      place: "Palatal",
      manner: "glide",
      voicing: "voiced",
      pair: null,
      example: "yes",
      highlight: "y",
      tip: "Front of tongue glides smoothly toward the hard palate, voiced."
    },
    {
      id: "k",
      symbol: "[k]",
      ipa: "k",
      place: "Velar",
      manner: "oral stop",
      voicing: "voiceless",
      pair: "g",
      example: "cat",
      highlight: "c",
      tip: "Back of tongue seals against the soft palate (velum), voiceless."
    },
    {
      id: "g",
      symbol: "[g]",
      ipa: "g",
      place: "Velar",
      manner: "oral stop",
      voicing: "voiced",
      pair: "k",
      example: "go",
      highlight: "g",
      tip: "Back of tongue seals against the velum with voiced release."
    },
    {
      id: "ŋ",
      symbol: "[ŋ]",
      ipa: "ŋ",
      place: "Velar",
      manner: "nasal stop",
      voicing: "voiced",
      pair: null,
      example: "sing",
      highlight: "ng",
      tip: "Back of tongue closes at the velum while air resonates nasally."
    },
    {
      id: "w",
      symbol: "[w]",
      ipa: "w",
      place: "Velar",
      manner: "glide",
      voicing: "voiced",
      pair: null,
      example: "wet",
      highlight: "w",
      tip: "Back of tongue rises toward the velum with rounded lips, voiced glide."
    },
    {
      id: "ʔ",
      symbol: "[ʔ]",
      ipa: "ʔ",
      place: "Glottal",
      manner: "oral stop",
      voicing: "voiceless",
      pair: null,
      example: "uh-oh",
      highlight: "-",
      tip: "Vocal folds snap shut at the glottis and release sharply, voiceless."
    },
    {
      id: "h",
      symbol: "[h]",
      ipa: "h",
      place: "Glottal",
      manner: "fricative",
      voicing: "voiceless",
      pair: null,
      example: "hat",
      highlight: "h",
      tip: "Air passes through narrowed glottis with voiceless friction."
    }
  ];

  const PHONEME_BY_ID = Object.fromEntries(PHONEMES.map(p => [p.id, p]));

  function formatDescription(p) {
    return `${p.place} ${p.manner} ${p.voicing}`;
  }

  function getSmartDistractors(target, count = 3) {
    const scored = PHONEMES.filter(p => p.id !== target.id).map(p => {
      let score = 0;
      if (p.pair === target.id) score += 5;
      if (p.place === target.place) score += 3;
      if (p.manner === target.manner) score += 3;
      if (p.voicing === target.voicing) score += 1;
      score += Math.random() * 2.2;
      return { phoneme: p, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, count).map(s => s.phoneme);
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const TRANSCRIPTION_WORDS = [
    { word: "bat", ipa: "bæt", accepted: ["bæt"], consonants: ["bt"], focus: ["b", "t"], note: "Bilabial voiced stop + alveolar voiceless stop" },
    { word: "pat", ipa: "pæt", accepted: ["pæt"], consonants: ["pt"], focus: ["p", "t"], note: "Bilabial voiceless stop + alveolar voiceless stop" },
    { word: "mat", ipa: "mæt", accepted: ["mæt"], consonants: ["mt"], focus: ["m", "t"], note: "Bilabial nasal stop" },
    { word: "fan", ipa: "fæn", accepted: ["fæn"], consonants: ["fn"], focus: ["f", "n"], note: "Labiodental voiceless fricative + alveolar nasal" },
    { word: "van", ipa: "væn", accepted: ["væn"], consonants: ["vn"], focus: ["v", "n"], note: "Labiodental voiced fricative + alveolar nasal" },
    { word: "cat", ipa: "kæt", accepted: ["kæt"], consonants: ["kt"], focus: ["k", "t"], note: "Velar voiceless oral stop" },
    { word: "hat", ipa: "hæt", accepted: ["hæt"], consonants: ["ht"], focus: ["h", "t"], note: "Glottal voiceless fricative" },
    { word: "nap", ipa: "næp", accepted: ["næp"], consonants: ["np"], focus: ["n", "p"], note: "Alveolar nasal stop + bilabial voiceless stop" },
    { word: "sip", ipa: "sɪp", accepted: ["sɪp"], consonants: ["sp"], focus: ["s", "p"], note: "Alveolar voiceless fricative" },
    { word: "zip", ipa: "zɪp", accepted: ["zɪp"], consonants: ["zp"], focus: ["z", "p"], note: "Alveolar voiced fricative" },
    { word: "lip", ipa: "lɪp", accepted: ["lɪp"], consonants: ["lp"], focus: ["l", "p"], note: "Alveolar lateral voiced" },
    { word: "ship", ipa: "ʃɪp", accepted: ["ʃɪp"], consonants: ["ʃp"], focus: ["ʃ", "p"], note: "Palato-alveolar voiceless fricative [ʃ]" },
    { word: "chip", ipa: "tʃɪp", accepted: ["tʃɪp"], consonants: ["tʃp"], focus: ["tʃ", "p"], note: "Palato-alveolar voiceless affricate [tʃ]" },
    { word: "thin", ipa: "θɪn", accepted: ["θɪn"], consonants: ["θn"], focus: ["θ", "n"], note: "Interdental voiceless fricative [θ]" },
    { word: "this", ipa: "ðɪs", accepted: ["ðɪs"], consonants: ["ðs"], focus: ["ð", "s"], note: "Interdental voiced fricative [ð]" },
    { word: "that", ipa: "ðæt", accepted: ["ðæt"], consonants: ["ðt"], focus: ["ð", "t"], note: "Interdental voiced fricative [ð]" },
    { word: "think", ipa: "θɪŋk", accepted: ["θɪŋk"], consonants: ["θŋk"], focus: ["θ", "ŋ", "k"], note: "Interdental [θ] + velar nasal [ŋ] + velar [k]" },
    { word: "thanks", ipa: "θæŋks", accepted: ["θæŋks"], consonants: ["θŋks"], focus: ["θ", "ŋ", "k", "s"], note: "Interdental [θ] + velar nasal [ŋ]" },
    { word: "sing", ipa: "sɪŋ", accepted: ["sɪŋ"], consonants: ["sŋ"], focus: ["s", "ŋ"], note: "Ends with velar nasal stop [ŋ] (no [g]!)" },
    { word: "ring", ipa: "rɪŋ", accepted: ["rɪŋ"], consonants: ["rŋ"], focus: ["r", "ŋ"], note: "Alveolar [r] + velar nasal [ŋ]" },
    { word: "king", ipa: "kɪŋ", accepted: ["kɪŋ"], consonants: ["kŋ"], focus: ["k", "ŋ"], note: "Velar oral stop [k] + velar nasal [ŋ]" },
    { word: "thing", ipa: "θɪŋ", accepted: ["θɪŋ"], consonants: ["θŋ"], focus: ["θ", "ŋ"], note: "Interdental [θ] + velar nasal [ŋ]" },
    { word: "fish", ipa: "fɪʃ", accepted: ["fɪʃ"], consonants: ["fʃ"], focus: ["f", "ʃ"], note: "Labiodental [f] + palato-alveolar [ʃ]" },
    { word: "dish", ipa: "dɪʃ", accepted: ["dɪʃ"], consonants: ["dʃ"], focus: ["d", "ʃ"], note: "Alveolar voiced stop [d] + palato-alveolar [ʃ]" },
    { word: "wish", ipa: "wɪʃ", accepted: ["wɪʃ"], consonants: ["wʃ"], focus: ["w", "ʃ"], note: "Velar glide [w] + palato-alveolar [ʃ]" },
    { word: "rich", ipa: "rɪtʃ", accepted: ["rɪtʃ"], consonants: ["rtʃ"], focus: ["r", "tʃ"], note: "Alveolar [r] + voiceless affricate [tʃ]" },
    { word: "bridge", ipa: "brɪdʒ", accepted: ["brɪdʒ"], consonants: ["brdʒ"], focus: ["b", "r", "dʒ"], note: "Ends with voiced affricate [dʒ]" },
    { word: "judge", ipa: "dʒʌdʒ", accepted: ["dʒʌdʒ"], consonants: ["dʒdʒ"], focus: ["dʒ"], note: "Both onset and coda are voiced affricate [dʒ]" },
    { word: "jump", ipa: "dʒʌmp", accepted: ["dʒʌmp"], consonants: ["dʒmp"], focus: ["dʒ", "m", "p"], note: "Voiced affricate [dʒ] + bilabial cluster [mp]" },
    { word: "yes", ipa: "jɛs", accepted: ["jɛs", "jes"], consonants: ["js"], focus: ["j", "s"], note: "Palatal glide [j] (not the letter y!)" },
    { word: "wet", ipa: "wɛt", accepted: ["wɛt", "wet"], consonants: ["wt"], focus: ["w", "t"], note: "Velar glide [w]" },
    { word: "red", ipa: "rɛd", accepted: ["rɛd", "red"], consonants: ["rd"], focus: ["r", "d"], note: "Alveolar [r] + alveolar voiced stop [d]" },
    { word: "bed", ipa: "bɛd", accepted: ["bɛd", "bed"], consonants: ["bd"], focus: ["b", "d"], note: "Bilabial [b] + alveolar [d]" },
    { word: "dog", ipa: "dɒg", accepted: ["dɒg", "dɔːg", "dɔg", "dɑːg", "dɑg"], consonants: ["dg"], focus: ["d", "g"], note: "Alveolar [d] + velar voiced stop [g]" },
    { word: "top", ipa: "tɒp", accepted: ["tɒp", "tɑːp", "tɑp"], consonants: ["tp"], focus: ["t", "p"], note: "Alveolar [t] + bilabial [p]" },
    { word: "go", ipa: "goʊ", accepted: ["goʊ", "gəʊ"], consonants: ["g"], focus: ["g"], note: "Velar voiced stop [g] + diphthong" },
    { word: "she", ipa: "ʃiː", accepted: ["ʃiː", "ʃi"], consonants: ["ʃ"], focus: ["ʃ"], note: "Palato-alveolar voiceless fricative [ʃ]" },
    { word: "zoo", ipa: "zuː", accepted: ["zuː", "zu"], consonants: ["z"], focus: ["z"], note: "Alveolar voiced fricative [z]" },
    { word: "you", ipa: "juː", accepted: ["juː", "ju"], consonants: ["j"], focus: ["j"], note: "Palatal glide [j] + [uː]" },
    { word: "cheese", ipa: "tʃiːz", accepted: ["tʃiːz", "tʃiz"], consonants: ["tʃz"], focus: ["tʃ", "z"], note: "Voiceless affricate [tʃ] + voiced fricative [z]" },
    { word: "beige", ipa: "beɪʒ", accepted: ["beɪʒ"], consonants: ["bʒ"], focus: ["b", "ʒ"], note: "Ends with palato-alveolar voiced fricative [ʒ]" },
    { word: "vision", ipa: "vɪʒən", accepted: ["vɪʒən", "vɪʒn"], consonants: ["vʒn"], focus: ["v", "ʒ", "n"], note: "Features palato-alveolar voiced fricative [ʒ]" },
    { word: "measure", ipa: "mɛʒər", accepted: ["mɛʒər", "meʒər", "mɛʒə", "meʒə", "mɛʒɚ"], consonants: ["mʒr", "mʒ"], focus: ["m", "ʒ", "r"], note: "Features palato-alveolar voiced fricative [ʒ]" },
    { word: "church", ipa: "tʃɜːtʃ", accepted: ["tʃɜːtʃ", "tʃɜrtʃ", "tʃɜːrtʃ", "tʃɝtʃ", "tʃɜtʃ"], consonants: ["tʃrtʃ", "tʃtʃ"], focus: ["tʃ", "r"], note: "Starts and ends with voiceless affricate [tʃ]" },
    { word: "uh-oh", ipa: "ʌʔoʊ", accepted: ["ʌʔoʊ", "ʌʔəʊ", "ʔʌʔoʊ", "ʔʌʔəʊ"], consonants: ["ʔ", "ʔʔ"], focus: ["ʔ"], note: "Classic glottal oral stop [ʔ] between syllables" },
    { word: "button", ipa: "bʌʔn", accepted: ["bʌʔn", "bʌʔən", "bʌtən", "bʌtn"], consonants: ["bʔn", "btn"], focus: ["b", "ʔ", "n"], note: "Often pronounced with glottal stop [ʔ] in casual speech" },
    { word: "sheep", ipa: "ʃiːp", accepted: ["ʃiːp", "ʃip"], consonants: ["ʃp"], focus: ["ʃ", "p"], note: "Palato-alveolar [ʃ] + long vowel [iː]" },
    { word: "cheap", ipa: "tʃiːp", accepted: ["tʃiːp", "tʃip"], consonants: ["tʃp"], focus: ["tʃ", "p"], note: "Voiceless affricate [tʃ] + long vowel [iː]" },
    { word: "check", ipa: "tʃɛk", accepted: ["tʃɛk", "tʃek"], consonants: ["tʃk"], focus: ["tʃ", "k"], note: "Voiceless affricate [tʃ] + velar stop [k]" },
    { word: "chest", ipa: "tʃɛst", accepted: ["tʃɛst", "tʃest"], consonants: ["tʃst"], focus: ["tʃ", "s", "t"], note: "Voiceless affricate [tʃ] + alveolar cluster [st]" },
    { word: "shell", ipa: "ʃɛl", accepted: ["ʃɛl", "ʃel"], consonants: ["ʃl"], focus: ["ʃ", "l"], note: "Palato-alveolar [ʃ] + alveolar lateral [l]" },
    { word: "shine", ipa: "ʃaɪn", accepted: ["ʃaɪn"], consonants: ["ʃn"], focus: ["ʃ", "n"], note: "Palato-alveolar [ʃ] + diphthong [aɪ]" },
    { word: "shade", ipa: "ʃeɪd", accepted: ["ʃeɪd"], consonants: ["ʃd"], focus: ["ʃ", "d"], note: "Palato-alveolar [ʃ] + diphthong [eɪ]" },
    { word: "thumb", ipa: "θʌm", accepted: ["θʌm"], consonants: ["θm"], focus: ["θ", "m"], note: "Interdental [θ] + silent 'b' (ends in [m])" },
    { word: "thick", ipa: "θɪk", accepted: ["θɪk"], consonants: ["θk"], focus: ["θ", "k"], note: "Interdental voiceless fricative [θ] + [k]" },
    { word: "teeth", ipa: "tiːθ", accepted: ["tiːθ", "tiθ"], consonants: ["tθ"], focus: ["t", "θ"], note: "Ends with interdental voiceless fricative [θ]" },
    { word: "breathe", ipa: "briːð", accepted: ["briːð", "brið"], consonants: ["brð"], focus: ["b", "r", "ð"], note: "Ends with interdental voiced fricative [ð]" },
    { word: "smooth", ipa: "smuːð", accepted: ["smuːð", "smuð"], consonants: ["smð"], focus: ["s", "m", "ð"], note: "Ends with voiced interdental fricative [ð]" },
    { word: "wing", ipa: "wɪŋ", accepted: ["wɪŋ"], consonants: ["wŋ"], focus: ["w", "ŋ"], note: "Velar glide [w] + velar nasal [ŋ]" },
    { word: "song", ipa: "sɒŋ", accepted: ["sɒŋ", "sɔːŋ", "sɔŋ", "sɑːŋ", "sɑŋ"], consonants: ["sŋ"], focus: ["s", "ŋ"], note: "Alveolar [s] + velar nasal [ŋ]" },
    { word: "lung", ipa: "lʌŋ", accepted: ["lʌŋ"], consonants: ["lŋ"], focus: ["l", "ŋ"], note: "Alveolar lateral [l] + velar nasal [ŋ]" },
    { word: "young", ipa: "jʌŋ", accepted: ["jʌŋ"], consonants: ["jŋ"], focus: ["j", "ŋ"], note: "Palatal glide [j] + velar nasal [ŋ]" },
    { word: "yellow", ipa: "jɛloʊ", accepted: ["jɛloʊ", "jeloʊ", "jɛləʊ", "jeləʊ"], consonants: ["jl"], focus: ["j", "l"], note: "Starts with palatal glide [j]" },
    { word: "jam", ipa: "dʒæm", accepted: ["dʒæm"], consonants: ["dʒm"], focus: ["dʒ", "m"], note: "Voiced affricate [dʒ] + bilabial nasal [m]" },
    { word: "jet", ipa: "dʒɛt", accepted: ["dʒɛt", "dʒet"], consonants: ["dʒt"], focus: ["dʒ", "t"], note: "Voiced affricate [dʒ] + alveolar stop [t]" },
    { word: "badge", ipa: "bædʒ", accepted: ["bædʒ"], consonants: ["bdʒ"], focus: ["b", "dʒ"], note: "Ends with voiced affricate [dʒ]" },
    { word: "watch", ipa: "wɒtʃ", accepted: ["wɒtʃ", "wɑːtʃ", "wɑtʃ"], consonants: ["wtʃ"], focus: ["w", "tʃ"], note: "Velar glide [w] + voiceless affricate [tʃ]" },
    { word: "treasure", ipa: "trɛʒər", accepted: ["trɛʒər", "treʒər", "trɛʒə", "treʒə", "trɛʒɚ"], consonants: ["trʒr", "trʒ"], focus: ["t", "r", "ʒ"], note: "Features palato-alveolar voiced fricative [ʒ]" },
    { word: "pleasure", ipa: "plɛʒər", accepted: ["plɛʒər", "pleʒər", "plɛʒə", "pleʒə", "plɛʒɚ"], consonants: ["plʒr", "plʒ"], focus: ["p", "l", "ʒ"], note: "Features palato-alveolar voiced fricative [ʒ]" },
    { word: "kitten", ipa: "kɪʔn", accepted: ["kɪʔn", "kɪʔən", "kɪtən", "kɪtn"], consonants: ["kʔn", "ktn"], focus: ["k", "ʔ", "n"], note: "Often pronounced with glottal oral stop [ʔ]" }
  ];

  const IPA_KEYBOARD = {
    consonantRows: [
      {
        label: "Stops & Nasals",
        keys: ["p", "b", "t", "d", "k", "g", "ʔ", "m", "n", "ŋ"]
      },
      {
        label: "Fricatives & Affricates",
        keys: ["f", "v", "θ", "ð", "s", "z", "ʃ", "ʒ", "h", "tʃ", "dʒ"]
      },
      {
        label: "Liquids & Glides",
        keys: ["l", "r", "j", "w"]
      }
    ],
    vowelRows: [
      {
        label: "Short / Lax Vowels",
        keys: ["ɪ", "ɛ", "e", "æ", "ʌ", "ɒ", "ɑ", "ɔ", "ʊ", "ə"]
      },
      {
        label: "Long & Diphthongs",
        keys: ["iː", "uː", "ɑː", "ɔː", "ɜː", "eɪ", "aɪ", "ɔɪ", "aʊ", "oʊ", "əʊ", "ː"]
      }
    ]
  };

  // Quality (height, tongue position, lip rounding) & Quantity (length) for the 4 front vowels
  const VOWEL_SPECS = {
    "i:": {
      id: "i:",
      symbol: "[i:]",
      height: "close",
      heightAccepted: ["close", "high"],
      backness: "front",
      rounding: "unrounded",
      quantity: "long",
      quality: "close front unrounded",
      example: "geese"
    },
    "i": {
      id: "i",
      symbol: "[i]",
      height: "half-close",
      heightAccepted: ["half-close", "half close", "near-close", "near close", "close-mid", "close mid", "high-mid", "high mid"],
      backness: "front",
      rounding: "unrounded",
      quantity: "short",
      quality: "half-close front unrounded",
      example: "ship"
    },
    "e": {
      id: "e",
      symbol: "[e]",
      height: "mid",
      heightAccepted: ["mid", "half-open", "half open", "open-mid", "open mid"],
      backness: "front",
      rounding: "unrounded",
      quantity: "short",
      quality: "mid front unrounded",
      example: "set"
    },
    "æ": {
      id: "æ",
      symbol: "[æ]",
      height: "open",
      heightAccepted: ["open", "near-open", "near open", "low"],
      backness: "front",
      rounding: "unrounded",
      quantity: "short",
      quality: "open front unrounded",
      example: "sat"
    }
  };

  // Minimal quadruplets & exam spelling traps for /i:/, /i/, /e/, /æ/
  const VOWEL_FRONT_QUADS = [
    { "i:": { word: "seat", ipa: "/si:t/" }, "i": { word: "sit", ipa: "/sit/" }, "e": { word: "set", ipa: "/set/" }, "æ": { word: "sat", ipa: "/sæt/" } },
    { "i:": { word: "beat", ipa: "/bi:t/" }, "i": { word: "bit", ipa: "/bit/" }, "e": { word: "bet", ipa: "/bet/" }, "æ": { word: "bat", ipa: "/bæt/" } },
    { "i:": { word: "peat", ipa: "/pi:t/" }, "i": { word: "pit", ipa: "/pit/" }, "e": { word: "pet", ipa: "/pet/" }, "æ": { word: "pat", ipa: "/pæt/" } },
    { "i:": { word: "meat", ipa: "/mi:t/" }, "i": { word: "mitt", ipa: "/mit/" }, "e": { word: "met", ipa: "/met/" }, "æ": { word: "mat", ipa: "/mæt/" } },
    { "i:": { word: "neat", ipa: "/ni:t/" }, "i": { word: "knit", ipa: "/nit/" }, "e": { word: "net", ipa: "/net/" }, "æ": { word: "gnat", ipa: "/næt/" } },
    { "i:": { word: "bead", ipa: "/bi:d/" }, "i": { word: "bid", ipa: "/bid/" }, "e": { word: "bed", ipa: "/bed/" }, "æ": { word: "bad", ipa: "/bæd/" } },
    { "i:": { word: "deed", ipa: "/di:d/" }, "i": { word: "did", ipa: "/did/" }, "e": { word: "dead", ipa: "/ded/" }, "æ": { word: "dad", ipa: "/dæd/" } },
    { "i:": { word: "heed", ipa: "/hi:d/" }, "i": { word: "hid", ipa: "/hid/" }, "e": { word: "head", ipa: "/hed/" }, "æ": { word: "had", ipa: "/hæd/" } },
    { "i:": { word: "reed", ipa: "/ri:d/" }, "i": { word: "rid", ipa: "/rid/" }, "e": { word: "red", ipa: "/red/" }, "æ": { word: "rad", ipa: "/ræd/" } },
    { "i:": { word: "teen", ipa: "/ti:n/" }, "i": { word: "tin", ipa: "/tin/" }, "e": { word: "ten", ipa: "/ten/" }, "æ": { word: "tan", ipa: "/tæn/" } },
    { "i:": { word: "peak", ipa: "/pi:k/" }, "i": { word: "pick", ipa: "/pik/" }, "e": { word: "peck", ipa: "/pek/" }, "æ": { word: "pack", ipa: "/pæk/" } },
    { "i:": { word: "seek", ipa: "/si:k/" }, "i": { word: "sick", ipa: "/sik/" }, "e": { word: "sec", ipa: "/sek/" }, "æ": { word: "sack", ipa: "/sæk/" } },
    { "i:": { word: "teak", ipa: "/ti:k/" }, "i": { word: "tick", ipa: "/tik/" }, "e": { word: "tech", ipa: "/tek/" }, "æ": { word: "tack", ipa: "/tæk/" } },
    { "i:": { word: "reek", ipa: "/ri:k/" }, "i": { word: "rick", ipa: "/rik/" }, "e": { word: "wreck", ipa: "/rek/" }, "æ": { word: "rack", ipa: "/ræk/" } },
    { "i:": { word: "reap", ipa: "/ri:p/" }, "i": { word: "rip", ipa: "/rip/" }, "e": { word: "rep", ipa: "/rep/" }, "æ": { word: "rap", ipa: "/ræp/" } }
  ];

  const VOWEL_FRONT_TRAPS = [
    { word: "geese", ipa: "/gi:s/", vowel: "i:", tip: "Example word: geese > [i:]: close front unrounded (long)." },
    { word: "sheep", ipa: "/ʃi:p/", vowel: "i:", tip: "'ee' spelling is classic long /i:/ (contrast with 'ship' /ʃip/)." },
    { word: "machine", ipa: "/məʃi:n/", vowel: "i:", tip: "French-origin 'i' pronounced as long /i:/." },
    { word: "police", ipa: "/pəli:s/", vowel: "i:", tip: "Stressed 'i' in 'police' is long /i:/." },
    { word: "key", ipa: "/ki:/", vowel: "i:", tip: "'ey' spelling pronounced as long /i:/." },
    { word: "people", ipa: "/pi:pl/", vowel: "i:", tip: "Classic trap: 'eo' in 'people' is long /i:/." },
    { word: "green", ipa: "/gri:n/", vowel: "i:", tip: "'ee' spelling is long /i:/ (contrast with 'grin' /grin/)." },
    { word: "sleep", ipa: "/sli:p/", vowel: "i:", tip: "'ee' spelling is long /i:/ (contrast with 'slip' /slip/)." },
    { word: "cheap", ipa: "/tʃi:p/", vowel: "i:", tip: "'ea' spelling is long /i:/ (contrast with 'chip' /tʃip/)." },
    { word: "deep", ipa: "/di:p/", vowel: "i:", tip: "'ee' spelling is long /i:/ (contrast with 'dip' /dip/)." },
    { word: "tree", ipa: "/tri:/", vowel: "i:", tip: "Open syllable 'ee' is long /i:/." },
    { word: "queen", ipa: "/kwi:n/", vowel: "i:", tip: "'ee' spelling is long /i:/." },
    { word: "field", ipa: "/fi:ld/", vowel: "i:", tip: "'ie' spelling pronounced as long /i:/." },
    { word: "piece", ipa: "/pi:s/", vowel: "i:", tip: "'ie' spelling pronounced as long /i:/." },
    { word: "chief", ipa: "/tʃi:f/", vowel: "i:", tip: "'ie' spelling pronounced as long /i:/." },
    { word: "beach", ipa: "/bi:tʃ/", vowel: "i:", tip: "'ea' spelling pronounced as long /i:/." },
    { word: "speak", ipa: "/spi:k/", vowel: "i:", tip: "'ea' spelling pronounced as long /i:/." },
    { word: "dream", ipa: "/dri:m/", vowel: "i:", tip: "'ea' spelling pronounced as long /i:/." },
    { word: "freeze", ipa: "/fri:z/", vowel: "i:", tip: "'ee' spelling pronounced as long /i:/." },
    { word: "cheese", ipa: "/tʃi:z/", vowel: "i:", tip: "'ee' spelling pronounced as long /i:/." },
    { word: "brief", ipa: "/bri:f/", vowel: "i:", tip: "'ie' spelling pronounced as long /i:/." },

    { word: "kiss", ipa: "/kis/", vowel: "i", tip: "Single 'i' in closed syllable is short [i]: half-close front unrounded." },
    { word: "ship", ipa: "/ʃip/", vowel: "i", tip: "Single 'i' in closed syllable is short /i/ (contrast with 'sheep' /ʃi:p/)." },
    { word: "busy", ipa: "/bizi/", vowel: "i", tip: "Classic trap: 'u' in 'busy' is short /i/!" },
    { word: "build", ipa: "/bild/", vowel: "i", tip: "Classic trap: 'ui' in 'build' is short /i/!" },
    { word: "gym", ipa: "/dʒim/", vowel: "i", tip: "'y' in closed syllable is short /i/." },
    { word: "women", ipa: "/wimin/", vowel: "i", tip: "Classic exam trap: 'o' in 'women' is short /i/!" },
    { word: "grin", ipa: "/grin/", vowel: "i", tip: "Short /i/ (contrast with 'green' /gri:n/)." },
    { word: "slip", ipa: "/slip/", vowel: "i", tip: "Short /i/ (contrast with 'sleep' /sli:p/)." },
    { word: "chip", ipa: "/tʃip/", vowel: "i", tip: "Short /i/ (contrast with 'cheap' /tʃi:p/)." },
    { word: "dip", ipa: "/dip/", vowel: "i", tip: "Short /i/ (contrast with 'deep' /di:p/)." },
    { word: "milk", ipa: "/milk/", vowel: "i", tip: "Single 'i' in closed syllable is short /i/." },
    { word: "king", ipa: "/kiŋ/", vowel: "i", tip: "Short /i/ before velar nasal [ŋ]." },
    { word: "sing", ipa: "/siŋ/", vowel: "i", tip: "Short /i/ before velar nasal [ŋ]." },
    { word: "fish", ipa: "/fiʃ/", vowel: "i", tip: "Single 'i' before [ʃ] is short /i/." },
    { word: "bridge", ipa: "/bridʒ/", vowel: "i", tip: "Single 'i' before [dʒ] is short /i/." },
    { word: "guilt", ipa: "/gilt/", vowel: "i", tip: "Classic trap: 'ui' in 'guilt' is short /i/!" },
    { word: "myth", ipa: "/miθ/", vowel: "i", tip: "'y' in closed syllable is short /i/." },
    { word: "system", ipa: "/sistəm/", vowel: "i", tip: "Stressed 'y' in 'system' is short /i/." },
    { word: "rhythm", ipa: "/riðəm/", vowel: "i", tip: "Stressed 'y' in 'rhythm' is short /i/." },
    { word: "pretty", ipa: "/priti/", vowel: "i", tip: "Classic exam trap: 'e' in 'pretty' is short /i/!" },
    { word: "biscuit", ipa: "/biskit/", vowel: "i", tip: "Both syllables in 'biscuit' use short /i/!" },

    { word: "egg", ipa: "/eg/", vowel: "e", tip: "Initial 'e' in closed syllable is short [e]: mid front unrounded." },
    { word: "bread", ipa: "/bred/", vowel: "e", tip: "Classic trap: 'ea' in 'bread' is short /e/, not /i:/!" },
    { word: "friend", ipa: "/frend/", vowel: "e", tip: "Classic trap: 'ie' in 'friend' is short /e/!" },
    { word: "said", ipa: "/sed/", vowel: "e", tip: "Classic trap: 'ai' in 'said' is short /e/!" },
    { word: "many", ipa: "/meni/", vowel: "e", tip: "Classic trap: 'a' in 'many' is short /e/, not /æ/!" },
    { word: "guest", ipa: "/gest/", vowel: "e", tip: "'ue' after 'g' in 'guest' is short /e/." },
    { word: "men", ipa: "/men/", vowel: "e", tip: "Short mid /e/ (contrast with singular 'man' /mæn/)." },
    { word: "pen", ipa: "/pen/", vowel: "e", tip: "Short mid /e/ (contrast with 'pan' /pæn/)." },
    { word: "bell", ipa: "/bel/", vowel: "e", tip: "Single 'e' in closed syllable is short /e/." },
    { word: "desk", ipa: "/desk/", vowel: "e", tip: "Single 'e' in closed syllable is short /e/." },
    { word: "chest", ipa: "/tʃest/", vowel: "e", tip: "Single 'e' in closed syllable is short /e/." },
    { word: "shell", ipa: "/ʃel/", vowel: "e", tip: "Single 'e' in closed syllable is short /e/." },
    { word: "health", ipa: "/helθ/", vowel: "e", tip: "Classic trap: 'ea' in 'health' is short /e/!" },
    { word: "wealth", ipa: "/welθ/", vowel: "e", tip: "Classic trap: 'ea' in 'wealth' is short /e/!" },
    { word: "sweat", ipa: "/swet/", vowel: "e", tip: "Classic trap: 'ea' in 'sweat' is short /e/, not /i:/!" },
    { word: "heavy", ipa: "/hevi/", vowel: "e", tip: "Stressed 'ea' in 'heavy' is short /e/!" },
    { word: "ready", ipa: "/redi/", vowel: "e", tip: "Stressed 'ea' in 'ready' is short /e/!" },
    { word: "weather", ipa: "/weðər/", vowel: "e", tip: "Stressed 'ea' in 'weather' is short /e/!" },
    { word: "any", ipa: "/eni/", vowel: "e", tip: "Classic trap: 'a' in 'any' is short /e/, not /æ/!" },
    { word: "says", ipa: "/sez/", vowel: "e", tip: "Classic exam trap: 'ay' in 'says' is short /e/!" },
    { word: "leopard", ipa: "/lepərd/", vowel: "e", tip: "Classic exam trap: 'eo' in 'leopard' is short /e/!" },

    { word: "hat", ipa: "/hæt/", vowel: "æ", tip: "Single 'a' in closed syllable is short [æ]: open front unrounded." },
    { word: "cat", ipa: "/kæt/", vowel: "æ", tip: "Classic low front /æ/ (single 'a' in closed syllable)." },
    { word: "man", ipa: "/mæn/", vowel: "æ", tip: "Low front /æ/ (contrast with plural 'men' /men/)." },
    { word: "hand", ipa: "/hænd/", vowel: "æ", tip: "Low front /æ/ before nasal cluster." },
    { word: "black", ipa: "/blæk/", vowel: "æ", tip: "Low front /æ/ in closed syllable." },
    { word: "plaid", ipa: "/plæd/", vowel: "æ", tip: "Classic exam trap: 'ai' in 'plaid' is low front /æ/!" },
    { word: "lamp", ipa: "/læmp/", vowel: "æ", tip: "Single 'a' in closed syllable is low front /æ/." },
    { word: "camp", ipa: "/kæmp/", vowel: "æ", tip: "Single 'a' in closed syllable is low front /æ/." },
    { word: "stamp", ipa: "/stæmp/", vowel: "æ", tip: "Low front /æ/ in closed syllable." },
    { word: "flag", ipa: "/flæg/", vowel: "æ", tip: "Low front /æ/ before voiced velar [g]." },
    { word: "clap", ipa: "/klæp/", vowel: "æ", tip: "Low front /æ/ in closed syllable." },
    { word: "trap", ipa: "/træp/", vowel: "æ", tip: "Classic keyword for low front /æ/ (TRAP vowel)." },
    { word: "crash", ipa: "/kræʃ/", vowel: "æ", tip: "Low front /æ/ before [ʃ]." },
    { word: "flash", ipa: "/flæʃ/", vowel: "æ", tip: "Low front /æ/ before [ʃ]." },
    { word: "splash", ipa: "/splæʃ/", vowel: "æ", tip: "Low front /æ/ before [ʃ]." },
    { word: "plan", ipa: "/plæn/", vowel: "æ", tip: "Low front /æ/ before alveolar nasal [n]." },
    { word: "pan", ipa: "/pæn/", vowel: "æ", tip: "Low front /æ/ (contrast with 'pen' /pen/)." },
    { word: "van", ipa: "/væn/", vowel: "æ", tip: "Low front /æ/ in closed syllable." },
    { word: "apple", ipa: "/æpl/", vowel: "æ", tip: "Stressed initial 'a' in 'apple' is low front /æ/." },
    { word: "happy", ipa: "/hæpi/", vowel: "æ", tip: "Stressed 'a' in 'happy' is low front /æ/." },
    { word: "jacket", ipa: "/dʒækit/", vowel: "æ", tip: "Stressed 'a' in 'jacket' is low front /æ/." }
  ];

  const VOWEL_I_WORDS = [
    ...VOWEL_FRONT_QUADS.flatMap(q => {
      const quad = [
        { word: q["i:"].word, ipa: q["i:"].ipa, vowel: "i:" },
        { word: q["i"].word, ipa: q["i"].ipa, vowel: "i" },
        { word: q["e"].word, ipa: q["e"].ipa, vowel: "e" },
        { word: q["æ"].word, ipa: q["æ"].ipa, vowel: "æ" }
      ];
      return quad.map(entry => ({
        word: entry.word,
        ipa: entry.ipa,
        vowel: entry.vowel,
        quad,
        tip: `Contrast set: ${quad.map(x => `${x.word} ${x.ipa}`).join(" · ")}`
      }));
    }),
    ...VOWEL_FRONT_TRAPS.map(item => ({
      ...item,
      quad: null
    }))
  ];

  // Back rounded vowels /uː/, /ʊ/, /ɔː/, /ɒ/ specs, minimal pairs & exam words
  const BACK_VOWEL_SPECS = {
    "uː": {
      id: "uː",
      symbol: "[uː]",
      height: "close",
      heightAccepted: ["close", "high"],
      backness: "back",
      rounding: "rounded",
      quantity: "long",
      quality: "close back rounded",
      example: "fool"
    },
    "ʊ": {
      id: "ʊ",
      symbol: "[ʊ]",
      height: "half-close",
      heightAccepted: ["half-close", "half close", "near-close", "near close", "close-mid", "close mid", "high-mid", "high mid"],
      backness: "back",
      rounding: "rounded",
      quantity: "short",
      quality: "half-close back rounded",
      example: "full"
    },
    "ɔː": {
      id: "ɔː",
      symbol: "[ɔː]",
      height: "mid",
      heightAccepted: ["mid", "half-open", "half open", "open-mid", "open mid", "mid-back", "mid back"],
      backness: "back",
      rounding: "rounded",
      quantity: "long",
      quality: "mid back rounded",
      example: "port"
    },
    "ɒ": {
      id: "ɒ",
      symbol: "[ɒ]",
      height: "open",
      heightAccepted: ["open", "near-open", "near open", "low"],
      backness: "back",
      rounding: "rounded",
      quantity: "short",
      quality: "open back rounded",
      example: "pot"
    }
  };

  const BACK_VOWEL_PAIRS = [
    // /uː/ vs /ʊ/ minimal pairs
    { long: { word: "fool", ipa: "/fuːl/", vowel: "uː" }, short: { word: "full", ipa: "/fʊl/", vowel: "ʊ" } },
    { long: { word: "pool", ipa: "/puːl/", vowel: "uː" }, short: { word: "pull", ipa: "/pʊl/", vowel: "ʊ" } },
    { long: { word: "Luke", ipa: "/luːk/", vowel: "uː" }, short: { word: "look", ipa: "/lʊk/", vowel: "ʊ" } },
    { long: { word: "wooed", ipa: "/wuːd/", vowel: "uː" }, short: { word: "wood", ipa: "/wʊd/", vowel: "ʊ" } },
    { long: { word: "cooed", ipa: "/kuːd/", vowel: "uː" }, short: { word: "could", ipa: "/kʊd/", vowel: "ʊ" } },
    { long: { word: "shooed", ipa: "/ʃuːd/", vowel: "uː" }, short: { word: "should", ipa: "/ʃʊd/", vowel: "ʊ" } },
    { long: { word: "who'd", ipa: "/huːd/", vowel: "uː" }, short: { word: "hood", ipa: "/hʊd/", vowel: "ʊ" } },
    { long: { word: "stewed", ipa: "/stuːd/", vowel: "uː" }, short: { word: "stood", ipa: "/stʊd/", vowel: "ʊ" } },
    { long: { word: "suit", ipa: "/suːt/", vowel: "uː" }, short: { word: "soot", ipa: "/sʊt/", vowel: "ʊ" } },
    { long: { word: "kook", ipa: "/kuːk/", vowel: "uː" }, short: { word: "cook", ipa: "/kʊk/", vowel: "ʊ" } },
    // /ɔː/ vs /ɒ/ minimal pairs
    { long: { word: "port", ipa: "/pɔːt/", vowel: "ɔː" }, short: { word: "pot", ipa: "/pɒt/", vowel: "ɒ" } },
    { long: { word: "caught", ipa: "/kɔːt/", vowel: "ɔː" }, short: { word: "cot", ipa: "/kɒt/", vowel: "ɒ" } },
    { long: { word: "short", ipa: "/ʃɔːt/", vowel: "ɔː" }, short: { word: "shot", ipa: "/ʃɒt/", vowel: "ɒ" } },
    { long: { word: "sport", ipa: "/spɔːt/", vowel: "ɔː" }, short: { word: "spot", ipa: "/spɒt/", vowel: "ɒ" } },
    { long: { word: "cord", ipa: "/kɔːd/", vowel: "ɔː" }, short: { word: "cod", ipa: "/kɒd/", vowel: "ɒ" } },
    { long: { word: "naught", ipa: "/nɔːt/", vowel: "ɔː" }, short: { word: "not", ipa: "/nɒt/", vowel: "ɒ" } },
    { long: { word: "forks", ipa: "/fɔːks/", vowel: "ɔː" }, short: { word: "fox", ipa: "/fɒks/", vowel: "ɒ" } },
    { long: { word: "stalk", ipa: "/stɔːk/", vowel: "ɔː" }, short: { word: "stock", ipa: "/stɒk/", vowel: "ɒ" } },
    { long: { word: "dawn", ipa: "/dɔːn/", vowel: "ɔː" }, short: { word: "don", ipa: "/dɒn/", vowel: "ɒ" } },
    { long: { word: "shorn", ipa: "/ʃɔːn/", vowel: "ɔː" }, short: { word: "shone", ipa: "/ʃɒn/", vowel: "ɒ" } }
  ];

  const BACK_VOWEL_EXTRAS = [
    { word: "goose", ipa: "/guːs/", vowel: "uː", tip: "Classic keyword for long /uː/ (GOOSE vowel): close back rounded." },
    { word: "food", ipa: "/fuːd/", vowel: "uː", tip: "'oo' in 'food' is long /uː/ (contrast with 'good' /gʊd/)." },
    { word: "moon", ipa: "/muːn/", vowel: "uː", tip: "'oo' before nasal [n] is long /uː/." },
    { word: "spoon", ipa: "/spuːn/", vowel: "uː", tip: "'oo' in 'spoon' is long /uː/." },
    { word: "boot", ipa: "/buːt/", vowel: "uː", tip: "'oo' in 'boot' is long /uː/ (contrast with 'foot' /fʊt/)." },
    { word: "cool", ipa: "/kuːl/", vowel: "uː", tip: "'oo' in 'cool' is long /uː/." },
    { word: "school", ipa: "/skuːl/", vowel: "uː", tip: "'oo' in 'school' is long /uː/." },
    { word: "tooth", ipa: "/tuːθ/", vowel: "uː", tip: "'oo' before [θ] is long /uː/." },
    { word: "zoo", ipa: "/zuː/", vowel: "uː", tip: "Open syllable 'oo' is long /uː/." },
    { word: "shoe", ipa: "/ʃuː/", vowel: "uː", tip: "Classic trap: 'oe' in 'shoe' is long /uː/." },
    { word: "blue", ipa: "/bluː/", vowel: "uː", tip: "'ue' in 'blue' is long /uː/." },
    { word: "true", ipa: "/truː/", vowel: "uː", tip: "'ue' in 'true' is long /uː/." },
    { word: "fruit", ipa: "/fruːt/", vowel: "uː", tip: "Classic exam trap: 'ui' in 'fruit' is long /uː/." },
    { word: "juice", ipa: "/dʒuːs/", vowel: "uː", tip: "Classic exam trap: 'ui' in 'juice' is long /uː/." },
    { word: "soup", ipa: "/suːp/", vowel: "uː", tip: "Classic exam trap: 'ou' in 'soup' is long /uː/." },
    { word: "group", ipa: "/gruːp/", vowel: "uː", tip: "Classic exam trap: 'ou' in 'group' is long /uː/." },
    { word: "through", ipa: "/θruː/", vowel: "uː", tip: "Classic exam trap: 'ough' in 'through' is long /uː/." },
    { word: "move", ipa: "/muːv/", vowel: "uː", tip: "Classic exam trap: 'o_e' in 'move' is long /uː/." },
    { word: "two", ipa: "/tuː/", vowel: "uː", tip: "Classic trap: 'wo' in 'two' is long /uː/." },
    { word: "lose", ipa: "/luːz/", vowel: "uː", tip: "Classic exam trap: 'o_e' in 'lose' is long /uː/." },

    { word: "foot", ipa: "/fʊt/", vowel: "ʊ", tip: "Classic keyword for short /ʊ/ (FOOT vowel): half-close back rounded." },
    { word: "book", ipa: "/bʊk/", vowel: "ʊ", tip: "'oo' before [k] in 'book' is short /ʊ/." },
    { word: "good", ipa: "/gʊd/", vowel: "ʊ", tip: "'oo' in 'good' is short /ʊ/ (contrast with 'food' /fuːd/)." },
    { word: "hook", ipa: "/hʊk/", vowel: "ʊ", tip: "'oo' before [k] in 'hook' is short /ʊ/." },
    { word: "took", ipa: "/tʊk/", vowel: "ʊ", tip: "'oo' before [k] in 'took' is short /ʊ/." },
    { word: "shook", ipa: "/ʃʊk/", vowel: "ʊ", tip: "'oo' before [k] in 'shook' is short /ʊ/." },
    { word: "brook", ipa: "/brʊk/", vowel: "ʊ", tip: "'oo' before [k] in 'brook' is short /ʊ/." },
    { word: "crook", ipa: "/krʊk/", vowel: "ʊ", tip: "'oo' before [k] in 'crook' is short /ʊ/." },
    { word: "wool", ipa: "/wʊl/", vowel: "ʊ", tip: "'oo' in 'wool' is short /ʊ/." },
    { word: "put", ipa: "/pʊt/", vowel: "ʊ", tip: "Classic exam word: 'u' in 'put' is short /ʊ/." },
    { word: "push", ipa: "/pʊʃ/", vowel: "ʊ", tip: "'u' in 'push' is short /ʊ/." },
    { word: "bush", ipa: "/bʊʃ/", vowel: "ʊ", tip: "'u' in 'bush' is short /ʊ/." },
    { word: "bull", ipa: "/bʊl/", vowel: "ʊ", tip: "'u' in 'bull' is short /ʊ/." },
    { word: "wolf", ipa: "/wʊlf/", vowel: "ʊ", tip: "Classic exam trap: 'o' in 'wolf' is short /ʊ/!" },
    { word: "woman", ipa: "/wʊmən/", vowel: "ʊ", tip: "Classic exam trap: stressed 'o' in 'woman' is short /ʊ/!" },
    { word: "sugar", ipa: "/ʃʊgər/", vowel: "ʊ", tip: "Classic exam trap: 'u' in 'sugar' is short /ʊ/!" },
    { word: "cushion", ipa: "/kʊʃən/", vowel: "ʊ", tip: "Stressed 'u' in 'cushion' is short /ʊ/." },
    { word: "bullet", ipa: "/bʊlit/", vowel: "ʊ", tip: "Stressed 'u' in 'bullet' is short /ʊ/." },
    { word: "butcher", ipa: "/bʊtʃər/", vowel: "ʊ", tip: "Stressed 'u' in 'butcher' is short /ʊ/." },
    { word: "cookie", ipa: "/kʊki/", vowel: "ʊ", tip: "'oo' before [k] in 'cookie' is short /ʊ/." },

    { word: "law", ipa: "/lɔː/", vowel: "ɔː", tip: "'aw' spelling is long /ɔː/: mid back rounded." },
    { word: "saw", ipa: "/sɔː/", vowel: "ɔː", tip: "'aw' spelling is long /ɔː/." },
    { word: "draw", ipa: "/drɔː/", vowel: "ɔː", tip: "'aw' spelling is long /ɔː/." },
    { word: "raw", ipa: "/rɔː/", vowel: "ɔː", tip: "'aw' spelling is long /ɔː/." },
    { word: "tall", ipa: "/tɔːl/", vowel: "ɔː", tip: "'all' spelling is long /ɔː/." },
    { word: "ball", ipa: "/bɔːl/", vowel: "ɔː", tip: "'all' spelling is long /ɔː/." },
    { word: "call", ipa: "/kɔːl/", vowel: "ɔː", tip: "'all' spelling is long /ɔː/." },
    { word: "wall", ipa: "/wɔːl/", vowel: "ɔː", tip: "'all' spelling is long /ɔː/." },
    { word: "walk", ipa: "/wɔːk/", vowel: "ɔː", tip: "'alk' (silent 'l') uses long /ɔː/." },
    { word: "talk", ipa: "/tɔːk/", vowel: "ɔː", tip: "'alk' (silent 'l') uses long /ɔː/." },
    { word: "door", ipa: "/dɔː/", vowel: "ɔː", tip: "Classic exam word: 'oor' in 'door' is long /ɔː/." },
    { word: "floor", ipa: "/flɔː/", vowel: "ɔː", tip: "'oor' in 'floor' is long /ɔː/." },
    { word: "four", ipa: "/fɔː/", vowel: "ɔː", tip: "'our' in 'four' is long /ɔː/." },
    { word: "horse", ipa: "/hɔːs/", vowel: "ɔː", tip: "'or' in 'horse' is long /ɔː/." },
    { word: "fork", ipa: "/fɔːk/", vowel: "ɔː", tip: "'or' in 'fork' is long /ɔː/." },
    { word: "born", ipa: "/bɔːn/", vowel: "ɔː", tip: "'or' in 'born' is long /ɔː/." },
    { word: "warm", ipa: "/wɔːm/", vowel: "ɔː", tip: "Classic exam trap: 'war-' uses long /ɔː/!" },
    { word: "water", ipa: "/wɔːtə/", vowel: "ɔː", tip: "Classic exam trap: 'wa-' in 'water' is long /ɔː/!" },
    { word: "daughter", ipa: "/dɔːtə/", vowel: "ɔː", tip: "'augh' in 'daughter' is long /ɔː/." },
    { word: "broad", ipa: "/brɔːd/", vowel: "ɔː", tip: "Classic exam trap: 'oa' in 'broad' is long /ɔː/!" },

    { word: "hot", ipa: "/hɒt/", vowel: "ɒ", tip: "Classic short open back rounded /ɒ/ (LOT vowel)." },
    { word: "lot", ipa: "/lɒt/", vowel: "ɒ", tip: "Keyword for short /ɒ/ (LOT vowel): open back rounded." },
    { word: "dog", ipa: "/dɒg/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "box", ipa: "/bɒks/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "rock", ipa: "/rɒk/", vowel: "ɒ", tip: "Single 'o' before [k] is short /ɒ/." },
    { word: "clock", ipa: "/klɒk/", vowel: "ɒ", tip: "Single 'o' before [k] is short /ɒ/." },
    { word: "stop", ipa: "/stɒp/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "shop", ipa: "/ʃɒp/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "top", ipa: "/tɒp/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "drop", ipa: "/drɒp/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "job", ipa: "/dʒɒb/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "got", ipa: "/gɒt/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "nod", ipa: "/nɒd/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "rod", ipa: "/rɒd/", vowel: "ɒ", tip: "Single 'o' in closed syllable is short /ɒ/." },
    { word: "wash", ipa: "/wɒʃ/", vowel: "ɒ", tip: "Classic exam trap: 'a' after 'w' in 'wash' is short /ɒ/!" },
    { word: "watch", ipa: "/wɒtʃ/", vowel: "ɒ", tip: "Classic exam trap: 'a' after 'w' in 'watch' is short /ɒ/!" },
    { word: "want", ipa: "/wɒnt/", vowel: "ɒ", tip: "Classic exam trap: 'a' after 'w' in 'want' is short /ɒ/!" },
    { word: "what", ipa: "/wɒt/", vowel: "ɒ", tip: "Classic exam trap: 'a' after 'wh' in 'what' is short /ɒ/!" },
    { word: "cough", ipa: "/kɒf/", vowel: "ɒ", tip: "Classic exam trap: 'ou' in 'cough' is short /ɒ/!" },
    { word: "gone", ipa: "/gɒn/", vowel: "ɒ", tip: "Classic exam trap: 'o_e' in 'gone' is short /ɒ/!" }
  ];

  const BACK_VOWEL_WORDS = [
    ...BACK_VOWEL_PAIRS.flatMap(pair => [
      {
        word: pair.long.word,
        ipa: pair.long.ipa,
        vowel: pair.long.vowel,
        pairWord: pair.short.word,
        pairIpa: pair.short.ipa,
        pairVowel: pair.short.vowel,
        tip: `Long /${pair.long.vowel}/ (${BACK_VOWEL_SPECS[pair.long.vowel].quality}) — contrast with "${pair.short.word}" ${pair.short.ipa}.`
      },
      {
        word: pair.short.word,
        ipa: pair.short.ipa,
        vowel: pair.short.vowel,
        pairWord: pair.long.word,
        pairIpa: pair.long.ipa,
        pairVowel: pair.long.vowel,
        tip: `Short /${pair.short.vowel}/ (${BACK_VOWEL_SPECS[pair.short.vowel].quality}) — contrast with "${pair.long.word}" ${pair.long.ipa}.`
      }
    ]),
    ...BACK_VOWEL_EXTRAS.map(item => ({
      ...item,
      pairWord: null,
      pairIpa: null,
      pairVowel: null
    }))
  ];

  return {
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
    BACK_VOWEL_WORDS,
    formatDescription,
    getSmartDistractors,
    shuffle
  };
})();
