"use client";
// In-browser voice: speaks the script and listens for the reply (Chrome on Android is best for Marathi).

const LOCALE = { mr: "mr-IN", hi: "hi-IN", en: "en-IN" };

// Natural voice from the server (Gemini TTS); falls back to the phone's own voice.
const audioCache = new Map();
function ttsUrl(text, lang) { return `/api/tts?lang=${lang}&t=${encodeURIComponent(text)}`; }
export function preload(texts, lang) {
  for (const t of texts) if (t && !audioCache.has(lang + t)) audioCache.set(lang + t, fetch(ttsUrl(t, lang)).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? URL.createObjectURL(b) : null)).catch(() => null));
}
let current = null;
export async function speak(text, lang = "mr", rate = 1) {
  preload([text], lang);
  const url = await Promise.race([audioCache.get(lang + text), new Promise((r) => setTimeout(() => r(null), 9000))]);
  if (url) {
    const ok = await new Promise((resolve) => {
      const a = new Audio(url); current = a; a.playbackRate = rate < 1 ? 0.92 : 1;
      a.onended = () => resolve(true); a.onerror = () => resolve(false);
      a.play().catch(() => resolve(false));
    });
    if (ok) return;
  }
  return speakLocal(text, lang, rate);
}

function speakLocal(text, lang = "mr", rate = 0.9) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LOCALE[lang] || "mr-IN";
    u.rate = rate;
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang === u.lang) || voices.find((x) => x.lang?.startsWith(u.lang.slice(0, 2))) || voices.find((x) => x.lang === "hi-IN");
    if (v) u.voice = v;
    u.onend = resolve; u.onerror = resolve;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    // safety: some browsers never fire onend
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
    r.lang = LOCALE[lang] || "mr-IN";
    r.interimResults = false;
    r.maxAlternatives = 3;
    let said = "";
    r.onresult = (e) => { said = [...e.results[0]].map((a) => a.transcript).join(" | "); };
    r.onend = () => resolve(said);
    r.onerror = () => resolve(said);
    try { r.start(); } catch { resolve(""); }
    setTimeout(() => { try { r.stop(); } catch {} }, ms);
  });
}

export function stopAll() {
  try { current?.pause(); } catch {}
  try { speechSynthesis.cancel(); } catch {}
}
