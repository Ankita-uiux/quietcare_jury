import { askGemini, PHOTOS_PROMPT } from "@/lib/gemini";
export const maxDuration = 300;

export async function POST(req) {
  try {
    const { images } = await req.json();
    if (!images?.length) return Response.json({ error: "No photo received." }, { status: 400 });
    const { model, data } = await askGemini({ prompt: PHOTOS_PROMPT, images, maxTokens: 12000 });
    const photos = (data.photos || []).map((p) => ({ index: +p.index || 0, kind: p.kind || "other", rotation: [0, 90, 180, 270].includes(+p.rotation) ? +p.rotation : 0 }));
    const strips = data.strips || [];
    const norm = (t = "") => t.toLowerCase().replace(/^(tab|cap|syp)\.?\s+/, "").replace(/[^a-z0-9]/g, "");
    const meds = (data.medicines || []).map((m, i) => {
      const hit = strips.find((x) => x.matches && norm(x.matches) === norm(m.name));
      return {
        id: "m" + (i + 1) + "_" + Math.random().toString(36).slice(2, 6),
        name: (m.name || "").trim(), nameMr: m.nameMr || "", generic: m.generic || "", strength: m.strength || "", form: m.form || "tablet",
        slots: { morning: +m.slots?.morning || 0, afternoon: +m.slots?.afternoon || 0, night: +m.slots?.night || 0, bedtime: +m.slots?.bedtime || 0 },
        food: ["after", "before", "with"].includes(m.food) ? m.food : "after", days: +m.days || 30, sos: !!m.sos, sosNote: m.sosNote || "",
        purpose: m.purpose || "", purposeMr: m.purposeMr || "", rawText: m.rawText || "",
        img: Number.isFinite(+m.photo) ? +m.photo : 0, box: Array.isArray(m.box) && m.box.length === 4 ? m.box : null,
        unclear: m.unclear && m.unclear.question ? m.unclear : null, confirmed: false, source: "ai",
        stock: hit && Number.isFinite(+hit.tabletsLeft) ? +hit.tabletsLeft : null, look: hit?.look || "", lookMr: hit?.lookMr || "",
        printedName: hit?.printedName || "", substitute: !!hit?.substitute, stripImg: hit ? +hit.photo : null, stripBox: hit?.box || null,
      };
    });
    const extras = strips.filter((x) => !x.matches).map((x) => x.printedName);
    return Response.json({ model, photos, doctor: data.doctor || "", clinic: data.clinic || "", date: data.date || "", patient: data.patient || "", meds, extras });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 500 });
  }
}
