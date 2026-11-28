"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore, resetAll, today } from "@/lib/store";
import { TopBar, Icon } from "@/components/ui";
import { fmtTime, SLOTS, SLOT, medsForSlot } from "@/lib/medicine";

export default function Settings() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  const name = s.parent.name || "your parent";
  const Toggle = ({ k, label, sub }) => (
    <label className="row" style={{ cursor: "pointer" }}>
      <span className="grow"><div style={{ fontWeight: 600 }}>{label}</div>{sub && <div className="small">{sub}</div>}</span>
      <input type="checkbox" checked={!!s[k]} onChange={(e) => update({ [k]: e.target.checked })} style={{ width: 28, height: 28, accentColor: "var(--plum)" }} />
    </label>
  );
  const Row = ({ label, value, href }) => (
    <Link href={href} className="row" style={{ textDecoration: "none" }}><span className="grow">{label}</span><b className="mr">{value}</b><Icon name="chev" color="var(--ink-3)" /></Link>
  );
  const meals = SLOTS.filter((x) => medsForSlot(s.meds, x).length).map((x) => fmtTime(s.parent.meals[SLOT[x].meal])).join(" · ");

  function demoMiss() {
    const sl = SLOTS.find((x) => medsForSlot(s.meds, x).length) || "morning";
    const at = new Date();
    update((st) => ({ ...st,
      log: [...st.log, { date: today(), slot: sl, status: "no_answer", at: new Date(at - 15 * 6e4).toISOString(), by: "call" }, { date: today(), slot: sl, status: "no_answer", at: at.toISOString(), by: "call" }],
      alerts: [{ id: "a" + Date.now(), at: at.toISOString(), kind: "today", slot: sl, title: `${st.parent.name || "Your parent"} did not answer 2 calls`, detail: medsForSlot(st.meds, sl).map((m) => m.name).join(", "), open: true }, ...st.alerts] }));
    fetch("/api/alert", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "no_answer", slot: sl, name: s.parent.name }) }).catch(() => {});
    router.push("/home");
  }

  return (
    <main className="screen">
      <TopBar />
      <div className="body">
        <h1>Calls to {name}</h1>
        <div className="list">
          <Toggle k="callsPaused" label="Pause all calls" sub="Illness or hospital stay" />
          <Toggle k="away" label={`${name} is away`} sub="Calls go on, no alerts" />
          <Toggle k="eveningOnly" label="One evening call only" />
        </div>
        <div className="list">
          <Row label="Name on the call" value={s.parent.name} href="/setup/about" />
          <Row label="Language" value={{ mr: "मराठी", hi: "हिंदी", en: "English" }[s.parent.language]} href="/setup/about" />
          <Row label="Meal times" value={meals} href="/setup/about" />
          <Row label="Medicines" value={`${s.meds.length}`} href="/setup/check" />
          <Row label="Labels" value="Print" href="/labels" />
        </div>
        <div className="list">
          <button className="row" onClick={demoMiss}><span className="grow">Demo: simulate 2 missed calls</span></button>
          <button className="row" onClick={() => { if (confirm("Delete everything and start again?")) { resetAll(); router.replace("/"); } }} style={{ color: "var(--alert)" }}><span className="grow">Start again (delete all data)</span></button>
        </div>
      </div>
    </main>
  );
}
