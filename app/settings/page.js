"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, setState, resetAll, today } from "@/lib/store";
import { TopBar, Icon, Sheet, Btn } from "@/components/ui";
import { fmtTime, SLOTS, SLOT, medsForSlot } from "@/lib/medicine";

function Switch({ on, onChange, label }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      style={{ width: 52, height: 32, borderRadius: 16, border: 0, padding: 3, background: on ? "var(--plum)" : "var(--line-2)", cursor: "pointer", flex: "none", transition: "background .15s" }}>
      <span style={{ display: "block", width: 26, height: 26, borderRadius: 13, background: "#fff", transform: `translateX(${on ? 20 : 0}px)`, transition: "transform .15s" }} />
    </button>
  );
}

export default function Settings() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  const [sheet, setSheet] = useState(null);
  const [backup, setBackup] = useState("");
  if (!ready) return null;
  const name = s.parent.name || "your parent";
  const setP = (patch) => update((st) => ({ ...st, parent: { ...st.parent, ...patch } }));

  const Toggle = ({ k, label, sub }) => (
    <div className="row" style={{ cursor: "default" }}>
      <span className="grow"><div style={{ fontWeight: 600 }}>{label}</div>{sub && <div className="small">{sub}</div>}</span>
      <Switch on={!!s[k]} onChange={(v) => update({ [k]: v })} label={label} />
    </div>
  );
  const Row = ({ label, value, href, onClick }) => {
    const inner = <><span className="grow">{label}</span><b className="mr">{value}</b><Icon name="chev" color="var(--ink-3)" /></>;
    return href ? <Link href={href} className="row" style={{ textDecoration: "none" }}>{inner}</Link> : <button className="row" onClick={onClick}>{inner}</button>;
  };
  const meals = SLOTS.filter((x) => medsForSlot(s.meds, x).length).map((x) => fmtTime(s.parent.meals[SLOT[x].meal]).replace(":00", "").replace(" ", "")).join(" · ");
  const langName = { mr: "मराठी", hi: "हिंदी", en: "English" }[s.parent.language];
  const hearing = s.parent.hearing === "slow" ? "Slower · SMS too" : "Normal";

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
          <Row label="Voice" value={`Female · ${langName}`} href="/setup/about" />
          <Row label="Hearing" value={hearing} onClick={() => setSheet("hearing")} />
          <Row label="Name on the call" value={s.parent.name} href="/setup/about" />
          <Row label="Meal times" value={meals} href="/setup/about" />
          <Row label="Backup contact" value={s.backup?.name || "Add"} onClick={() => { setBackup(s.backup?.phone || ""); setSheet("backup"); }} />
        </div>
        <div className="list">
          <Row label="Medicines" value={`${s.meds.length}`} href="/setup/check" />
          <Row label="Labels" value="Print" href="/labels" />
        </div>
        <div className="list">
          <div className="row" style={{ gap: 8 }}>
            <span className="grow">App language</span>
            {[["en", "English"], ["mr", "मराठी"], ["hi", "हिंदी"]].map(([k, l]) => (
              <button key={k} className="chip" data-notr aria-pressed={(s.appLang || "en") === k} onClick={() => setState((st) => ({ ...st, appLang: k }))}>{l}</button>
            ))}
          </div>
        </div>
        <div className="list">
          <button className="row" onClick={demoMiss}><span className="grow">Demo: simulate 2 missed calls</span></button>
          <button className="row" onClick={() => { if (confirm("Delete everything and start again?")) { resetAll(); router.replace("/"); } }} style={{ color: "var(--alert)" }}><span className="grow">Start again (delete all data)</span></button>
        </div>
      </div>

      <Sheet open={sheet === "hearing"} onClose={() => setSheet(null)} label="Hearing">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2>How does {name} hear on the phone?</h2>
          <div className="list">
            {[["normal", "Normal", "Usual speed"], ["slow", "Slower · SMS too", "Speaks slower and sends a text after each call"]].map(([k, l, d]) => (
              <button key={k} className="row" onClick={() => { setP({ hearing: k }); setSheet(null); }}>
                {s.parent.hearing === k || (!s.parent.hearing && k === "normal") ? <span className="check"><Icon name="check" size={14} color="#fff" /></span> : <span className="dot" />}
                <span className="grow"><div style={{ fontWeight: 600 }}>{l}</div><div className="small">{d}</div></span>
              </button>
            ))}
          </div>
        </div>
      </Sheet>
      <Sheet open={sheet === "backup"} onClose={() => setSheet(null)} label="Backup contact">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2>Backup contact</h2>
          <p className="sub">Told if an urgent alert isn’t opened in 30 minutes.</p>
          <div className="field"><label className="label" htmlFor="bn">Name</label><input id="bn" className="input" defaultValue={s.backup?.name || ""} placeholder="e.g. Rahul (brother)" onBlur={(e) => update((st) => ({ ...st, backup: { ...(st.backup || {}), name: e.target.value } }))} /></div>
          <div className="field"><label className="label" htmlFor="bp">Phone</label><input id="bp" className="input" type="tel" value={backup} onChange={(e) => setBackup(e.target.value)} /></div>
          <Btn onClick={() => { update((st) => ({ ...st, backup: { ...(st.backup || {}), phone: backup } })); setSheet(null); }}>Save</Btn>
        </div>
      </Sheet>
    </main>
  );
}
