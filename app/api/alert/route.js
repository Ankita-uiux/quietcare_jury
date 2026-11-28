import { twilio } from "@/lib/twilio";

// Sends a WhatsApp alert to the caregiver (Twilio WhatsApp sandbox). Silently skipped if not configured.
export async function POST(req) {
  const { status, slot, name, said } = await req.json();
  const to = process.env.CAREGIVER_WHATSAPP;
  if (!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && to)) return Response.json({ skipped: true });
  const who = name || "Your parent";
  const meal = { morning: "morning", afternoon: "lunch-time", night: "dinner-time", bedtime: "bedtime" }[slot] || "";
  const body = status === "help"
    ? `*${who} asked for help*\nOn the ${meal} medicine call${said ? `, she said: “${said}”` : ""}.\nQuietcare told her you will call. Emergency: 108.`
    : status === "no_answer"
    ? `*${who} did not answer 2 calls*\n${meal} medicines.\nOpen Quietcare to call or mark as taken.`
    : `*${who} has not taken ${meal} medicines*\nOpen Quietcare to call or mark as taken.`;
  try {
    await twilio("Messages", { From: process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886", To: `whatsapp:${to.replace(/[^\d+]/g, "")}`, Body: body });
    return Response.json({ ok: true });
  } catch (e) { return Response.json({ error: String(e.message) }, { status: 500 }); }
}
