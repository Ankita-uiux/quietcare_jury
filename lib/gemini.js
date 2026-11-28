// Server-only: calls Google Gemini. The key lives in the GEMINI_API_KEY environment variable, never in the app.

let cached = null;
let good = null;
const bad = new Set();
// Ask Google which models this key can use; prefer the newest Pro, then Flash.
async function availableModels(key) {
  if (cached) return cached;
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } });
    const j = await r.json();
    const names = (j.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => m.name.replace("models/", ""))
      .filter((n) => /^gemini-\d/.test(n) && !/(tts|image|audio|live|embedding|thinking-exp|computer|robotics|native|customtools|nano)/.test(n));
    const ver = (n) => parseFloat((n.match(/gemini-(\d+(\.\d+)?)/) || [])[1] || 0);
    const tier = (n) => (/pro/.test(n) ? 3 : /flash-lite/.test(n) ? 1 : /flash/.test(n) ? 2 : 0);
    const stable = (n) => (/preview|exp/.test(n) ? 0 : 1);
    names.sort((a, b) => tier(b) - tier(a) || ver(b) - ver(a) || stable(b) - stable(a));
    cached = names.slice(0, 10);
  } catch { cached = []; }
  return cached;
}

export async function askGemini({ prompt, images = [], maxTokens = 8192 }) {
  if (process.env.QC_FAKE_AI === "1") return { model: "fake", data: prompt.includes("STEP 1") ? { photos: images.map((_, i) => ({ index: i, kind: i === 0 ? "prescription" : "medicines", rotation: i === 0 ? FAKE.prescription.rotation : 0 })), ...FAKE.prescription, medicines: FAKE.prescription.medicines.map((m) => ({ ...m, photo: 0 })), strips: images.length > 1 ? FAKE.strips.items.map((x) => ({ ...x, photo: 1 })) : [] } : prompt.startsWith("This photo shows") ? FAKE.strips : FAKE.prescription };
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set on the server.");
  const pinned = (process.env.GEMINI_MODELS || "").split(",").map((s) => s.trim()).filter(Boolean);
  let list = pinned.length ? pinned : await availableModels(key);
  list = [...(good ? [good] : []), ...list.filter((m) => m !== good && !bad.has(m))];
  if (!list.length) throw new Error("This Gemini key can't see any models. Check the key in Vercel settings.");
  const errors = [];

  const parts = [{ text: prompt }, ...images.map((im) => ({ inline_data: { mime_type: im.mime || "image/jpeg", data: im.data } }))];
  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: { response_mime_type: "application/json", temperature: 0, max_output_tokens: maxTokens },
  };

  for (const model of list) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(110000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const t = await res.text();
        errors.push(`${model}: ${res.status}`);
        if (res.status === 404 || (res.status === 429 && /limit: 0|quota/i.test(t))) bad.add(model);
        continue; // try the next model (not found, quota, overloaded)
      }
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      const data = parseJson(text);
      if (!data) { errors.push(`${model}: unreadable answer`); continue; }
      good = model;
      return { model, data };
    } catch (e) {
      errors.push(`${model}: ${e.message}`);
    }
  }
  throw new Error("Could not read it right now. " + errors.join(" | "));
}

function parseJson(text) {
  try { return JSON.parse(text); } catch {}
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

export const PRESCRIPTION_RULES = `HANDWRITING RULES
- Watch look-alike pairs: io/ri, ma/na, x/s, p/b, z/s, rn/m, cl/d, 1/7, 0/6.
- Match names against Indian brand names you know (e.g. Telma, Glycomet, Ecosprin, Atorva, Dolo, Pan, Razo, Thyronorm, Amlong). Keep suffixes exactly: MR, DP, SP, D, MNT, SR, XL, CR, Forte, 40, 500, 650.
- Dosage patterns like 1-0-1, 1-1-1, 0-0-1 mean morning-afternoon-night counts. ½ means 0.5.
- "OD" = once a day (morning unless written otherwise), "BD" = morning + night, "TDS" = morning + afternoon + night, "HS" = bedtime, "SOS" = only when needed.
- Food: "p.c./after food/a.f." = after; "a.c./before food/empty stomach/b.b.f." = before; "with food" = with. If unclear default to after.
- Duration like "x 5 days", "1 month" (=30), "continue" (=30).

NEVER GUESS SILENTLY. If any part of a line is smudged, ambiguous or missing (name, strength, count, timing, food, days), keep your best reading AND add an "unclear" object asking the caregiver one short question with 2-4 likely answers.

Also give, for each medicine, a plain purpose a family member understands (English, 2-4 words, e.g. "Blood pressure") and the same in simple spoken Marathi (e.g. "रक्तदाबासाठी"), plus the brand name written in Devanagari for a Marathi voice to read (e.g. Telma -> "टेल्मा").

ORIENTATION: the photo may be sideways or upside down. Give "rotation": how many degrees the image must be rotated CLOCKWISE so the writing reads upright (0, 90, 180 or 270).
BOX: for each medicine give "box" = the whole handwritten line for that medicine (from the medicine name through its dose/timing marks on the same row), as [ymin, xmin, ymax, xmax] in 0-1000 coordinates of the image EXACTLY AS GIVEN (not rotated). Make it tight around that one line only.

`;

export const PRESCRIPTION_PROMPT = `
You are an expert Indian clinical pharmacist reading a doctor's prescription photo (often handwritten). Read every medicine line with character-level care.

HANDWRITING RULES
- Watch look-alike pairs: io/ri, ma/na, x/s, p/b, z/s, rn/m, cl/d, 1/7, 0/6.
- Match names against Indian brand names you know (e.g. Telma, Glycomet, Ecosprin, Atorva, Dolo, Pan, Razo, Thyronorm, Amlong). Keep suffixes exactly: MR, DP, SP, D, MNT, SR, XL, CR, Forte, 40, 500, 650.
- Dosage patterns like 1-0-1, 1-1-1, 0-0-1 mean morning-afternoon-night counts. ½ means 0.5.
- "OD" = once a day (morning unless written otherwise), "BD" = morning + night, "TDS" = morning + afternoon + night, "HS" = bedtime, "SOS" = only when needed.
- Food: "p.c./after food/a.f." = after; "a.c./before food/empty stomach/b.b.f." = before; "with food" = with. If unclear default to after.
- Duration like "x 5 days", "1 month" (=30), "continue" (=30).

NEVER GUESS SILENTLY. If any part of a line is smudged, ambiguous or missing (name, strength, count, timing, food, days), keep your best reading AND add an "unclear" object asking the caregiver one short question with 2-4 likely answers.

Also give, for each medicine, a plain purpose a family member understands (English, 2-4 words, e.g. "Blood pressure") and the same in simple spoken Marathi (e.g. "रक्तदाबासाठी"), plus the brand name written in Devanagari for a Marathi voice to read (e.g. Telma -> "टेल्मा").

ORIENTATION: the photo may be sideways or upside down. Give "rotation": how many degrees the image must be rotated CLOCKWISE so the writing reads upright (0, 90, 180 or 270).
BOX: for each medicine give "box" = the whole handwritten line for that medicine (from the medicine name through its dose/timing marks on the same row), as [ymin, xmin, ymax, xmax] in 0-1000 coordinates of the image EXACTLY AS GIVEN (not rotated). Make it tight around that one line only.

Return ONLY JSON:
{
 "rotation": 0, "doctor": "", "clinic": "", "date": "", "patient": "",
 "medicines": [
  {
   "name": "Brand as written, e.g. Telma 40",
   "nameMr": "टेल्मा",
   "generic": "telmisartan",
   "strength": "40 mg",
   "form": "tablet | capsule | syrup | drops | inhaler | injection | other",
   "slots": { "morning": 1, "afternoon": 0, "night": 0, "bedtime": 0 },
   "food": "after | before | with",
   "days": 30,
   "sos": false,
   "sosNote": "",
   "purpose": "Blood pressure",
   "purposeMr": "रक्तदाबासाठी",
   "rawText": "exact text of the line",
   "box": [0,0,0,0],
   "confidence": 0.0,
   "unclear": null | { "field": "night dose", "question": "When is the night Glycomet?", "options": ["1 after dinner","1 before dinner","No night dose"], "weRead": "We read 1 after dinner; the last mark is smudged." }
  }
 ]
}`.trim();

export const STRIPS_PROMPT = (names) => `
This photo shows medicine strips / boxes / bottles laid on a table in an Indian home.
For every distinct medicine you can see, return what is printed on it and how many tablets look left.
The family's prescription lists: ${names.join(", ")}. Match each item to one of these names if it is the same medicine (same brand OR same generic + strength). Different brand, same generic = still a match, mark "substitute": true.
Also describe how it looks so an elder can find it: e.g. "silver strip, small white round tablet", and the same in simple Marathi ("चांदीच्या पाकिटातली, छोटी पांढरी गोळी").
Return ONLY JSON:
{ "items": [ { "printedName": "", "strength": "", "matches": "name from the list or null", "substitute": false, "tabletsLeft": 0, "look": "", "lookMr": "", "box": [ymin,xmin,ymax,xmax] } ] }`.trim();

// TEST ONLY: when QC_FAKE_AI=1, return a realistic answer so the flow can be checked without a key.
export const FAKE = {
  prescription: { rotation: 270, doctor: "Dr. Vishal Joshi", clinic: "VSN Orthoplus Clinic", date: "21 Nov 2026", patient: "Meena Deshpande", medicines: [
    { name: "Telma 40", nameMr: "टेल्मा", generic: "telmisartan", strength: "40 mg", slots: { morning: 1, afternoon: 0, night: 0, bedtime: 0 }, food: "after", days: 30, purpose: "Blood pressure", purposeMr: "रक्तदाबासाठी", box: [300, 80, 360, 700], confidence: 0.95, unclear: null },
    { name: "Glycomet 500", nameMr: "ग्लायकोमेट", generic: "metformin", strength: "500 mg", slots: { morning: 1, afternoon: 0, night: 1, bedtime: 0 }, food: "after", days: 30, purpose: "Blood sugar", purposeMr: "साखरेसाठी", box: [120, 690, 700, 740], confidence: 0.7, unclear: { field: "night dose", question: "When is the night Glycomet?", options: ["1 after dinner", "1 before dinner", "No night dose"], weRead: "We read 1 after dinner; the last mark is smudged." } },
    { name: "Ecosprin 75", nameMr: "इकोस्प्रिन", generic: "aspirin", strength: "75 mg", slots: { morning: 0, afternoon: 1, night: 0, bedtime: 0 }, food: "after", days: 30, purpose: "Heart, thins blood", purposeMr: "हृदयासाठी", box: [440, 80, 500, 700], confidence: 0.93, unclear: null },
    { name: "Atorva 10", nameMr: "अटोर्वा", generic: "atorvastatin", strength: "10 mg", slots: { morning: 0, afternoon: 0, night: 0, bedtime: 1 }, food: "after", days: 30, purpose: "Cholesterol", purposeMr: "कोलेस्टेरॉलसाठी", box: [510, 80, 570, 680], confidence: 0.9, unclear: null },
  ] },
  strips: { items: [
    { printedName: "Telma 40", matches: "Telma 40", tabletsLeft: 28, look: "silver strip, white oval", lookMr: "चांदीचे पाकीट", box: [40, 520, 270, 930] },
    { printedName: "Glycomet 500", matches: "Glycomet 500", tabletsLeft: 52, look: "white round", lookMr: "पांढरी गोळी", box: [30, 40, 300, 420] },
    { printedName: "Ecosprin 75", matches: "Ecosprin 75", tabletsLeft: 30, look: "small white", lookMr: "छोटी पांढरी", box: [670, 740, 990, 940] },
    { printedName: "Lipvas 20", matches: "Atorva 10", substitute: true, tabletsLeft: 14, look: "blue box strip", lookMr: "निळे पाकीट", box: [320, 80, 400, 450] },
  ] },
};


// One call for all photos: prescription page(s) and/or medicine strips, in any order.
export const PHOTOS_PROMPT = `
You are given some photos numbered from 0, in the order listed. Each photo is a doctor's prescription page, a photo of medicine strips/boxes/bottles on a table, or BOTH in one frame.

STEP 1 — For every photo say what it is ("prescription", "medicines", "both", "other") and "rotation": degrees to rotate it CLOCKWISE so writing reads upright (0, 90, 180, 270).

STEP 2 — Read the prescription(s) exactly like an expert Indian clinical pharmacist:
${PRESCRIPTION_RULES}

STEP 3 — From the medicine photos, list every distinct strip/box/bottle: printed name, strength, tablets that look left, how it looks for an elder ("silver strip, white round") and the same in simple Marathi. Match each to a prescription medicine if it is the same medicine (same brand, or same generic + strength = "substitute": true).

Boxes are [ymin, xmin, ymax, xmax] in 0-1000 coordinates of THAT photo exactly as given (not rotated). For medicines give the whole handwritten line (name through dose marks). For strips give the whole strip.

Return ONLY JSON:
{
 "photos": [ { "index": 0, "kind": "prescription", "rotation": 0 } ],
 "doctor": "", "clinic": "", "date": "", "patient": "",
 "medicines": [ { "name": "", "nameMr": "", "generic": "", "strength": "", "form": "tablet", "slots": { "morning": 0, "afternoon": 0, "night": 0, "bedtime": 0 }, "food": "after", "days": 30, "sos": false, "sosNote": "", "purpose": "", "purposeMr": "", "rawText": "", "photo": 0, "box": [0,0,0,0], "confidence": 0.0, "unclear": null } ],
 "strips": [ { "printedName": "", "strength": "", "matches": "exact name from medicines or null", "substitute": false, "tabletsLeft": 0, "look": "", "lookMr": "", "photo": 1, "box": [0,0,0,0] } ]
}`;
