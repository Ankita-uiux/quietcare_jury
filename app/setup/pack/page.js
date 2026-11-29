"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, today } from "@/lib/store";
import { TopBar, Btn, Foot, Icon } from "@/components/ui";
import { pouchPlan, SLOT, addDays } from "@/lib/medicine";
import { LabelCard } from "@/components/label";

// Pack pouch by pouch: pick the pouch with this label, put these strips in.
export default function Pack() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  const [i, setI] = useState(0);
  const [done, setDone] = useState({});
  if (!ready) return null;
  const plan = pouchPlan(s.meds);
  const pouches = plan.slots;
  if (!pouches.length) return <main className="screen"><TopBar /><p className="sub">No daily medicines to pack.</p></main>;
  const p = pouches[Math.min(i, pouches.length - 1)];
  const last = i >= pouches.length - 1;
  const allIn = p.items.every((it) => done[it.id]);
  const meds = Object.fromEntries(s.meds.map((m) => [m.id, m]));
  const leave = () => router.push(s.callsStarted ? "/home" : "/setup/number");

  function next() {
    if (!last) { setI(i + 1); setDone({}); window.scrollTo(0, 0); return; }
    update((x) => ({ ...x, pouches: { packedOn: today(), packedUntil: addDays(today(), plan.days), skipped: false } }));
    leave();
  }

  const photo = s.stripsPhoto;
  const boxes = p.items.map((it) => meds[it.id]?.stripBox).filter(Boolean);

  return (
    <main className="screen">
      <TopBar right={<span className="small" style={{ minWidth: 92, textAlign: "right" }}>Pouch {i + 1} of {pouches.length}</span>} />
      <div className="body">
        <h1>Fill the {SLOT[p.slot].en.toLowerCase()} pouch</h1>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: "0 0 200px" }}><LabelCard slot={p.slot} meds={s.meds} parent={s.parent} compact /></div>
          <span className="sub" style={{ fontSize: 15 }}>Put these strips in the pouch with this label</span>
        </div>

        {photo ? (
          <div style={{ position: "relative", borderRadius: 20, overflow: "hidden", background: "#1B1A19" }}>
            <img src={photo} alt="Your medicines, with the ones for this pouch highlighted" style={{ width: "100%", display: "block", opacity: boxes.length ? 0.25 : 0.6 }} />
            {p.items.map((it, k) => {
              const b = meds[it.id]?.stripBox; if (!b) return null;
              return <Spot key={it.id} src={photo} box={b} n={k + 1} done={false} />;
            })}
            {boxes.length === 0 && <div style={{ position: "absolute", left: 12, right: 12, bottom: 12, background: "rgba(255,255,255,.95)", borderRadius: 12, padding: "10px 12px", fontSize: 14 }}>These medicines aren’t in your photo. Find them by name below.</div>}
          </div>
        ) : null}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {p.items.map((it, k) => (
            <span key={it.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--surface)", borderRadius: 999, padding: "4px 12px 4px 4px", fontSize: 15 }}>
              <span style={{ width: 24, height: 24, borderRadius: 12, background: "var(--plum)", color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 13 }}>{k + 1}</span>
              <b>{it.name}</b><span className="small">× {it.total}</span>
            </span>
          ))}
        </div>
        <p className="small" style={{ margin: 0, display: "flex", gap: 6, alignItems: "center" }}><Icon name="scissors" size={16} /> Keep each tablet in its foil.</p>
      </div>
      <Foot>
        <Btn kind="secondary" onClick={leave}>Pause and finish later</Btn>
        <Btn onClick={next}>{last ? "All pouches done" : `Pouch done · next: ${SLOT[pouches[i + 1].slot].en.toLowerCase()}`}</Btn>
      </Foot>
    </main>
  );
}

function Spot({ src, box, n, done }) {
  const [y0, x0, y1, x1] = box.map((v) => v / 10);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${src})`, backgroundSize: "100% 100%", opacity: done ? 0.35 : 1, clipPath: `inset(${y0}% ${100 - x1}% ${100 - y1}% ${x0}% round 10px)` }} />
      <div style={{ position: "absolute", left: `${x0}%`, top: `${y0}%`, width: `${x1 - x0}%`, height: `${y1 - y0}%`, border: `3px solid ${done ? "rgba(255,255,255,.4)" : "#fff"}`, borderRadius: 10 }} />
      <span style={{ position: "absolute", left: `calc(${x0}% - 6px)`, top: `calc(${y0}% - 6px)`, width: 30, height: 30, borderRadius: 15, background: done ? "#fff" : "var(--plum)", color: done ? "var(--plum)" : "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 15, boxShadow: "0 2px 6px rgba(0,0,0,.3)" }}>
        {done ? "✓" : n}
      </span>
    </>
  );
}
