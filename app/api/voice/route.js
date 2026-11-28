import { esc } from "@/lib/twilio";
import { intentOf } from "@/lib/medicine";

// Twilio asks this URL what to say. Step 1: speak script + listen. Step 2 (?step=r): understand reply.
export async function POST(req) {
  const url = new URL(req.url);
  const p = Object.fromEntries(url.searchParams);
  const form = await req.formData().catch(() => null);
  const lang = p.lang || "mr-IN";
  const voice = `language="${lang}"`;
  const xml = (inner) => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`, { headers: { "Content-Type": "text/xml" } });

  if (p.step !== "r") {
    const next = new URL(url); next.searchParams.set("step", "r");
    return xml(`<Gather input="speech dtmf" numDigits="1" language="${lang}" speechTimeout="auto" timeout="7" action="${esc(next.toString())}" method="POST">
<Say ${voice}>${esc(p.g)}</Say><Pause length="1"/><Say ${voice}>${esc(p.w)}</Say><Say ${voice}>${esc(p.a)}</Say></Gather>
<Say ${voice}>${esc(p.l)}</Say>`);
  }
  const said = form?.get("SpeechResult") || "";
  const digit = form?.get("Digits") || "";
  const intent = digit === "1" ? "taken" : digit === "2" ? "later" : intentOf(said);
  const reply = { taken: p.t, later: p.l, not_eaten: p.n, help: p.h }[intent] || p.l;
  if (intent === "help" || intent === "no") {
    fetch(`${url.origin}/api/alert`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: intent === "help" ? "help" : "missed", slot: p.slot, name: p.name, said }) }).catch(() => {});
  }
  return xml(`<Say ${voice}>${esc(reply)}</Say><Hangup/>`);
}
export const GET = POST;
