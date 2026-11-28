"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, setState, today } from "@/lib/store";
import { TopBar, Btn, Foot } from "@/components/ui";
import { SLOT, medsForSlot, mealLabel } from "@/lib/medicine";

const WORD = { no_answer: "Rang, no answer", later: "Said later", not_eaten: "Not eaten yet", help: "Asked for help", missed: "Said not taken", taken: "Taken" };

function AlertInner() {
  const [s, , ready] = useStore();
  const slot = useSearchParams().get("slot") || "morning";
  const router = useRouter();
  if (!ready) return null;
  const name = s.parent.name || "Your parent";
  const list = medsForSlot(s.meds, slot);
  const entries = s.log.filter((l) => l.date === today() && l.slot === slot);
  const noAns = entries.filter((e) => e.status === "no_answer").length;
  const last = entries[entries.length - 1];
  const head = last?.status === "help" ? `${name} asked for help` : noAns >= 2 ? `No answer to ${noAns} calls` : last ? WORD[last.status] : "Needs attention";

  const mark = () => { setState((st) => ({ ...st, log: [...st.log, { date: today(), slot, status: "taken", at: new Date().toISOString(), by: "caregiver" }], alerts: st.alerts.map((a) => (a.slot === slot ? { ...a, open: false } : a)) })); router.replace("/home"); };

  return (
    <main className="screen">
      <TopBar />
      <div className="body">
        <h1>{head}</h1>
        <p className="sub">{mealLabel(slot, list[0]?.food)} · {list.map((m) => m.name).join(", ")}</p>
        <div className="list">
          {entries.map((e, i) => (
            <div key={i} className="row" style={{ cursor: "default", alignItems: "flex-start" }}>
              <b style={{ minWidth: 72 }}>{new Date(e.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</b>
              <span className="grow">{WORD[e.status] || e.status}{e.said ? <div className="small mr">“{e.said.split(" | ")[0]}”</div> : null}</span>
            </div>
          ))}
          {!entries.length && <div className="row" style={{ cursor: "default" }}>No calls logged yet today.</div>}
        </div>
        {last?.status === "help" && <p className="sub" style={{ color: "var(--alert)", fontWeight: 600 }}>If it’s an emergency, call 108.</p>}
      </div>
      <Foot>
        <Btn kind="secondary" onClick={mark}>Mark as taken (you checked)</Btn>
        <Btn onClick={() => (location.href = `tel:${s.parent.phone}`)}>Call {name}</Btn>
      </Foot>
    </main>
  );
}
export default function AlertPage() { return <Suspense><AlertInner /></Suspense>; }
