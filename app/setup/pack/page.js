"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, today } from "@/lib/store";
import { TopBar, Btn, Foot, Icon } from "@/components/ui";
import { pouchPlan, SLOT, mealLabel, addDays } from "@/lib/medicine";
import { LabelCard } from "@/components/label";

export default function Pack() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  const [i, setI] = useState(0);
  if (!ready) return null;
  const plan = pouchPlan(s.meds);
  // one step per (medicine, pouch)
  const ids = [...new Set(plan.slots.flatMap((p) => p.items.map((it) => it.id)))];
  const steps = ids.map((id) => {
    const parts = plan.slots.filter((p) => p.items.some((x) => x.id === id)).map((p) => ({ slot: p.slot, ...p.items.find((x) => x.id === id) }));
    return { id, name: parts[0].name, parts, total: parts.reduce((a, b) => a + b.total, 0) };
  });
  if (!steps.length) return <main className="screen"><TopBar /><p className="sub">No daily medicines to pack.</p></main>;
  const st = steps[Math.min(i, steps.length - 1)];
  const med = s.meds.find((m) => m.id === st.id);
  const last = i >= steps.length - 1;

  function done() {
    if (!last) return setI(i + 1);
    update((x) => ({ ...x, pouches: { packedOn: today(), packedUntil: addDays(today(), plan.days), skipped: false } }));
    router.push(s.callsStarted ? "/home" : "/setup/number");
  }

  return (
    <main className="screen">
      <TopBar right={<span className="small" style={{ minWidth: 92, textAlign: "right" }}>Medicine {i + 1} of {steps.length}</span>} />
      <div className="body">
        <div style={{ position: "relative", borderRadius: 20, overflow: "hidden", background: "#1B1A19", height: 230 }}>
          {(med?.stripImg != null ? s.photos?.[med.stripImg]?.src : s.stripsPhoto) ? (
            <>
              <img src={s.photos?.[med?.stripImg]?.src || s.stripsPhoto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: med?.stripBox ? 0.28 : 0.9 }} />
              {med?.stripBox && <Spot src={s.photos?.[med?.stripImg]?.src || s.stripsPhoto} box={med.stripBox} />}
            </>
          ) : (
            <img src="/img/fill-pouch.jpg" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          )}
          <span className="pill" style={{ position: "absolute", left: 12, bottom: 12, background: "var(--plum)", color: "#fff", height: 32, padding: "0 14px", fontSize: 15 }}>Pack this: {st.name}</span>
        </div>
        <h1 style={{ fontSize: 24, display: "flex", gap: 10, alignItems: "center" }}><Icon name="scissors" />{st.name} · cut {st.total}</h1>
        <p className="sub">{med?.look ? `${med.look}. ` : ""}Keep each tablet in its foil.</p>
        {st.parts.map((pt) => (
          <div key={pt.slot} style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ width: 200, flex: "none" }}><LabelCard slot={pt.slot} meds={s.meds} parent={s.parent} compact /></div>
            <div><div style={{ fontSize: 22, fontWeight: 700 }}>{pt.total}</div><div className="small">{mealLabel(pt.slot, med?.food)}<br />{pt.count} a day × {plan.days} days</div></div>
          </div>
        ))}
      </div>
      <Foot>
        <Btn kind="secondary" onClick={() => router.push(s.callsStarted ? "/home" : "/setup/number")}>Pause and finish later</Btn>
        <Btn onClick={done}>{last ? "All packed" : "Done, next medicine"}</Btn>
      </Foot>
    </main>
  );
}

function Spot({ src, box }) {
  const [y0, x0, y1, x1] = box.map((v) => v / 10);
  return (
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${src})`, backgroundSize: "cover", backgroundPosition: "center",
      clipPath: `inset(${y0}% ${100 - x1}% ${100 - y1}% ${x0}% round 10px)` }}>
      <div style={{ position: "absolute", left: `${x0}%`, top: `${y0}%`, width: `${x1 - x0}%`, height: `${y1 - y0}%`, border: "3px solid #fff", borderRadius: 10 }} />
    </div>
  );
}
