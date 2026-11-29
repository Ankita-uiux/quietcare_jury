"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, setState, today } from "@/lib/store";
import { callScript, medsForSlot, SLOT, intentOf } from "@/lib/medicine";
import { speak, listen, canListen, stopAll, preload } from "@/lib/voice";
import { Icon } from "@/components/ui";

// The parent's phone, simulated: incoming call → script → reply by voice or keypad.
function CallInner() {
  const [s, , ready] = useStore();
  const q = useSearchParams();
  const router = useRouter();
  const slot = q.get("slot") || "morning";
  const isTest = q.get("test") === "1";
  const back = q.get("back") || (isTest ? "/setup/test-done" : "/home");
  const [phase, setPhase] = useState("ringing"); // ringing | talking | listening | done | declined
  const [line, setLine] = useState("");
  const [heard, setHeard] = useState("");
  const [result, setResult] = useState(null);
  const running = useRef(false);
  const attempt = useRef(0);

  const [langO, setLangO] = useState(null);
  useEffect(() => () => stopAll(), []);
  if (!ready) return null;
  const lang = langO || s.parent.language || "mr";
  const sc = callScript(s.parent, s.meds, slot, lang);
  const purposeLine = medsForSlot(s.meds, slot).map((m) => `${m.nameMr || m.name} ${m.purposeMr || ""}`).join(". ");

  if (typeof window !== "undefined" && attempt.pre !== lang) { attempt.pre = lang; preload([sc.greet, sc.ask, sc.thanks, sc.no, sc.later, sc.notEaten, sc.help, sc.again], lang); }
  async function say(t) { setLine(t); await speak(t, lang, attempt.current > 0 ? 0.85 : 1); }

  async function converse() {
    if (running.current) return;
    running.current = true;
    setPhase("talking");
    await say(sc.greet);
        await ask();
  }

  async function ask() {
    await say(sc.ask);
    setPhase("listening");
    const said = canListen() ? await listen(lang) : "";
    setHeard(said);
    handle(intentOf(said), said);
  }

  async function handle(intent, said) {
    setPhase("talking");
    if (intent === "taken") { await say(sc.thanks); return finish("taken", said); }
    if (intent === "later") { await say(sc.later); return finish("later", said); }
    if (intent === "not_eaten") { await say(sc.notEaten); return finish("not_eaten", said); }
    if (intent === "help") { await say(sc.help); return finish("help", said); }
    if (intent === "purpose") { setState((st) => ({ ...st, asks: [...(st.asks || []), { at: new Date().toISOString(), slot, said }] })); await say(purposeLine || sc.purposeFallback); return ask(); }
    if (intent === "no") { await say(sc.no); return finish("missed", said); }
    attempt.current += 1;
    if (attempt.current < 2) { await say(sc.again); return ask(); }
    setPhase("listening"); setLine("Press 1 if taken, 2 for later");
  }

  function finish(status, said) {
    setResult(status); setPhase("done");
    const at = new Date().toISOString();
    setState((st) => {
      const log = [...st.log.filter((l) => !(l.date === today() && l.slot === slot)), { date: today(), slot, status, at, by: "call", said: said || "" }];
      const alerts = [...st.alerts];
      const name = st.parent.name || "Your parent";
      if (status === "help") alerts.unshift({ id: "a" + Date.now(), at, kind: "urgent", slot, title: `${name} asked for help`, detail: said ? `She said: “${said.split(" | ")[0]}”` : "On the medicine call.", open: true });
      if (status === "missed") alerts.unshift({ id: "a" + Date.now(), at, kind: "today", slot, title: `${name} has not taken ${SLOT[slot].en.toLowerCase()} medicines`, detail: medsForSlot(st.meds, slot).map((m) => m.name).join(", "), open: true });
      const patch = { ...st, log, alerts };
      if (isTest) patch.testCall = { at, result: status, said: said || "" };
      return patch;
    });
    if (status === "help" || status === "missed") fetch("/api/alert", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, slot, name: s.parent.name, said }) }).catch(() => {});
    setTimeout(() => router.replace(back), 1600);
  }

  function decline() {
    stopAll(); setPhase("declined");
    if (!isTest) setState((st) => ({ ...st, log: [...st.log, { date: today(), slot, status: "no_answer", at: new Date().toISOString(), by: "call" }] }));
    setTimeout(() => router.replace(back), 900);
  }

  const btn = (bg, icon, label, on, rot = 0) => (
    <button onClick={on} aria-label={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, background: "none", border: 0, color: "#fff", cursor: "pointer" }}>
      <span style={{ width: 72, height: 72, borderRadius: 36, background: bg, display: "grid", placeItems: "center" }}><span style={{ transform: `rotate(${rot}deg)`, display: "grid" }}><Icon name={icon} color="#fff" size={30} /></span></span>
      <span style={{ fontSize: 13 }}>{label}</span>
    </button>
  );

  return (
    <main style={{ minHeight: "100dvh", background: "linear-gradient(180deg,#33214F,#17121F)", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", padding: "72px 24px 48px", gap: 14, textAlign: "center" }}>
      <img src="/icon.svg" alt="" width={84} height={84} style={{ background: "#EEE8F6", borderRadius: 24, padding: 10 }} />
      <div className="mr" style={{ fontSize: 28, fontWeight: 700 }}>Quietcare औषध</div>
      <div style={{ opacity: 0.75 }}>{phase === "ringing" ? "Mobile · calling…" : phase === "done" ? "Call ended" : phase === "declined" ? "Declined" : `${SLOT[slot].en} medicines`}</div>

      {(phase === "talking" || phase === "listening" || phase === "done") && (
        <div style={{ marginTop: 24, background: "rgba(255,255,255,.08)", borderRadius: 20, padding: 18, width: "100%", maxWidth: 360 }} aria-live="polite">
          <div className="mr" style={{ fontSize: 20, lineHeight: 1.5 }}>{line}</div>
          {phase === "listening" && <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "center", alignItems: "center", opacity: 0.85 }}><Icon name="mic" color="#fff" /> Listening…</div>}
          {heard && <div style={{ marginTop: 10, fontSize: 14, opacity: 0.7 }}>Heard: {heard.split(" | ")[0]}</div>}
          {result && <div style={{ marginTop: 10, fontWeight: 600 }}>{{ taken: "Logged as taken", later: "Will call back in 30 min", not_eaten: "Will call after the meal", help: "Family alerted", missed: "Family told" }[result]}</div>}
        </div>
      )}

      <div style={{ flex: 1 }} />
      {phase === "ringing" && (
        <div role="group" aria-label="Call language" style={{ display: "flex", gap: 6, background: "rgba(255,255,255,.1)", borderRadius: 999, padding: 4, marginBottom: 28 }}>
          {[["mr", "मराठी"], ["hi", "हिंदी"], ["en", "English"]].map(([k, l]) => (
            <button key={k} aria-pressed={lang === k} onClick={() => setLangO(k)} style={{ border: 0, borderRadius: 999, padding: "8px 14px", fontSize: 15, background: lang === k ? "#fff" : "transparent", color: lang === k ? "#33214F" : "#fff", fontWeight: 600 }}>{l}</button>
          ))}
        </div>
      )}
      {phase === "ringing" && (
        <div style={{ display: "flex", justifyContent: "space-between", width: "100%", maxWidth: 300 }}>
          {btn("#DC3434", "phone", "Decline", decline, 135)}
          {btn("#29A65A", "phone", "Answer", converse)}
        </div>
      )}
      {phase === "listening" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, width: "100%", maxWidth: 320 }}>
          <button className="btn" style={{ background: "rgba(255,255,255,.15)", color: "#fff" }} onClick={() => handle("taken", "1")}>1 · Taken</button>
          <button className="btn" style={{ background: "rgba(255,255,255,.15)", color: "#fff" }} onClick={() => handle("later", "2")}>2 · Later</button>
        </div>
      )}
      {phase !== "ringing" && phase !== "done" && phase !== "declined" && btn("#DC3434", "phone", "End", decline, 135)}
    </main>
  );
}

export default function Call() { return <Suspense><CallInner /></Suspense>; }
