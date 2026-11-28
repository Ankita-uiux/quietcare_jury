// Server-only: calls Google Gemini. The key lives in the GEMINI_API_KEY environment variable, never in the app.

const DEFAULT_MODELS = ["gemini-3-pro-preview", "gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.0-flash"];

export async function askGemini({ prompt, images = [], maxTokens = 8192 }) {
  if (process.env.QC_FAKE_AI === "1") return { model: "fake", data: prompt.startsWith("This photo shows") ? FAKE.strips : FAKE.prescription };
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set on the server.");
  const models = (process.env.GEMINI_MODELS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const list = models.length ? models : DEFAULT_MODELS;

  const parts = [{ text: prompt }, ...images.map((im) => ({ inline_data: { mime_type: im.mime || "image/jpeg", data: im.data } }))];
  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: { response_mime_type: "application/json", temperature: 0, max_output_tokens: maxTokens },
  };

  let lastErr = null;
  for (const model of list) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const t = await res.text();
        lastErr = new Error(`${model}: ${res.status} ${t.slice(0, 200)}`);
        continue; // try the next model (not found, quota, overloaded)
      }
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      const data = parseJson(text);
      if (!data) { lastErr = new Error(`${model}: could not parse answer`); continue; }
      return { model, data };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("No Gemini model answered.");
}

function parseJson(text) {
  try { return JSON.parse(text); } catch {}
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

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

Give "box": the medicine's line on the page as [ymin, xmin, ymax, xmax] in 0-1000 image coordinates.

Return ONLY JSON:
{
 "doctor": "", "clinic": "", "date": "", "patient": "",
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
  prescription: { doctor: "Dr. Vishal Joshi", clinic: "VSN Orthoplus Clinic", date: "21 Nov 2026", patient: "Meena Deshpande", medicines: [
    { name: "Telma 40", nameMr: "टेल्मा", generic: "telmisartan", strength: "40 mg", slots: { morning: 1, afternoon: 0, night: 0, bedtime: 0 }, food: "after", days: 30, purpose: "Blood pressure", purposeMr: "रक्तदाबासाठी", box: [300, 80, 360, 700], confidence: 0.95, unclear: null },
    { name: "Glycomet 500", nameMr: "ग्लायकोमेट", generic: "metformin", strength: "500 mg", slots: { morning: 1, afternoon: 0, night: 1, bedtime: 0 }, food: "after", days: 30, purpose: "Blood sugar", purposeMr: "साखरेसाठी", box: [370, 80, 430, 750], confidence: 0.7, unclear: { field: "night dose", question: "When is the night Glycomet?", options: ["1 after dinner", "1 before dinner", "No night dose"], weRead: "We read 1 after dinner; the last mark is smudged." } },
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
