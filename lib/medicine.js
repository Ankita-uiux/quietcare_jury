// Shared medicine + schedule logic (no AI). Used by client and server.

export const SLOTS = ["morning", "afternoon", "night", "bedtime"];

export const SLOT = {
  morning:   { en: "Morning",   meal: "breakfast", after: "After breakfast", before: "Before breakfast", with: "With breakfast", mr: "सकाळी",   mrMeal: "नाश्त्यानंतर", mrBefore: "नाश्त्याआधी", colour: "var(--morning)",   tint: "var(--morning-t)" },
  afternoon: { en: "Afternoon", meal: "lunch",     after: "After lunch",     before: "Before lunch",     with: "With lunch",     mr: "दुपारी",   mrMeal: "जेवणानंतर",   mrBefore: "जेवणाआधी",   colour: "var(--afternoon)", tint: "var(--afternoon-t)" },
  night:     { en: "Night",     meal: "dinner",    after: "After dinner",    before: "Before dinner",    with: "With dinner",    mr: "रात्री",   mrMeal: "जेवणानंतर",   mrBefore: "जेवणाआधी",   colour: "var(--night)",     tint: "var(--night-t)" },
  bedtime:   { en: "Bedtime",   meal: "bedtime",   after: "At bedtime",      before: "At bedtime",       with: "At bedtime",     mr: "झोपताना", mrMeal: "झोपण्यापूर्वी", mrBefore: "झोपण्यापूर्वी", colour: "var(--bedtime)",   tint: "var(--bedtime-t)" },
};

export function mealLabel(slot, food) {
  const s = SLOT[slot];
  if (slot === "bedtime") return s.after;
  if (food === "before") return s.before;
  if (food === "with") return s.with;
  return s.after;
}

export function slotsOf(med) {
  return SLOTS.filter((s) => (med.slots?.[s] || 0) > 0);
}

export function dosesPerDay(med) {
  return SLOTS.reduce((n, s) => n + (Number(med.slots?.[s]) || 0), 0);
}

export function patternText(med) {
  const parts = slotsOf(med).map((s) => `${med.slots[s]} ${mealLabel(s, med.food).toLowerCase()}`);
  if (med.sos) return med.sosNote || "Only when needed";
  return parts.join(", ") || "Timing not set";
}

// Medicines due in one slot
export function medsForSlot(meds, slot) {
  return meds.filter((m) => !m.sos && (m.slots?.[slot] || 0) > 0);
}

// Days left for a medicine given stock
export function daysLeft(med) {
  const per = dosesPerDay(med);
  if (!per || med.stock == null) return null;
  return Math.floor(med.stock / per);
}

export function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function niceDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

// Call time = meal time + 15 min (after food) or − 15 min (before food)
export function callTime(parent, slot, meds) {
  const t = parent.meals?.[SLOT[slot].meal];
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  const before = medsForSlot(meds, slot).some((x) => x.food === "before");
  const mins = h * 60 + m + (slot === "bedtime" ? 0 : before ? -15 : 15);
  const hh = Math.floor(((mins + 1440) % 1440) / 60), mm = (mins + 1440) % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function fmtTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ap = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}

// Pouch plan: how many days we can pack (limited by the medicine that runs out first, max 14)
export function pouchPlan(meds) {
  const daily = meds.filter((m) => !m.sos && dosesPerDay(m) > 0);
  const limits = daily.map((m) => daysLeft(m)).filter((d) => d != null);
  const days = Math.max(0, Math.min(14, ...(limits.length ? limits : [14])));
  const slots = SLOTS.filter((s) => medsForSlot(daily, s).length);
  return {
    days,
    slots: slots.map((s) => ({
      slot: s,
      items: medsForSlot(daily, s).map((m) => ({ id: m.id, name: m.name, count: m.slots[s], total: m.slots[s] * days, look: m.look })),
    })),
    sos: meds.filter((m) => m.sos),
  };
}

// The call script for one slot — short, as designed: greet, one question.
const POUCH = {
  mr: { morning: "सकाळच्या", afternoon: "दुपारच्या", night: "रात्रीच्या", bedtime: "झोपतानाच्या" },
  hi: { morning: "सुबह की", afternoon: "दोपहर की", night: "रात की", bedtime: "सोने से पहले की" },
  en: { morning: "morning", afternoon: "afternoon", night: "night", bedtime: "bedtime" },
};
export function callScript(parent, meds, slot, lang = parent.language || "mr") {
  const name = parent.name || (lang === "en" ? "Aai" : "आई");
  const p = (POUCH[lang] || POUCH.mr)[slot];
  if (lang === "hi") return {
    greet: `नमस्ते ${name}, क्वायटकेयर से फ़ोन है।`,
    ask: `${p} थैली वाली गोलियाँ ले लीं?`,
    thanks: "धन्यवाद, अपना ध्यान रखिए।",
    later: "ठीक है, आधे घंटे में फिर फ़ोन करूँगी।",
    notEaten: "ठीक है, खाना खाने के बाद फिर फ़ोन करूँगी।",
    help: "मैं अभी आपके घरवालों को बताती हूँ। ज़रूरत हो तो 108 पर फ़ोन करें।",
    no: "ठीक है। मैं घरवालों को बता देती हूँ।",
    again: "माफ़ कीजिए, फिर से बताइए। ले ली हों तो हाँ बोलिए।",
    purposeFallback: "डॉक्टर की दी हुई दवाइयाँ हैं।",
  };
  if (lang === "en") return {
    greet: `Namaskar ${name}, a call from Quietcare.`,
    ask: `Have you taken the tablets from the ${p} pouch?`,
    thanks: "Thank you, take care.",
    later: "Okay, I will call again in half an hour.",
    notEaten: "Okay, I will call after your meal.",
    help: "I am telling your family right now. If needed, call 108.",
    no: "Okay. I will let your family know.",
    again: "Sorry, please say that again. Say yes if you have taken them.",
    purposeFallback: "These are the medicines your doctor gave.",
  };
  return {
    greet: `नमस्कार ${name}, क्वायटकेअरकडून फोन आहे.`,
    ask: `${p} पिशवीतल्या गोळ्या घेतल्या का?`,
    thanks: "धन्यवाद, काळजी घ्या.",
    later: "ठीक आहे, अर्ध्या तासाने परत फोन करते.",
    notEaten: "ठीक आहे, जेवल्यानंतर परत फोन करते.",
    help: "मी लगेच तुमच्या घरच्यांना कळवते. गरज असल्यास 108 ला फोन करा.",
    no: "ठीक आहे. मी घरच्यांना कळवते.",
    again: "माफ करा, पुन्हा सांगा. घेतल्या असतील तर हो म्हणा.",
    purposeFallback: "डॉक्टरांनी दिलेली औषधे आहेत.",
  };
}

// Understand a spoken reply (Marathi / Hindi / English, romanised too)
export function intentOf(text = "") {
  const t = text.toLowerCase().trim();
  if (!t) return "none";
  if (/(मदत|बरं वाटत नाही|बरे वाटत नाही|help|madat|ambulance|दुखत)/.test(t)) return "help";
  if (/(कशासाठी|कशाची|kashasathi|what is it for|kis liye|किसलिए)/.test(t)) return "purpose";
  if (/(जेवलो नाही|जेवले नाही|जेवण नाही|नाश्ता नाही|अजून नाही|not eaten|nahi khaya|nahin khaya|खाना नहीं)/.test(t)) return "not_eaten";
  if (/(नंतर|थोड्या वेळाने|later|baad|बाद में|nantar)/.test(t)) return "later";
  if (/(नाही|नही|नहीं|नको|\bno\b|\bnahi\b|\bnahin\b|\bnai\b|nahi |not taken|didn't|did not)/.test(t)) return "no";
  if (/(हो|होय|घेतल|हां|हाँ|ले ली|yes|ho|haan|ghetl|taken|done)/.test(t)) return "taken";
  return "unclear";
}
