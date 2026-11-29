"use client";
// Call voice. One voice for the whole call: every line is prepared before the call is answered.
// If any line can't be prepared in the natural voice, the whole call uses the phone's voice instead
// (never a mix of two voices).

const LOCALE = { mr: "mr-IN", hi: "hi-IN", en: "en-IN" };
const urls = new Map(); // lang|text -> Promise<objectURL|null>
const ttsUrl = (text, lang) => `/api/tts?lang=${lang}&t=${encodeURIComponent(text)}`;

async function fetchLine(text, lang) {
  try {
    const cache = "caches" in window ? await caches.open("qc-voice-v1") : null;
    const u = ttsUrl(text, lang);
    let r = cache ? await cache.match(u) : null;
    if (!r) {
      r = await fetch(u);
      if (!r.ok) return null;
      if (cache) await cache.put(u, r.clone());
    }
    return URL.createObjectURL(await r.blob());
  } catch { return null; }
}
function line(text, lang) {
  const k = lang + "|" + text;
  if (!urls.has(k)) urls.set(k, fetchLine(text, lang));
  return urls.get(k);
}

// Prepare all lines; resolves to "natural" if every line is ready, else "phone".
export async function prepare(texts, lang, timeoutMs = 25000) {
  const uniq = [...new Set(texts.filter(Boolean))];
  const all = Promise.all(uniq.map((t) => line(t, lang)));
  const res = await Promise.race([all, new Promise((r) => setTimeout(() => r(null), timeoutMs))]);
  return res && res.every(Boolean) ? "natural" : "phone";
}

let current = null;
export async function speak(text, lang = "mr", { mode = "natural", slow = false } = {}) {
  if (mode === "natural") {
    const url = await line(text, lang);
    if (url) {
      const ok = await new Promise((resolve) => {
        const a = new Audio(url); current = a; a.playbackRate = slow ? 0.85 : 1;
        a.onended = () => resolve(true); a.onerror = () => resolve(false);
        a.play().catch(() => resolve(false));
      });
      if (ok) return;
    }
  }
  return speakLocal(text, lang, slow ? 0.75 : 0.9);
}

function pickVoice(loc) {
  const vs = speechSynthesis.getVoices();
  return vs.find((x) => x.lang === loc) || vs.find((x) => x.lang?.startsWith(loc.slice(0, 2))) || vs.find((x) => x.lang === "hi-IN") || null;
}
function speakLocal(text, lang, rate) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LOCALE[lang] || "mr-IN"; u.rate = rate;
    const v = pickVoice(u.lang); if (v) u.voice = v; // same voice every line
    u.onend = resolve; u.onerror = resolve;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    setTimeout(resolve, Math.max(4000, text.length * 120));
  });
}

export function canListen() {
  return typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}
export function listen(lang = "mr", ms = 7000) {
  return new Promise((resolve) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return resolve("");
    const r = new SR();
    r.lang = LOCALE[lang] || "mr-IN"; r.interimResults = false; r.maxAlternatives = 3;
    let said = "";
    r.onresult = (e) => { said = [...e.results[0]].map((a) => a.transcript).join(" | "); };
    r.onend = () => resolve(said); r.onerror = () => resolve(said);
    try { r.start(); } catch { resolve(""); }
    setTimeout(() => { try { r.stop(); } catch {} }, ms);
  });
}
export function stopAll() {
  try { current?.pause(); } catch {}
  try { speechSynthesis.cancel(); } catch {}
}
