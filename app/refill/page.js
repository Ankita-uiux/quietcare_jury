"use client";
import { useStore, setState, today } from "@/lib/store";
import { TopBar, Btn, Foot, Icon } from "@/components/ui";
import { daysLeft, dosesPerDay, niceDate, addDays } from "@/lib/medicine";

export default function Refill() {
  const [s, , ready] = useStore();
  if (!ready) return null;
  const rows = s.meds.filter((m) => !m.sos && daysLeft(m) != null).map((m) => ({ m, d: daysLeft(m), need: Math.max(0, dosesPerDay(m) * 30 - m.stock) })).sort((a, b) => a.d - b.d);
  const buy = rows.filter((r) => r.d <= 10);
  const first = rows[0];
  const text = `Medicines for ${s.parent.name || "my parent"}:\n` + (buy.length ? buy : rows).map((r) => `• ${r.m.printedName || r.m.name} — ${Math.ceil(r.need / 10) || 1} strip(s)`).join("\n");

  function bought() {
    setState((st) => ({ ...st, meds: st.meds.map((m) => (m.sos || m.stock == null ? m : { ...m, stock: m.stock + dosesPerDay(m) * 30 })) }));
  }

  return (
    <main className="screen">
      <TopBar />
      <div className="body">
        <div className="hero" style={{ height: 140 }}><img src="/img/stock.jpg" alt="" /></div>
        <h1>{first ? `Buy before ${niceDate(addDays(today(), Math.max(0, first.d - 2)))}` : "No stock counted yet"}</h1>
        <p className="small" style={{ margin: 0, display: "flex", gap: 8, alignItems: "center" }}><span className="pill pill-taken">Estimated</span>From the tablets you counted</p>
        <div className="list">
          {rows.map(({ m, d }) => (
            <div key={m.id} className="row" style={{ cursor: "default" }}>
              <span className="tsq" style={{ width: 40, height: 40, background: "var(--sunken)", borderRadius: 10 }}><Icon name="bag" size={20} color="var(--ink-2)" /></span>
              <span className="grow"><div style={{ fontWeight: 600 }}>{m.printedName || m.name}</div><div className="small">{m.stock} left · runs out {niceDate(addDays(today(), d))}</div></span>
              {d <= 7 && <span className="pill pill-alert">{d} days</span>}
            </div>
          ))}
        </div>
      </div>
      <Foot>
        <Btn kind="secondary" onClick={bought}>I bought these</Btn>
        <Btn href={`https://wa.me/?text=${encodeURIComponent(text)}`}>Send list to the chemist</Btn>
      </Foot>
    </main>
  );
}
