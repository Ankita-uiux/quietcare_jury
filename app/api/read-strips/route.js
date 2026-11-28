import { askGemini, STRIPS_PROMPT } from "@/lib/gemini";

export const maxDuration = 300;

export async function POST(req) {
  try {
    const { images, names } = await req.json();
    if (!images?.length) return Response.json({ error: "No photo received." }, { status: 400 });
    const { model, data } = await askGemini({ prompt: STRIPS_PROMPT(names || []), images });
    return Response.json({ model, items: data.items || [] });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 500 });
  }
}
