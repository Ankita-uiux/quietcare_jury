"use client";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot } from "@/components/ui";
import { patternText, SLOT, addDays, daysLeft, medsForSlot } from "@/lib/medicine";
import { today } from "@/lib/store";

export default function Doctor() {
  const [s, , ready] = useStore();
  if (!ready) return null;
  const since = addDays(today(), -30);
  const log = s.log.filter((l) => l.date >= since);
  const final = {};
  log.forEach((l) => { final[l.date + l.slot] = l; });
  const doses = Object.values(final);
  const taken = doses.filter((d) => d.status === "taken").length;
  const missBySlot = {};
  doses.filter((d) => d.status !== "taken").forEach((d) => (missBySlot[d.slot] = (missBySlot[d.slot] || 0) + 1));
  const worst = Object.entries(missBySlot).sort((a, b) => b[1] - a[1])[0];
  const asks = (s.asks || []).filter((a) => a.at.slice(0, 10) >= since);
  const askedAbout = [...new Set(asks.flatMap((a) => medsForSlot(s.meds, a.slot).map((m) => m.name)))];
  const ranOut = s.meds.filter((m) => !m.sos && daysLeft(m) === 0);
  const help = log.filter((l) => l.status === "help");

  return (
    <main className="screen">
      <TopBar />
      <div className="body">
        <h1>For the doctor visit</h1>
        <p className="small" style={{ margin: "-6px 0 0" }}><span className="pill pill-taken" style={{ marginRight: 6 }}>Reported</span>Last 30 days · by {s.parent.name || "parent"} and family</p>
        <div className="card">
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><span style={{ fontSize: 44, fontWeight: 700 }}>{taken}/{doses.length}</span><span className="sub">doses reported taken</span></div>
          {worst && <><div className="small" style={{ marginTop: 10 }}>Most missed</div><div style={{ fontWeight: 600 }}>{SLOT[worst[0]].en} · {worst[1]} time{worst[1] > 1 ? "s" : ""}</div></>}
          {help.length > 0 && <><div className="small" style={{ marginTop: 10 }}>Asked for help</div><div style={{ fontWeight: 600 }}>{help.length} time{help.length > 1 ? "s" : ""}</div></>}
          {ranOut.length > 0 && <><div className="small" style={{ marginTop: 10 }}>Ran out</div><div style={{ fontWeight: 600 }}>{ranOut.map((m) => m.name).join(", ")}</div></>}
          {asks.length > 0 && <><div className="small" style={{ marginTop: 10 }}>Questions {s.parent.name || "they"} asked</div><div style={{ fontWeight: 600 }}>“What is it for?” ({asks.length}×) · {askedAbout.join(", ")}</div></>}
        </div>
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Current medicines</div>
          {s.meds.map((m) => <div key={m.id} className="sub" style={{ fontSize: 15, padding: "3px 0" }}>{m.name} · {patternText(m)}</div>)}
        </div>
      </div>
      <Foot>
        <Btn onClick={() => window.print()}>Share PDF</Btn>
      </Foot>
    </main>
  );
}
