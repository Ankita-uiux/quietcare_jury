// Temporary tool: Gemini image model composes a photo from reference images.
export const maxDuration = 300;
const MODELS = ["gemini-3.1-flash-image-preview", "gemini-3-pro-image-preview", "gemini-2.5-flash-image", "gemini-2.5-flash-image-preview"];
export async function POST(req) {
  if (req.headers.get("x-qc-tool") !== "compose-7731") return new Response("no", { status: 403 });
  const { prompt, images } = await req.json();
  const key = process.env.GEMINI_API_KEY; const errs = [];
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(200000), headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, ...images.map((d) => ({ inline_data: { mime_type: "image/jpeg", data: d } }))] }], generationConfig: { responseModalities: ["IMAGE", "TEXT"], imageConfig: { aspectRatio: "3:4" } } }),
      });
      if (!r.ok) { errs.push(model + " " + r.status + " " + (await r.text()).slice(0, 200)); continue; }
      const j = await r.json();
      const p = j?.candidates?.[0]?.content?.parts?.find((x) => x.inlineData || x.inline_data);
      const d = p?.inlineData || p?.inline_data;
      if (!d) { errs.push(model + " no image"); continue; }
      return Response.json({ model, mime: d.mimeType || d.mime_type, data: d.data });
    } catch (e) { errs.push(model + " " + e.message); }
  }
  return Response.json({ errs }, { status: 502 });
}
