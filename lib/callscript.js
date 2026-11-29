// The daily call, exactly as in the spec doc (section 5): greeting, what to take, one question, close.
// Every line comes from confirmed data. Marathi first; Hindi and English from the same template.
import { SLOT, medsForSlot } from "./medicine";

const COLOUR = {
  mr: { morning: "केशरी", afternoon: "हिरव्या", night: "निळ्या", bedtime: "गडद निळ्या" },
  hi: { morning: "केसरिया", afternoon: "हरी", night: "नीली", bedtime: "गहरी नीली" },
  en: { morning: "orange", afternoon: "green", night: "blue", bedtime: "dark blue" },
};
const MEAL = {
  mr: { morning: ["नाश्त्याआधी", "नाश्त्यानंतर"], afternoon: ["जेवणाआधी", "जेवणानंतर"], night: ["जेवणाआधी", "रात्रीच्या जेवणानंतर"], bedtime: ["झोपण्यापूर्वी", "झोपण्यापूर्वी"] },
  hi: { morning: ["नाश्ते से पहले", "नाश्ते के बाद"], afternoon: ["खाने से पहले", "दोपहर के खाने के बाद"], night: ["खाने से पहले", "रात के खाने के बाद"], bedtime: ["सोने से पहले", "सोने से पहले"] },
  en: { morning: ["before breakfast", "after breakfast"], afternoon: ["before lunch", "after lunch"], night: ["before dinner", "after dinner"], bedtime: ["at bedtime", "at bedtime"] },
};
const NUM = {
  mr: ["", "एक", "दोन", "तीन", "चार", "पाच", "सहा"],
  hi: ["", "एक", "दो", "तीन", "चार", "पाँच", "छह"],
  en: ["", "one", "two", "three", "four", "five", "six"],
};
// Purposes, said from a fixed reviewed list (doc 5: "When the parent asks what a medicine is for")
const PURPOSE_HI = {
  "रक्तदाबासाठी": "ब्लड प्रेशर के लिए है", "साखरेसाठी": "शुगर के लिए है", "थायरॉइडसाठी": "थायरॉइड के लिए है", "हृदयासाठी": "दिल के लिए है",
  "कोलेस्टेरॉलसाठी": "कोलेस्ट्रॉल के लिए है", "अॅसिडिटीसाठी": "एसिडिटी के लिए है", "हाडांसाठी": "हड्डियों के लिए है", "वेदनेसाठी": "दर्द के लिए है",
  "दुखण्यासाठी": "दर्द के लिए है", "चक्कर येण्यासाठी": "चक्कर के लिए है", "पोटासाठी, ॲसिडिटीसाठी": "पेट और एसिडिटी के लिए है",
  "व्हिटॅमिन डी साठी": "विटामिन डी के लिए है", "नसांसाठी जीवनसत्त्व": "नसों के लिए विटामिन है", "संसर्गासाठी": "इन्फ़ेक्शन के लिए है",
};

const n = (lang, k) => (Number.isInteger(k) && NUM[lang][k]) || (k === 0.5 ? (lang === "en" ? "half" : lang === "hi" ? "आधी" : "अर्धी") : String(k));
// name as printed on the strip; in Marathi/Hindi written in Devanagari so the voice says it right
const brand = (m) => String(m.printedName || m.name || "").replace(/\s+\d+(\.\d+)?\s*(mg|k|K)?$/, "").trim();
let SAYLANG = "mr";
const said = (m) => (SAYLANG !== "en" && m.nameMr ? m.nameMr : brand(m));
const NOM = { mr: { morning: "केशरी", afternoon: "हिरवी", night: "निळी", bedtime: "गडद निळी" }, hi: { morning: "केसरिया", afternoon: "हरी", night: "नीली", bedtime: "गहरी नीली" }, en: { morning: "orange", afternoon: "green", night: "blue", bedtime: "dark blue" } };
const ROMAN = { "आई": "Aai", "बाबा": "Baba", "आजी": "Aaji", "आजोबा": "Ajoba", "पप्पा": "Pappa", "मम्मी": "Mummy", "दादी": "Dadi", "दादा": "Dada", "नानी": "Nani", "माँ": "Maa" };

export const romanName = (x) => ROMAN[x] || x;
export function buildCall({ parent, meds, slot, lang = "mr", caregiver = "Priya" }) {
  const L = MEAL[lang] ? lang : "mr";
  SAYLANG = L;
  const raw = parent.name || "आई";
  const name = L === "en" ? (ROMAN[raw] || raw) : raw;
  const cg = L === "en" ? caregiver : ({ Priya: "प्रिया" }[caregiver] || caregiver);
  const list = medsForSlot(meds, slot);
  const before = list.filter((m) => m.food === "before" && slot !== "bedtime");
  const after = list.filter((m) => !(m.food === "before" && slot !== "bedtime"));
  const col = COLOUR[L][slot];
  const [mBefore, mAfter] = MEAL[L][slot];
  const look = (m) => String((L === "mr" ? m.lookMr : L === "en" ? m.look : "") || "").split(",")[0].trim(); // one look cue only

  // "one Telma, in the silver strip; and one Glycomet"
  const items = (arr, withLook) => {
    const parts = arr.map((m) => {
      const c = look(m);
      const base = `${n(L, m.slots[slot])} ${said(m)}`;
      return withLook && c ? `${base}, ${c}` : base;
    });
    const sep = L === "mr" ? "; आणि " : L === "hi" ? "; और " : "; and ";
    return parts.join(sep);
  };
  const pouchBit = (arr) => {
    if (arr.length > 3 || list.length > 3) {
      return L === "mr" ? `${col} पिशवीतून ${n(L, arr.length)} गोळ्या, प्रत्येक पाकिटातून एक`
        : L === "hi" ? `${col} थैली से ${n(L, arr.length)} गोलियाँ, हर पत्ते से एक`
        : `from the ${col} pouch, ${n(L, arr.length)} tablets, one from each strip`;
    }
    return L === "mr" ? `${col} पिशवीतून: ${items(arr, true)}`
      : L === "hi" ? `${col} थैली से: ${items(arr, false)}`
      : `from the ${col} pouch: ${items(arr, true)}`;
  };

  let what;
  if (before.length && after.length) {
    what = L === "mr" ? `आता ${mBefore}: ${items(before, false)}. ${mAfter}, ${pouchBit(after)}.`
      : L === "hi" ? `अभी ${mBefore}: ${items(before, false)}। ${mAfter}, ${pouchBit(after)}।`
      : `Now, ${mBefore}: ${items(before, false)}. ${cap(mAfter)}, ${pouchBit(after)}.`;
  } else {
    const meal = before.length ? mBefore : mAfter;
    what = L === "mr" ? `${meal}, ${pouchBit(list)}.` : L === "hi" ? `${meal}, ${pouchBit(list)}।` : `${cap(meal)}, ${pouchBit(list)}.`;
  }
  const mealWord = before.length && !after.length ? mBefore : mAfter;

  // confused about which tablet: repeat the medicine line slowly
  // confused: repeat the medicine line slowly, then check
  const repeat = `${what} ${L === "mr" ? "सापडल्या का?" : L === "hi" ? "मिल गईं?" : "Did you find them?"}`;

  const purposeOf = (m) => {
    if (m.purpose === "Ask the doctor") return null;
    if (L === "mr") return m.purposeMr ? `${said(m)} ${m.purposeMr} आहे. डॉक्टरांनी तुमच्यासाठी दिली आहे.` : null;
    if (L === "hi") return PURPOSE_HI[m.purposeMr] ? `${said(m)} ${PURPOSE_HI[m.purposeMr]}। डॉक्टर ने आपके लिए दी है।` : null;
    if (!m.purpose) return null;
    const p = m.purpose.toLowerCase();
    return `${said(m)} ${/^vitamin/.test(p) ? "is a " + p : "is for " + p}. Your doctor gave it to you.`;
  };

  const T = {
    mr: {
      greet: `नमस्कार ${name}, क्वायटकेअरकडून फोन आहे.`,
      greetFollow: `नमस्कार ${name}, पुन्हा मी.`,
      ask: "घेतल्या का?",
      askFollow: `${mealWord}च्या गोळ्या घेतल्या का?`,
      thanks: "छान. धन्यवाद, काळजी घ्या.",
      later: "ठीक आहे, मी अर्ध्या तासाने परत फोन करते.",
      notEaten: "ठीक आहे, जेवणानंतर परत फोन करते.",
      tell: `ठीक आहे, मी ${cg}ला सांगते.`,
      confusedFail: `मी ${cg}ला सांगते, ती तुम्हाला फोन करेल.`,
      help: `ठीक आहे ${name}, मी ${cg}ला लगेच कळवते. जास्त त्रास होत असेल तर एक-शून्य-आठला फोन करा.`,
      purposeUnknown: `ही माहिती माझ्याकडे नाही. मी ${cg}ला सांगते, ती तुम्हाला सांगेल.`,
      medical: `हे डॉक्टरच सांगू शकतील. मी ${cg}ला सांगते.`,
      stop: `ठीक आहे, फोन थांबवते. ${cg}ला सांगते.`,
      sorry: "माफ करा, नीट ऐकू आलं नाही. गोळ्या घेतल्या का?",
      keypad: "घेतल्या असतील तर एक दाबा, नंतर घेणार असाल तर दोन दाबा.",
    },
    hi: {
      greet: `नमस्ते ${name}, क्वायटकेयर से फ़ोन है।`,
      greetFollow: `नमस्ते ${name}, फिर से मैं।`,
      ask: "गोलियाँ ले लीं?",
      askFollow: `${mealWord} वाली गोलियाँ ले लीं?`,
      thanks: "बढ़िया। धन्यवाद, अपना ध्यान रखिए।",
      later: "ठीक है, मैं आधे घंटे में फिर फ़ोन करूँगी।",
      notEaten: "ठीक है, खाने के बाद फिर फ़ोन करूँगी।",
      tell: `ठीक है, मैं ${cg} को बता देती हूँ।`,
      confusedFail: `मैं ${cg} को बताती हूँ, वो आपको फ़ोन करेगी।`,
      help: `ठीक है ${name}, मैं ${cg} को अभी बताती हूँ। ज़्यादा तकलीफ़ हो तो एक-शून्य-आठ पर फ़ोन कीजिए।`,
      purposeUnknown: `यह जानकारी मेरे पास नहीं है। मैं ${cg} को बताती हूँ, वो आपको बताएगी।`,
      medical: `यह डॉक्टर ही बता सकते हैं। मैं ${cg} को बताती हूँ।`,
      stop: `ठीक है, फ़ोन बंद करती हूँ। ${cg} को बताती हूँ।`,
      sorry: "माफ़ कीजिए, ठीक से सुनाई नहीं दिया। गोलियाँ ले लीं?",
      keypad: "ले ली हों तो एक दबाइए, बाद में लेंगे तो दो दबाइए।",
    },
    en: {
      greet: `Namaskar ${name}, a call from Quietcare.`,
      greetFollow: `Namaskar ${name}, me again.`,
      ask: "Have you taken them?",
      askFollow: `Have you taken the ${mealWord} tablets?`,
      thanks: "Good. Thank you, take care.",
      later: "Okay, I'll call back in half an hour.",
      notEaten: "Okay, I'll call after your meal.",
      tell: `Okay, I'll tell ${cg}.`,
      confusedFail: `I'll ask ${cg} to call you.`,
      help: `Okay ${name}, I'm telling ${cg} right now. If it is serious, call one-zero-eight.`,
      purposeUnknown: `I don't have that. I'll ask ${cg} to tell you.`,
      medical: `Only the doctor can say that. I'll tell ${cg}.`,
      stop: `Okay, I'll stop the calls and tell ${cg}.`,
      sorry: "Sorry, I didn't hear that well. Have you taken them?",
      keypad: "Press 1 if taken, 2 if later.",
    },
  }[L];

  const purposes = list.map((m) => ({ m, line: purposeOf(m) }));
  const all = [T.greet, T.greetFollow, what, T.ask, T.askFollow, T.thanks, T.later, T.notEaten, T.tell, T.confusedFail, T.help,
    T.purposeUnknown, T.medical, T.stop, T.sorry, T.keypad, repeat, ...purposes.map((p) => p.line).filter(Boolean)];
  return { ...T, what, repeat, purposes, list, all, lang: L };
}
function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

// What the parent said → meaning (doc 5: "What the parent says, and what happens")
export function intentOf(text = "", list = []) {
  const t = text.toLowerCase().trim();
  if (!t) return "none";
  const has = (re) => re.test(t);
  if (has(/(मदत|बरं वाटत नाही|बरे वाटत नाही|बरं नाही|त्रास होत|दुखत|चक्कर|help|madat|तबीयत|तबियत|ठीक नहीं|मदद|unwell|not well|not feeling well|feel sick|feeling sick)/)) return "help";
  if (has(/(फोन नको|फोन बंद|कॉल बंद|फ़ोन मत|फोन मत|कॉल मत|फ़ोन बंद|stop (the )?call|don't call|no more calls)/)) return "stop";
  if (has(/(सोडू का|बंद करू का|नाही घेतली तर चालेल|छोड़ सकत|छोड़ दूँ|बंद कर दूँ|side effect|साइड इफेक्ट|can i skip|can i stop|skip it)/)) return "medical";
  if (has(/(कशासाठी|कशाची|कसली|किस लिए|किसलिए|किस चीज़|what is it for|what's it for|what is .* for|kashasathi|kis liye)/)) return "purpose";
  if (has(/(संपली|संपल्या|रिकामी|ख़त्म|खत्म|खतम|finished|ran out|run out|empty)/)) return "finished";
  if (has(/(कुठली|कोणती|कळलं नाही|कळले नाही|समजलं नाही|कौन सी|कौनसी|समझ नहीं|which (one|tablet)|didn't understand|don't understand)/)) return "confused";
  if (has(/(जेवलो नाही|जेवले नाही|जेवण नाही|जेवण व्हायचं|नाश्ता नाही|नाश्ता व्हायचा|अजून जेवलो|खाना नहीं|खाया नहीं|नाश्ता नहीं|not eaten|haven't eaten|nahi khaya|nahin khaya)/)) return "not_eaten";
  if (has(/(नंतर|थोड्या वेळाने|थोड्यावेळाने|बाद में|थोड़ी देर|later|in a while|nantar|baad)/)) return "later";
  const neg = has(/(नाही|नही|नहीं|नको|\bno\b|\bnahi\b|\bnahin\b|\bnai\b|not taken|didn't|did not|haven't)/);
  const pos = has(/(घेतल|घेतली|घेतल्या|ले ली|ले लीं|ले लिया|ली है|took|taken)/);
  const named = list.filter((m) => [m.name, m.printedName, m.nameMr].filter(Boolean).some((x) => t.includes(String(x).toLowerCase().split(" ")[0])));
  if (neg && pos && named.length >= 2) return "partial";
  if (neg && pos && named.length === 1 && /(,|पण|लेकिन|but|आणि|और|and)/.test(t)) return "partial";
  if (has(/(आईने|बाबांनी|पप्पांनी|माँ ने|मम्मी ने|पापा ने|she took|he took|she has taken|he has taken)/) && !neg) return "taken_family";
  if (neg) return "no";
  if (pos || has(/(^|\s)(हो|होय|हां|हाँ|हा|हं|yes|yeah|ho|haan|done)(\s|$|[.,!।])/)) return "taken";
  return "unclear";
}
export function namedIn(text = "", list = []) {
  const t = text.toLowerCase();
  return list.find((m) => [m.name, m.printedName, m.nameMr].filter(Boolean).some((x) => t.includes(String(x).toLowerCase().split(" ")[0])));
}
