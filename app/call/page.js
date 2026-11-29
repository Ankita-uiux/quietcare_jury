"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, setState, today } from "@/lib/store";
import { SLOT, medsForSlot } from "@/lib/medicine";
import { buildCall, intentOf, namedIn, romanName } from "@/lib/callscript";
import { speak, listen, canListen, stopAll, prepare } from "@/lib/voice";
import { Icon } from "@/components/ui";

// The parent's phone, simulated. Follows the spec doc, section 5 "The daily call":
// greeting → what to take → one question → close; follow-ups and alerts as in "What the parent says".
const FOLLOW_MIN = { later: 30, not_eaten: 45, no: 30, no_answer: 15 };

function CallInner() {
  const [s, , ready] = useStore();
  const q = useSearchParams();
  const router = useRouter();
  const slot = q.get("slot") || "morning";
  const follow = +(q.get("follow") || 0); // 0 = first call, 1..2 = follow-up number
  const reason = q.get("reason") || ""; // why the previous call ended without "taken"
  const back = q.get("back") || "/home";
  const [phase, setPhase] = useState("ringing"); // ringing | connecting | talking | listening | done | declined
  const [line, setLine] = useState("");
  const [heard, setHeard] = useState("");
  const [outcome, setOutcome] = useState(null); // { text, next? }
  const [langO, setLangO] = useState(null);
  const mode = useRef("natural");
  const tries = useRef(0);
  const confusedOnce = useRef(false);
  const running = useRef(false);
  const ended = useRef(false);
  useEffect(() => () => { ended.current = true; stopAll(); }, []);
  if (!ready) return null;

  const lang = langO || s.parent.language || "mr";
  const caregiver = s.caregiverName || "Priya";
  const c = buildCall({ parent: s.parent, meds: s.meds, slot, lang, caregiver });
  const parentName = romanName(s.parent.name || "आई");

  async function say(t, slow = false) { if (ended.current) return; setLine(t); await speak(t, c.lang, { mode: mode.current, slow }); }

  async function answer() {
    if (running.current) return; running.current = true;
    setPhase("connecting");
    mode.current = await prepare(c.all, c.lang);
    setPhase("talking");
    if (follow) { await say(c.greetFollow); await ask(c.askFollow); }
    else { await say(c.greet); await say(c.what); await ask(c.ask); }
  }

  async function ask(question) {
    if (question) await say(question);
    if (ended.current) return;
    setPhase("listening");
    const heardText = canListen() ? await listen(c.lang) : "";
    if (ended.current) return;
    setHeard(heardText);
    handle(intentOf(heardText, c.list), heardText);
  }

  async function handle(intent, said) {
    setPhase("talking");
    const first = said.split(" | ")[0];
    switch (intent) {
      case "taken":
      case "taken_family":
        await say(c.thanks);
        return finish({ status: "taken", by: intent === "taken_family" ? "family" : "call", said: first, text: "Logged as taken" });
      case "later":
      case "not_eaten": {
        await say(intent === "later" ? c.later : c.notEaten);
        if (follow >= 2) return finish({ status: "missed", said: first, alert: `${parentName} still hasn't taken ${SLOT[slot].en.toLowerCase()} medicines after 2 follow-ups`, text: `${caregiver} told` });
        return finish({ status: intent, said: first, next: intent, text: intent === "later" ? "Said later" : "Not eaten yet" });
      }
      case "no":
        if (follow >= 1) {
          await say(c.tell);
          return finish({ status: "missed", said: first, alert: `${parentName} said ${SLOT[slot].en.toLowerCase()} medicines are not taken`, text: `${caregiver} told` });
        }
        await say(c.later); // not taken, no reason → one follow-up first
        return finish({ status: "not_taken", said: first, next: "no", text: "Said not taken" });
      case "partial": {
        await say(c.tell);
        return finish({ status: "partial", said: first, alert: `${parentName} took only part of the ${SLOT[slot].en.toLowerCase()} medicines`, text: `${caregiver} told` });
      }
      case "finished":
        await say(c.tell);
        return finish({ status: "finished", said: first, alert: `${parentName} says a medicine is finished`, text: `${caregiver} told · added to refill list` });
      case "help":
        await say(c.help);
        return finish({ status: "help", said: first, urgent: true, alert: `${parentName} asked for help`, text: `${caregiver} alerted` });
      case "stop":
        await say(c.stop);
        setState((st) => ({ ...st, callsPaused: true }));
        return finish({ status: "stop", said: first, urgent: true, alert: `${parentName} asked to stop the calls`, text: "Calls paused · " + caregiver + " told" });
      case "medical":
        await say(c.medical);
        logQuestion(first);
        return ask(c.ask);
      case "purpose": {
        const m = namedIn(first, c.list);
        const lines = (m ? c.purposes.filter((p) => p.m === m) : c.purposes).map((p) => p.line);
        if (lines.length && lines.every(Boolean)) { for (const l of lines) await say(l); }
        else { await say(c.purposeUnknown); logQuestion(first); }
        return ask(c.ask);
      }
      case "confused":
        if (!confusedOnce.current) { confusedOnce.current = true; await say(c.repeat, true); return ask(); }
        await say(c.confusedFail);
        return finish({ status: "confused", said: first, urgent: true, alert: `${parentName} was unsure which tablet to take`, text: `${caregiver} will call` });
      default: // none / unclear
        tries.current += 1;
        if (tries.current === 1) return ask(c.sorry);
        await say(c.keypad);
        setPhase("keypad");
    }
  }

  function logQuestion(said) {
    setState((st) => ({ ...st, alerts: [{ id: "a" + Date.now(), at: new Date().toISOString(), kind: "today", slot, title: `${parentName} asked a question about a medicine`, detail: said ? `“${said}”` : "", open: true }, ...st.alerts] }));
  }

  function finish({ status, by = "call", said = "", alert, urgent, next, text }) {
    stopAll(); setPhase("done");
    const at = new Date();
    const followAt = next ? new Date(at.getTime() + FOLLOW_MIN[next] * 60000) : null;
    setOutcome({ text, next, followAt });
    setState((st) => {
      const log = [...st.log, { date: today(), slot, status, at: at.toISOString(), by, said, followAt: followAt?.toISOString() }];
      const alerts = alert ? [{ id: "a" + Date.now(), at: at.toISOString(), kind: urgent ? "urgent" : "today", slot, title: alert, detail: said ? `${parentName} said: “${said}”` : medsForSlot(st.meds, slot).map((m) => m.name).join(", "), open: true }, ...st.alerts] : st.alerts;
      return { ...st, log, alerts };
    });
    if (alert) fetch("/api/alert", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, slot, name: s.parent.name, said }) }).catch(() => {});
  }

  function decline() {
    ended.current = true; stopAll();
    if (phase !== "ringing") { setPhase("declined"); setTimeout(() => router.replace(back), 700); return; }
    // no answer: one follow-up after 15 min; after the second miss, alert
    const second = follow >= 1 && reason === "no_answer";
    const at = new Date();
    setState((st) => ({
      ...st,
      log: [...st.log, { date: today(), slot, status: "no_answer", at: at.toISOString(), by: "call" }],
      alerts: second ? [{ id: "a" + Date.now(), at: at.toISOString(), kind: "today", slot, title: `${parentName} did not answer 2 calls`, detail: `${SLOT[slot].en} medicines`, open: true }, ...st.alerts] : st.alerts,
    }));
    setPhase("done");
    setOutcome(second ? { text: `No answer twice · ${caregiver} told` } : { text: "No answer", next: "no_answer", followAt: new Date(at.getTime() + 15 * 60000) });
  }

  const ringFollowUp = () => {
    const r = outcome.next;
    window.location.href = `/call?slot=${slot}&follow=${follow + 1}&reason=${r}&back=${encodeURIComponent(back)}`;
  };

  const btn = (bg, icon, label, on, rot = 0) => (
    <button onClick={on} aria-label={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, background: "none", border: 0, color: "#fff", cursor: "pointer" }}>
      <span style={{ width: 72, height: 72, borderRadius: 36, background: bg, display: "grid", placeItems: "center" }}><span style={{ transform: `rotate(${rot}deg)`, display: "grid" }}><Icon name={icon} color="#fff" size={30} /></span></span>
      <span style={{ fontSize: 13 }}>{label}</span>
    </button>
  );
  const ghost = { background: "rgba(255,255,255,.15)", color: "#fff", border: "1.5px solid rgba(255,255,255,.35)" };
  const sub = phase === "ringing" ? (follow ? "Follow-up call · calling…" : "Mobile · calling…") : phase === "connecting" ? "Connecting…" : phase === "done" || phase === "declined" ? "Call ended" : `${SLOT[slot].en} medicines`;

  return (
    <main data-notr style={{ minHeight: "100dvh", background: "linear-gradient(180deg,#33214F,#17121F)", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", padding: "72px 24px 40px", gap: 14, textAlign: "center" }}>
      <img src="/icon.svg" alt="" width={84} height={84} style={{ background: "#EEE8F6", borderRadius: 24, padding: 10 }} />
      <div className="mr" style={{ fontSize: 28, fontWeight: 700 }}>Quietcare औषध</div>
      <div style={{ opacity: 0.75 }}>{sub}</div>

      {(line || outcome) && phase !== "ringing" && (
        <div style={{ marginTop: 20, background: "rgba(255,255,255,.08)", borderRadius: 20, padding: 18, width: "100%", maxWidth: 360 }} aria-live="polite">
          {line && <div className="mr" style={{ fontSize: 20, lineHeight: 1.5 }}>{line}</div>}
          {phase === "listening" && <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "center", alignItems: "center", opacity: 0.85 }}><Icon name="mic" color="#fff" /> Listening…</div>}
          {heard && <div style={{ marginTop: 10, fontSize: 14, opacity: 0.7 }}>Heard: {heard.split(" | ")[0]}</div>}
          {outcome && <div style={{ marginTop: line ? 12 : 0, fontWeight: 600 }}>{outcome.text}{outcome.followAt ? ` · calling again at ${outcome.followAt.toTimeString().slice(0, 5)}` : ""}</div>}
        </div>
      )}

      <div style={{ flex: 1 }} />
      {phase === "ringing" && (
        <>
          <div role="group" aria-label="Call language" style={{ display: "flex", gap: 6, background: "rgba(255,255,255,.1)", borderRadius: 999, padding: 4, marginBottom: 28 }}>
            {[["mr", "मराठी"], ["hi", "हिंदी"], ["en", "English"]].map(([k, l]) => (
              <button key={k} aria-pressed={lang === k} onClick={() => setLangO(k)} style={{ border: 0, borderRadius: 999, padding: "8px 14px", fontSize: 15, background: lang === k ? "#fff" : "transparent", color: lang === k ? "#33214F" : "#fff", fontWeight: 600 }}>{l}</button>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", width: "100%", maxWidth: 300 }}>
            {btn("#DC3434", "phone", "Decline", decline, 135)}
            {btn("#29A65A", "phone", "Answer", answer)}
          </div>
        </>
      )}
      {(phase === "listening" || phase === "keypad") && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, width: "100%", maxWidth: 320 }}>
          <button className="btn" style={ghost} onClick={() => handle("taken", "1")}>1 · Taken</button>
          <button className="btn" style={ghost} onClick={() => handle("later", "2")}>2 · Later</button>
        </div>
      )}
      {phase === "done" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", maxWidth: 340 }}>
          {outcome?.next && <button className="btn" style={{ background: "#fff", color: "#33214F" }} onClick={ringFollowUp}>Ring the follow-up now (demo)</button>}
          <button className="btn" style={ghost} onClick={() => router.replace(back)}>Back to the app</button>
        </div>
      )}
      {["connecting", "talking", "listening", "keypad"].includes(phase) && btn("#DC3434", "phone", "End", decline, 135)}
    </main>
  );
}

export default function Call() { return <Suspense><CallInner /></Suspense>; }
