// Server-only Twilio helpers using plain HTTPS (no SDK). Keys come from environment variables.
const SID = () => process.env.TWILIO_ACCOUNT_SID;
const TOKEN = () => process.env.TWILIO_AUTH_TOKEN;

export const twilioReady = () => !!(SID() && TOKEN() && process.env.TWILIO_FROM);

export async function twilio(path, params) {
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${SID()}/${path}.json`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`${SID()}:${TOKEN()}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j.message || "Twilio error");
  return j;
}

export const esc = (t = "") => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
