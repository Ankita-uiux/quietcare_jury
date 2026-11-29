// Call voice: Google's native Marathi / Hindi / Indian-English voice (the same one Google Translate uses).
// One provider only, so a call never mixes two voices. Returns MP3; cached on the CDN.
export const maxDuration = 60;
const TL = { mr: "mr", hi: "hi", en: "en-IN" };

function chunks(text, max = 180) {
  const parts = text.split(/(?<=[.,;:?!।])\s+/); const out = []; let cur = "";
  for (const p of parts) { if ((cur + " " + p).trim().length > max && cur) { out.push(cur.trim()); cur = p; } else cur = (cur + " " + p).trim(); }
  if (cur) out.push(cur); return out;
}

export async function GET(req) {
  const u = new URL(req.url);
  const text = (u.searchParams.get("t") || "").slice(0, 600);
  const lang = u.searchParams.get("lang") || "mr";
  if (!text) return new Response("no", { status: 400 });
  try {
    const bufs = [];
    for (const c of chunks(text)) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${TL[lang] || "mr"}&q=${encodeURIComponent(c)}`;
      const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Referer: "https://translate.google.com/" }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error("tts " + r.status);
      bufs.push(Buffer.from(await r.arrayBuffer()));
    }
    return new Response(Buffer.concat(bufs), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
  } catch (e) {
    return new Response(String(e.message || e), { status: 502 });
  }
}
