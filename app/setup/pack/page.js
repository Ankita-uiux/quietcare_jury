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
        <p className="sub">Take the pouch with this label. Put these {p.items.length} in it.</p>
        <div style={{ maxWidth: 300 }}><LabelCard slot={p.slot} meds={s.meds} parent={s.parent} compact /></div>

        {photo && boxes.length > 0 && (
          <div style={{ position: "relative", borderRadius: 20, overflow: "hidden", background: "#1B1A19" }}>
            <img src={photo} alt="" style={{ width: "100%", display: "block", opacity: 0.3 }} />
            {boxes.map((b, k) => <Spot key={k} src={photo} box={b} />)}
          </div>
        )}

        <div className="list">
          {p.items.map((it) => {
            const m = meds[it.id];
            return (
              <button key={it.id} className="row" onClick={() => setDone({ ...done, [it.id]: !done[it.id] })} aria-pressed={!!done[it.id]}>
                <span className="grow">
                  <div style={{ fontWeight: 700, fontSize: 17 }}>{it.name}</div>
                  <div className="small">Cut {it.total} {it.total === 1 ? "tablet" : "tablets"}{m?.look ? ` · ${m.look}` : ""}</div>
                </span>
                <span className="circlebtn" aria-hidden="true" style={done[it.id] ? { background: "var(--plum)", borderColor: "var(--plum)" } : {}}>
                  {done[it.id] && <Icon name="check" color="#fff" />}
                </span>
              </button>
            );
          })}
        </div>
        <p className="small" style={{ margin: 0, display: "flex", gap: 6, alignItems: "center" }}><Icon name="scissors" size={16} /> Keep each tablet in its foil. Tap a medicine once it is in.</p>
      </div>
      <Foot>
        <Btn kind="secondary" onClick={leave}>Pause and finish later</Btn>
        <Btn disabled={!allIn} onClick={next}>{allIn ? (last ? "All pouches done" : `Next: ${SLOT[pouches[i + 1].slot].en.toLowerCase()} pouch`) : `${p.items.filter((it) => done[it.id]).length} of ${p.items.length} in the pouch`}</Btn>
      </Foot>
    </main>
  );
}

function Spot({ src, box }) {
  const [y0, x0, y1, x1] = box.map((v) => v / 10);
  return (
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${src})`, backgroundSize: "100% 100%", clipPath: `inset(${y0}% ${100 - x1}% ${100 - y1}% ${x0}% round 10px)` }}>
      <div style={{ position: "absolute", left: `${x0}%`, top: `${y0}%`, width: `${x1 - x0}%`, height: `${y1 - y0}%`, border: "3px solid #fff", borderRadius: 10 }} />
    </div>
  );
}
