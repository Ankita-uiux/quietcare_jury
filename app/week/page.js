"use client";
import { useStore } from "@/lib/store";
import { TopBar, Icon, TimeSquare } from "@/components/ui";
import { dayStatus, weekDates } from "@/lib/day";
import { SLOT } from "@/lib/medicine";
import { today } from "@/lib/store";

export default function Week() {
  const [s, , ready] = useStore();
  if (!ready) return null;
  const dates = weekDates();
  const start = s.log.length ? s.log.map((l) => l.date).sort()[0] : today();
  const grid = dates.map((d) => (d < start || d > today() ? null : dayStatus(s, d)));
  const slots = (grid.find(Boolean) || dayStatus(s)).map((x) => x.slot);
  let taken = 0, total = 0;
  grid.forEach((g) => g && g.forEach((x) => { if (x.status !== "upcoming") { total++; if (x.status === "taken") taken++; } }));
  const lateLunch = s.log.filter((l) => l.status === "not_eaten").length;

  const cell = (st) => st == null ? <span style={{ width: 6, height: 6, borderRadius: 3, background: "var(--line-2)" }} />
    : st.status === "taken" ? <Icon name="check" size={20} /> : st.status === "attention" ? <Icon name="alert" size={18} color="var(--alert)" /> : <Icon name="clock" size={16} color="var(--ink-3)" />;

  return (
    <main className="screen">
      <TopBar />
      <div className="body">
        <h1>This week</h1>
        <p className="sub">{total ? `${taken} of ${total} doses taken` : "No calls yet this week"}</p>
        <div className="card" role="table" aria-label="Doses this week">
          <div style={{ display: "grid", gridTemplateColumns: `40px repeat(7,1fr)`, gap: 6, alignItems: "center", justifyItems: "center" }}>
            <span />
            {dates.map((d) => <span key={d} className="small" style={{ fontWeight: d === today() ? 700 : 500 }}>{new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "narrow" })}</span>)}
            {slots.map((sl) => [
              <TimeSquare key={sl} slot={sl} size={32} />,
              ...dates.map((d, i) => <span key={sl + d} style={{ height: 32, display: "grid", placeItems: "center" }}>{cell(grid[i]?.find((x) => x.slot === sl))}</span>),
            ])}
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }} className="small">
          <span style={{ display: "flex", gap: 4, alignItems: "center" }}><Icon name="check" size={16} />Taken</span>
          <span style={{ display: "flex", gap: 4, alignItems: "center", color: "var(--alert)" }}><Icon name="alert" size={16} />Needs attention</span>
          <span style={{ display: "flex", gap: 4, alignItems: "center" }}><Icon name="clock" size={16} />Upcoming</span>
        </div>
        {lateLunch >= 2 && (
          <div className="card" style={{ background: "var(--afternoon-t)" }}>
            <div style={{ fontWeight: 600 }}>Meals seem later than set</div>
            <div className="sub" style={{ fontSize: 15 }}>“Not eaten yet” {lateLunch} times. Move the call later in Call settings.</div>
          </div>
        )}
      </div>
    </main>
  );
}
