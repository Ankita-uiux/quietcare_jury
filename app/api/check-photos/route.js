import { askGemini } from "@/lib/gemini";
export const maxDuration = 60;
const PROMPT = `You are given photos numbered from 0. For each, say what it is:
"prescription" = a doctor's prescription (handwritten or printed, with medicines and doses),
"medicines" = medicine strips, boxes or bottles,
"both" = both in one frame,
"other" = anything else (order screenshot, bill, receipt, chat, selfie, random object).
Also give a 2-5 word description of what it actually shows.
Return ONLY JSON: {"photos":[{"index":0,"kind":"prescription","what":"handwritten prescription"}]}`;
export async function POST(req) {
  try {
    const { images } = await req.json();
    if (process.env.QC_FAKE_AI === "1") return Response.json({ photos: images.map((_, i) => ({ index: i, kind: i ? "medicines" : "prescription", what: "" })) });
    const { data } = await askGemini({ prompt: PROMPT, images, maxTokens: 600 });
    return Response.json({ photos: data.photos || [] });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 500 });
  }
}
