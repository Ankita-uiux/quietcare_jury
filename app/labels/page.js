"use client";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { LabelCard } from "@/components/label";
import { Btn, Icon } from "@/components/ui";
import { pouchPlan, niceDate } from "@/lib/medicine";
import { today } from "@/lib/store";

export default function Labels() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  async function sendShop() {
    const url = location.origin + "/labels";
    const text = `Please print this on A4 (colour if possible): ${url}`;
    if (navigator.share) { try { await navigator.share({ title: "Quietcare labels", text, url }); } catch {} }
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`);
  }
  const plan = pouchPlan(s.meds);
  return (
    <main style={{ background: "#fff", minHeight: "100dvh" }}>
      <style>{`@page{size:A4;margin:12mm} @media print{.app{max-width:none}}`}</style>
      <div className="noprint" style={{ padding: "12px 16px 4px", background: "var(--bg)" }}>
        <button className="iconbtn" aria-label="Back" onClick={() => router.back()}><Icon name="back" /></button>
        <h1 style={{ marginTop: 8 }}>Your label sheet</h1>
        <p className="sub">Print it on A4. Colour is best; black and white also works.</p>
      </div>
      <div style={{ padding: "16px 16px 32px", maxWidth: 760, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}><img src="/icon.svg" width={28} alt="" /><b style={{ color: "var(--plum)" }}>quietcare</b></div>
          <span className="small" style={{ textAlign: "right", maxWidth: "60%" }}>{s.parent.name || "—"} · from {niceDate(today())}{s.rx?.doctor && s.rx.doctor !== "Not specified" ? ` · ${s.rx.doctor}` : ""}</span>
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
      <div className="foot noprint" style={{ background: "linear-gradient(to bottom,rgba(255,255,255,0),#fff 22%)" }}>
        <div className="grid2">
          <Btn kind="secondary" onClick={sendShop}><Icon name="share" size={18} /> Send to shop</Btn>
          <Btn kind="secondary" onClick={() => window.print()}><Icon name="print" size={18} /> Print / PDF</Btn>
        </div>
        <Btn onClick={() => { update({ labelsPrinted: true }); router.push("/setup/pouches"); }}>I have the printed labels</Btn>
      </div>
    </main>
  );
}
