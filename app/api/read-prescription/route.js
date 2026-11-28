import { askGemini, PRESCRIPTION_PROMPT } from "@/lib/gemini";

export const maxDuration = 300;

export async function POST(req) {
  try {
    const { images } = await req.json(); // [{ data: base64, mime }]
    if (!images?.length) return Response.json({ error: "No photo received." }, { status: 400 });
    const { model, data } = await askGemini({ prompt: PRESCRIPTION_PROMPT, images });
    const meds = (data.medicines || []).map((m, i) => ({
      id: "m" + (i + 1) + "_" + Math.random().toString(36).slice(2, 6),
      name: (m.name || "").trim(),
      nameMr: m.nameMr || "",
      generic: m.generic || "",
      strength: m.strength || "",
      form: m.form || "tablet",
      slots: { morning: +m.slots?.morning || 0, afternoon: +m.slots?.afternoon || 0, night: +m.slots?.night || 0, bedtime: +m.slots?.bedtime || 0 },
      food: ["after", "before", "with"].includes(m.food) ? m.food : "after",
      days: +m.days || 30,
      sos: !!m.sos,
      sosNote: m.sosNote || "",
      purpose: m.purpose || "",
      purposeMr: m.purposeMr || "",
      rawText: m.rawText || "",
      box: Array.isArray(m.box) && m.box.length === 4 ? m.box : null,
      confidence: typeof m.confidence === "number" ? m.confidence : null,
      unclear: m.unclear && m.unclear.question ? m.unclear : null,
      confirmed: false,
      source: "ai",
    }));
    return Response.json({ model, rotation: [0, 90, 180, 270].includes(+data.rotation) ? +data.rotation : 0, doctor: data.doctor || "", clinic: data.clinic || "", date: data.date || "", patient: data.patient || "", meds });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 500 });
  }
}
