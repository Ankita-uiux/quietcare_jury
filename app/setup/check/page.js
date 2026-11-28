"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot, Icon, Sheet, CropView } from "@/components/ui";
import { patternText, SLOTS, SLOT } from "@/lib/medicine";

export default function Check() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  const [fix, setFix] = useState(null);     // med id
  const [purpose, setPurpose] = useState(null);
  const [edit, setEdit] = useState(null);   // med object copy
  if (!ready) return null;
  const meds = [...s.meds].sort((a, b) => (b.unclear && !b.confirmed ? 1 : 0) - (a.unclear && !a.confirmed ? 1 : 0));
  const open = meds.filter((m) => !m.confirmed);
  const needCheck = meds.filter((m) => m.unclear && !m.confirmed).length;

  const setMed = (id, patch) => update((st) => ({ ...st, meds: st.meds.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
  const removeMed = (id) => update((st) => ({ ...st, meds: st.meds.filter((m) => m.id !== id) }));

  return (
    <main className="screen">
      <TopBar step={1} />
      <div className="body">
        <h1>Check {meds.length} medicine{meds.length === 1 ? "" : "s"}</h1>
        <p className="sub">{needCheck ? `${needCheck} need${needCheck === 1 ? "s" : ""} your check. Tap ✓ on the rest.` : "Tap ✓ when each matches the prescription."}</p>
        {s.rx?.doctor && s.rx.doctor !== "Not specified" && <p className="small" style={{ margin: "-6px 0 0" }}>{[s.rx.doctor, s.rx.date].filter(Boolean).join(" · ")}</p>}

        {meds.map((m) => (
          <div key={m.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 10, outline: m.unclear && !m.confirmed ? "2px solid var(--alert)" : "none" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 600 }}>{m.name}{m.strength && !m.name.includes(m.strength.replace(/\s*mg/i, "")) ? ` ${m.strength}` : ""}</div>
                <div className="sub" style={{ fontSize: 15 }}>{patternText(m)} · {m.sos ? "as needed" : `${m.days} days`}</div>
                {s.stripsPhoto && <div className="small" style={{ display: "flex", gap: 4, alignItems: "center", color: m.stock != null ? "var(--ink-2)" : "var(--alert)" }}>{m.stock != null ? <><Icon name="check" size={14} />{m.stock} tablets in your photo{m.substitute ? ` · different brand: ${m.printedName}` : ""}</> : "Not in your medicines photo"}</div>}
                <div style={{ display: "flex", gap: 16, marginTop: 2 }}>
                  <button className="link" onClick={() => setPurpose(m.id)}>What’s it for?</button>
                  <button className="link" style={{ color: "var(--ink-2)" }} onClick={() => setEdit({ ...m })}>Edit</button>
                </div>
              </div>
              {!(m.unclear && !m.confirmed) && (
                <button className="circlebtn" aria-pressed={m.confirmed} aria-label={m.confirmed ? `${m.name} confirmed` : `Confirm ${m.name}`} onClick={() => setMed(m.id, { confirmed: !m.confirmed })}>
                  {m.confirmed && <Icon name="check" color="#fff" />}
                </button>
              )}
            </div>
            {m.unclear && !m.confirmed && (
              <div className="warn">
                <div style={{ display: "flex", gap: 8, alignItems: "center", color: "var(--alert)", fontWeight: 600 }}><Icon name="alert" size={18} /> {cap(m.unclear.field || "This line")} unclear</div>
                {(s.photos?.[m.img]?.src || s.rx?.photo) && m.box && <CropView src={s.photos?.[m.img]?.src || s.rx.photo} box={m.box} rotation={s.photos?.[m.img]?.rotation ?? s.rx.rotation ?? 0} height={70} />}
                <Btn kind="secondary" onClick={() => setFix(m.id)}>Fix this line</Btn>
              </div>
            )}
          </div>
        ))}

        <button className="link" style={{ alignSelf: "flex-start", display: "flex", gap: 6, alignItems: "center", textDecoration: "none" }}
          onClick={() => setEdit({ id: "new", name: "", strength: "", slots: { morning: 1, afternoon: 0, night: 0, bedtime: 0 }, food: "after", days: 30, sos: false, purpose: "", purposeMr: "", confirmed: true, source: "you" })}>
          <Icon name="plus" size={18} /> Add a missing medicine
        </button>
      </div>
      <Foot>
        <Btn disabled={open.length > 0} onClick={() => router.push("/setup/about")}>
          {open.length ? `${open.length} left to check` : `Confirm ${meds.length} medicine${meds.length === 1 ? "" : "s"}`}
        </Btn>
      </Foot>

      {/* Fix sheet */}
      <Sheet open={!!fix} onClose={() => setFix(null)} label="Fix this line">
        {fix && (() => {
          const m = s.meds.find((x) => x.id === fix);
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <h2>{m.unclear.question}</h2>
              {(s.photos?.[m.img]?.src || s.rx?.photo) && m.box && <CropView src={s.photos?.[m.img]?.src || s.rx.photo} box={m.box} rotation={s.photos?.[m.img]?.rotation ?? s.rx.rotation ?? 0} height={90} />}
              {m.unclear.weRead && <p className="small" style={{ margin: 0 }}>{m.unclear.weRead}</p>}
              <div className="list">
                {(m.unclear.options || []).map((o) => (
                  <button key={o} className="row" onClick={() => { setMed(m.id, applyAnswer(m, o)); setFix(null); }}>
                    <span className="dot" /> <span className="grow" style={{ fontSize: 16 }}>{o}</span>
                  </button>
                ))}
                <button className="row" onClick={() => { setFix(null); setEdit({ ...m }); }}>
                  <Icon name="edit" size={20} /> <span className="grow" style={{ fontSize: 16 }}>Something else — edit it</span>
                </button>
              </div>
              <p className="small" style={{ margin: 0 }}>Not sure? Ask the doctor or chemist before you confirm.</p>
            </div>
          );
        })()}
      </Sheet>

      {/* Purpose sheet */}
      <Sheet open={!!purpose} onClose={() => setPurpose(null)} label="What is it for">
        {purpose && (() => {
          const m = s.meds.find((x) => x.id === purpose);
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <h2>What is {m.name} for?</h2>
              {m.generic && <p className="small" style={{ margin: 0 }}>{m.generic}</p>}
              <div className="card" style={{ background: "var(--plum-tint)" }}>
                <div className="small">Commonly used for</div>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{m.purpose || "Not sure — ask the doctor"}</div>
              </div>
              <div className="field">
                <label className="label" htmlFor="pmr">What your parent hears if they ask</label>
                <input id="pmr" className="input mr" defaultValue={m.purposeMr} onBlur={(e) => setMed(m.id, { purposeMr: e.target.value })} />
              </div>
              <p className="small" style={{ margin: 0 }}>AI suggestion. The doctor may have prescribed it for a different reason.</p>
              <Btn onClick={() => setPurpose(null)}>Done</Btn>
            </div>
          );
        })()}
      </Sheet>

      {/* Edit sheet */}
      <Sheet open={!!edit} onClose={() => setEdit(null)} label="Edit medicine">
        {edit && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h2>{edit.id === "new" ? "Add a medicine" : "Edit medicine"}</h2>
            <div className="field"><label className="label" htmlFor="en">Name on the strip</label><input id="en" className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Telma 40" /></div>
            <div className="label">How many, when</div>
            <div className="list">
              {SLOTS.map((sl) => (
                <div key={sl} className="row" style={{ cursor: "default" }}>
                  <span className="grow" style={{ fontSize: 16 }}>{SLOT[sl].en}</span>
                  <Stepper value={edit.slots[sl]} onChange={(v) => setEdit({ ...edit, slots: { ...edit.slots, [sl]: v } })} label={SLOT[sl].en} />
                </div>
              ))}
            </div>
            <div className="label">Food</div>
            <div className="chips">
              {[["before", "Before food"], ["after", "After food"], ["with", "With food"]].map(([k, l]) => (
                <button key={k} className="chip" aria-pressed={edit.food === k} onClick={() => setEdit({ ...edit, food: k })}>{l}</button>
              ))}
            </div>
            <div className="grid2">
              <div className="field"><label className="label" htmlFor="ed">Days</label><input id="ed" className="input" type="number" inputMode="numeric" value={edit.days} onChange={(e) => setEdit({ ...edit, days: +e.target.value })} /></div>
              <div className="field"><span className="label">Only when needed</span><button className="chip" aria-pressed={edit.sos} onClick={() => setEdit({ ...edit, sos: !edit.sos })} style={{ height: 52 }}>{edit.sos ? "Yes, SOS" : "No, daily"}</button></div>
            </div>
            <Btn disabled={!edit.name.trim()} onClick={() => {
              if (edit.id === "new") update((st) => ({ ...st, meds: [...st.meds, { ...edit, id: "m" + Date.now(), confirmed: true }] }));
              else setMed(edit.id, { ...edit, unclear: null, confirmed: true });
              setEdit(null);
            }}>Save</Btn>
            {edit.id !== "new" && <Btn kind="tertiary" onClick={() => { removeMed(edit.id); setEdit(null); }} style={{ color: "var(--alert)" }}>Remove this medicine</Btn>}
          </div>
        )}
      </Sheet>
    </main>
  );
}

function Stepper({ value, onChange, label }) {
  const v = Number(value) || 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <button className="iconbtn" style={{ background: "var(--sunken)" }} aria-label={`Fewer ${label}`} onClick={() => onChange(Math.max(0, v - 0.5))}>−</button>
      <span style={{ minWidth: 28, textAlign: "center", fontWeight: 600, fontSize: 17 }} aria-live="polite">{v === 0.5 ? "½" : v}</span>
      <button className="iconbtn" style={{ background: "var(--sunken)" }} aria-label={`More ${label}`} onClick={() => onChange(v + 0.5)}>+</button>
    </div>
  );
}

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Turn a chosen answer like "1 before dinner" / "No night dose" into structured changes
function applyAnswer(m, ans) {
  const a = ans.toLowerCase();
  const patch = { unclear: null, confirmed: true };
  const slots = { ...m.slots };
  const slotWord = /breakfast|morning/.test(a) ? "morning" : /lunch|afternoon/.test(a) ? "afternoon" : /bed/.test(a) ? "bedtime" : /dinner|night/.test(a) ? "night" : null;
  if (/^no |none|not /.test(a) && slotWord) { slots[slotWord] = 0; patch.slots = slots; return patch; }
  const n = a.match(/(\d+(\.\d+)?|½|half)/);
  if (slotWord) { slots[slotWord] = n ? (n[1] === "½" || n[1] === "half" ? 0.5 : +n[1]) : slots[slotWord] || 1; patch.slots = slots; }
  if (/before/.test(a)) patch.food = "before"; else if (/with/.test(a)) patch.food = "with"; else if (/after/.test(a)) patch.food = "after";
  const d = a.match(/(\d+)\s*days?/); if (d) patch.days = +d[1];
  const mg = a.match(/(\d+(\.\d+)?)\s*mg/); if (mg) patch.strength = mg[1] + " mg";
  return patch;
}
