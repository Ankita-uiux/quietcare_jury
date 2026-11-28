import { twilio, twilioReady } from "@/lib/twilio";
import { callScript } from "@/lib/medicine";

// Starts a REAL phone call to the parent. The script travels in the URL so no database is needed.
export async function POST(req) {
  if (!twilioReady()) return Response.json({ error: "Real calling is not set up yet (Twilio keys missing). Use the in-app call." }, { status: 400 });
  const { to, slot, parent, meds } = await req.json();
  const sc = callScript(parent, meds, slot);
  const lang = parent.language === "en" ? "en-IN" : parent.language === "hi" ? "hi-IN" : "mr-IN";
  const base = process.env.PUBLIC_URL || new URL(req.url).origin;
  const q = new URLSearchParams({ g: sc.greet, w: sc.what, a: sc.ask, t: sc.thanks, l: sc.later, h: sc.help, n: sc.notEaten, lang, slot, name: parent.name || "" });
  try {
    const call = await twilio("Calls", { To: to.replace(/[^\d+]/g, ""), From: process.env.TWILIO_FROM, Url: `${base}/api/voice?${q}`, Method: "POST" });
    return Response.json({ ok: true, sid: call.sid });
  } catch (e) { return Response.json({ error: String(e.message) }, { status: 500 }); }
}
