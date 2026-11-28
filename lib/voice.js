"use client";
// In-browser voice: speaks the script and listens for the reply (Chrome on Android is best for Marathi).

const LOCALE = { mr: "mr-IN", hi: "hi-IN", en: "en-IN" };

export function speak(text, lang = "mr", rate = 0.9) {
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
  try { speechSynthesis.cancel(); } catch {}
}
