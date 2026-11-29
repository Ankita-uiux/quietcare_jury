// Natural Marathi / Hindi voice via Gemini TTS. Returns a WAV file.
export const maxDuration = 60;
const MODELS = ["gemini-2.5-flash-preview-tts", "gemini-2.5-flash-tts", "gemini-2.5-pro-preview-tts"];
const LANG = { mr: "Marathi", hi: "Hindi", en: "Indian English" };
const cache = new Map();

function wav(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export async function GET(req) {
  const u = new URL(req.url);
  const text = (u.searchParams.get("t") || "").slice(0, 400);
  const lang = u.searchParams.get("lang") || "mr";
  const key = process.env.GEMINI_API_KEY;
  if (!text || !key) return new Response("no", { status: 400 });
  const ck = lang + "|" + text;
  if (cache.has(ck)) return new Response(cache.get(ck), { headers: { "Content-Type": "audio/wav", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
  const prompt = `Say this in ${LANG[lang] || "Marathi"}, warmly and slowly, like a kind young woman calling an elderly parent. Native pronunciation. Read exactly:\n${text}`;
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(40000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } }),
      });
      if (!r.ok) continue;
      const j = await r.json();
      const part = j?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
      const d = part?.inlineData || part?.inline_data;
      if (!d?.data) continue;
      const rate = +(/rate=(\d+)/.exec(d.mimeType || d.mime_type || "")?.[1] || 24000);
      const out = wav(Buffer.from(d.data, "base64"), rate);
      cache.set(ck, out);
      return new Response(out, { headers: { "Content-Type": "audio/wav", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
    } catch {}
  }
  return new Response("tts failed", { status: 502 });
}
