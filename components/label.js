"use client";
import { SLOT, medsForSlot } from "@/lib/medicine";
import { Icon } from "@/components/ui";

// Meal pictogram: fork-plate-spoon + pill, order shows before/after
export function MealPicto({ food = "after", color = "#fff", size = 56 }) {
  const unit = (x) => (
    <g key={"u" + x} transform={`translate(${x},0)`} fill={color}>
      <rect x="0" y="1.5" width="1.2" height="6" rx=".6" /><rect x="1.9" y="1.5" width="1.2" height="6" rx=".6" /><rect x="3.8" y="1.5" width="1.2" height="6" rx=".6" />
      <rect x="0" y="7" width="5" height="2.2" rx="1.1" /><rect x="1.7" y="8" width="1.6" height="14.5" rx=".8" />
      <path d="M16 3a9 9 0 110 18 9 9 0 010-18zm0 2.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13z" />
      <ellipse cx="28.1" cy="4.75" rx="2.1" ry="3.25" /><rect x="27.3" y="7" width="1.6" height="15.5" rx=".8" />
    </g>
  );
  const pill = (x, y = 8, w = 12, h = 8) => <rect key={"p" + x} x={x} y={y} width={w} height={h} rx={h / 2} fill={color} />;
  let kids, w;
  if (food === "before") { kids = [pill(0), unit(16)]; w = 48; }
  else if (food === "with") { kids = [unit(0), pill(12, 9.5, 8, 5)]; w = 32; }
  else { kids = [unit(0), pill(36)]; w = 48; }
  return <svg width={size} height={(size * 24) / w} viewBox={`0 0 ${w} 24`} aria-hidden="true">{kids}</svg>;
}

export function LabelCard({ slot, meds, parent, compact, mini }) {
  const s = SLOT[slot];
  const list = medsForSlot(meds, slot);
  const food = slot === "bedtime" ? "after" : list.some((m) => m.food === "before") ? "before" : list.some((m) => m.food === "with") ? "with" : "after";
  const mrSub = slot === "bedtime" ? s.mrMeal : food === "before" ? s.mrBefore : s.mrMeal;
  if (mini) return (
    <div style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "1px dashed #999", borderRadius: 8, overflow: "hidden" }}>
      <div style={{ background: s.colour, padding: "6px 10px", display: "flex", alignItems: "center", gap: 6, WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
        <Icon name={slot} color="#fff" size={22} />
        {slot !== "bedtime" && <MealPicto food={food} size={30} />}
      </div>
      <div style={{ padding: "6px 12px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div className="mr" style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.1 }}>{s.mr}</div>
        <div className="mr" style={{ fontSize: 12, color: "#57534E" }}>{mrSub}</div>
      </div>
    </div>
  );
  return (
    <div style={{ display: "flex", background: "#fff", border: "1px dashed #999", borderRadius: 8, overflow: "hidden", minHeight: compact ? 120 : 216, breakInside: "avoid" }}>
      <div style={{ background: s.colour, width: compact ? 56 : 80, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, flex: "none", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
        <Icon name={slot} color="#fff" size={compact ? 26 : 38} />
        {slot !== "bedtime" && <MealPicto food={food} size={compact ? 40 : 58} />}
      </div>
      <div style={{ padding: compact ? "8px 10px" : "12px 14px", display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 0 }}>
        <div className="mr" style={{ fontSize: compact ? 20 : 30, fontWeight: 700, lineHeight: 1.15 }}>{s.mr}</div>
        <div className="mr" style={{ fontSize: compact ? 13 : 17, color: "#57534E" }}>{mrSub}</div>
        <div style={{ borderTop: "1px solid #E4DFD8", margin: "4px 0" }} />
        {list.map((m) => (
          <div key={m.id} style={{ fontSize: compact ? 13 : 16, lineHeight: 1.3 }}>
            <b>{m.slots[slot] === 0.5 ? "½" : m.slots[slot]} × {m.name}</b>
            {!compact && m.look ? <div style={{ fontSize: 13, color: "#57534E" }}>{m.look}</div> : null}
          </div>
        ))}
        {!compact && <div style={{ marginTop: "auto", fontSize: 12, color: "#6B6560" }}>{parent?.name}</div>}
      </div>
    </div>
  );
}
