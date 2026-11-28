"use client";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot } from "@/components/ui";
import { SLOTS, medsForSlot, callTime, fmtTime } from "@/lib/medicine";

export default function TestCall() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  const name = s.parent.name || "your parent";
  const slot = SLOTS.find((x) => medsForSlot(s.meds, x).length) || "morning";
  const next = callTime(s.parent, slot, s.meds);

  async function realCall() {
    const r = await fetch("/api/call", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: s.parent.phone, slot, parent: s.parent, meds: s.meds, test: true }) });
    const j = await r.json().catch(() => ({}));
    alert(r.ok ? "Calling the phone now." : j.error || "Real calling is not set up yet. Use the in-app call.");
  }

  return (
    <main className="screen">
      <TopBar step={4} />
      <div className="body">
        <div className="hero" style={{ height: 200 }}><img src="/img/phone.jpg" alt="" /></div>
        <h1>Is {name} with you?</h1>
        <p className="sub">We’ll make a short test call so {name} hears the voice once.</p>
        <button className="link" style={{ alignSelf: "flex-start", fontSize: 14 }} onClick={realCall}>Ring their real phone instead</button>
      </div>
      <Foot>
        <Btn kind="secondary" onClick={() => { update({ testCall: { at: null, result: "scheduled" } }); router.push("/setup/start"); }}>Call at the next meal{next ? ` · ${fmtTime(next)}` : ""}</Btn>
        <Btn onClick={() => router.push(`/call?slot=${slot}&test=1&back=/setup/test-done`)}>Call {s.parent.name || "them"} now</Btn>
      </Foot>
    </main>
  );
}
