"use client";
import { useStore } from "@/lib/store";
import { LabelCard } from "@/components/label";
import { Btn, Icon } from "@/components/ui";
import { pouchPlan, niceDate } from "@/lib/medicine";
import { today } from "@/lib/store";

export default function Labels() {
  const [s, , ready] = useStore();
  if (!ready) return null;
  const plan = pouchPlan(s.meds);
  return (
    <main style={{ background: "#fff", minHeight: "100dvh" }}>
      <style>{`@page{size:A4;margin:12mm} @media print{.app{max-width:none}}`}</style>
      <div className="noprint" style={{ display: "flex", gap: 10, padding: 16, background: "var(--bg)", position: "sticky", top: 0, zIndex: 5 }}>
        <Btn kind="secondary" className="btn-small" onClick={() => history.back()}>Back</Btn>
        <Btn className="btn-small" onClick={() => window.print()}><Icon name="print" color="#fff" size={18} /> Print / Save PDF</Btn>
      </div>
      <div style={{ padding: "16px 16px 32px", maxWidth: 760, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}><img src="/icon.svg" width={28} alt="" /><b style={{ color: "var(--plum)" }}>quietcare</b></div>
          <span className="small">{s.parent.name || "—"} · from {niceDate(today())}{s.rx?.doctor && s.rx.doctor !== "Not specified" ? ` · ${s.rx.doctor}` : ""}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 14 }}>
          {plan.slots.map((p) => <LabelCard key={p.slot} slot={p.slot} meds={s.meds} parent={s.parent} />)}
          {plan.sos.length > 0 && (
            <div style={{ border: "3px dashed #1B1A19", borderRadius: 8, padding: 16, minHeight: 216, display: "flex", flexDirection: "column", gap: 6 }}>
              <div className="mr" style={{ fontSize: 28, fontWeight: 700 }}>गरज लागली तरच</div>
              <div style={{ color: "#57534E" }}>Only when needed · not daily</div>
              {plan.sos.map((m) => <div key={m.id}><b>1 × {m.name}</b>{m.sosNote ? <div className="small">{m.sosNote}</div> : null}</div>)}
            </div>
          )}
        </div>
        <p className="small" style={{ marginTop: 16 }}>Cut on the dashed lines. Stick the coloured edge facing out. Reprint when medicines change.</p>
      </div>
    </main>
  );
}
