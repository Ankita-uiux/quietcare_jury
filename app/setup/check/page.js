"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot, Icon, Sheet, CropView } from "@/components/ui";
import { patternText, SLOTS, SLOT, mealLabel } from "@/lib/medicine";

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

  const matched = meds.filter((m) => m.stock != null).length;
  const showStock = !!s.stripsPhoto && matched > 0;
  const ok = meds.filter((m) => m.confirmed).length;
  const confirmAll = () => update((st) => ({ ...st, meds: st.meds.map((m) => (m.unclear ? m : { ...m, confirmed: true })) }));
  const TimeChip = ({ slot, n, food }) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, background: SLOT[slot].tint, borderRadius: 999, padding: "4px 10px 4px 6px", fontSize: 14, fontWeight: 600 }}>
      <Icon name={slot} size={16} color={SLOT[slot].colour} />{n === 0.5 ? "½" : n} {mealLabel(slot, food).toLowerCase()}
    </span>
  );

  return (
    <main className="screen">
      <TopBar step={1} />
      <div className="body">
        <h1>Is this what the doctor wrote?</h1>
        <p className="sub">{needCheck ? `Fix ${needCheck} unclear line${needCheck > 1 ? "s" : ""}, then tap ✓ on the rest.` : "Tap ✓ on each one that matches."}</p>
        {s.stripsPhoto && (() => {
          const daily = meds.filter((m) => !m.sos);
          const missing = daily.filter((m) => m.stock == null);
          const extras = (s.extras || []).filter(Boolean);
          if (!missing.length && !extras.length) return (
            <div className="card" style={{ display: "flex", gap: 12, alignItems: "center", padding: 12 }}>
              <img src={s.stripsPhoto} alt="" style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover" }} />
              <span style={{ fontSize: 15 }}><b>All {daily.length} found</b> in your medicines photo.</span>
            </div>
          );
          const none = missing.length === daily.length;
          return (
            <div className="card" style={{ background: "var(--alert-tint)", display: "flex", flexDirection: "column", gap: 10, padding: 14 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <img src={s.stripsPhoto} alt="" style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", flex: "none" }} />
                <div style={{ fontSize: 15, lineHeight: 1.4 }}>
                  <b style={{ color: "var(--alert)" }}>{none ? "Your medicines photo doesn’t match this prescription" : `${missing.length} not in your medicines photo`}</b>
                  {!none && <div>{missing.map((m) => m.name).join(", ")}</div>}
                  {extras.length > 0 && <div className="small" style={{ marginTop: 4 }}>In the photo but not prescribed: {extras.join(", ")}</div>}
                  <div className="small" style={{ marginTop: 4 }}>{none ? "Did you pick the wrong photo?" : "Buy them, or add them to the photo."}</div>
                </div>
              </div>
              <Btn kind="secondary" className="btn-small" style={{ width: "100%" }} onClick={() => router.push("/setup/strips")}><Icon name="camera" size={18} /> Retake medicines photo</Btn>
            </div>
          );
        })()}

        {meds.map((m) => {
          const unclear = m.unclear && !m.confirmed;
          return (
          <div key={m.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 10, outline: unclear ? "2px solid var(--alert)" : "none" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <span style={{ fontSize: 19, fontWeight: 700 }}>{m.name}</span>
                  <button onClick={() => setPurpose(m.id)} aria-label={`What is ${m.name} for?`} style={{ width: 40, height: 40, margin: "-8px 0", border: 0, background: "none", display: "grid", placeItems: "center", cursor: "pointer", color: "var(--plum)" }}><Icon name="info" size={20} /></button>
                </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {m.sos ? <span className="small">{patternText(m)}</span> : SLOTS.filter((sl) => m.slots?.[sl]).map((sl) => <TimeChip key={sl} slot={sl} n={m.slots[sl]} food={m.food} />)}
                </div>
                <div className="small" style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {!m.sos && <span>{m.days} days</span>}
                  {showStock && <span style={{ color: m.stock != null ? "var(--ink-2)" : "var(--alert)" }}>{m.stock != null ? `✓ ${m.stock} in your photo` : "Not in your photo"}</span>}
                  
                  <button className="link" style={{ fontSize: 13, padding: 0, color: "var(--ink-2)" }} onClick={() => setEdit({ ...m })}>Edit</button>
                </div>
              </div>
              {!unclear && (
                <button className="circlebtn" aria-pressed={m.confirmed} aria-label={m.confirmed ? `${m.name} confirmed` : `Confirm ${m.name}`} onClick={() => setMed(m.id, { confirmed: !m.confirmed })}>
                  {m.confirmed && <Icon name="check" color="#fff" />}
                </button>
              )}
            </div>
            {unclear ? (
              <div className="warn">
                <div style={{ display: "flex", gap: 8, alignItems: "center", color: "var(--alert)", fontWeight: 600 }}><Icon name="alert" size={18} /> {cap(m.unclear.field || "This line")} unclear</div>
                {(s.photos?.[m.img]?.src || s.rx?.photo) && m.box && <CropView src={s.photos?.[m.img]?.src || s.rx.photo} box={m.box} rotation={s.photos?.[m.img]?.rotation ?? s.rx.rotation ?? 0} height={70} />}
                <Btn kind="secondary" onClick={() => setFix(m.id)}>Fix this line</Btn>
              </div>
            ) : null}
          </div>
        );})}

        <button className="link" style={{ alignSelf: "flex-start", display: "flex", gap: 6, alignItems: "center", textDecoration: "none" }}
          onClick={() => setEdit({ id: "new", name: "", strength: "", slots: { morning: 1, afternoon: 0, night: 0, bedtime: 0 }, food: "after", days: 30, sos: false, purpose: "", purposeMr: "", confirmed: true, source: "you" })}>
          <Icon name="plus" size={18} /> Add a missing medicine
        </button>
      </div>
      <Foot>
        <Btn disabled={open.length > 0} onClick={() => router.push("/setup/about")}>
          {needCheck ? `Fix ${needCheck} line${needCheck > 1 ? "s" : ""} to continue` : open.length ? `${ok} of ${meds.length} checked` : "Continue"}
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
            <div className="label">How often</div>
            <div className="chips" role="radiogroup" aria-label="How often">
              <button className="chip" role="radio" aria-checked={!edit.sos} aria-pressed={!edit.sos} onClick={() => setEdit({ ...edit, sos: false })}>Every day</button>
              <button className="chip" role="radio" aria-checked={edit.sos} aria-pressed={edit.sos} onClick={() => setEdit({ ...edit, sos: true })}>Only when needed</button>
            </div>
            {edit.sos ? (
              <div className="field"><label className="label" htmlFor="sn">When to take it</label><input id="sn" className="input" value={edit.sosNote || ""} placeholder="e.g. if fever or pain, max 3 a day" onChange={(e) => setEdit({ ...edit, sosNote: e.target.value })} /><span className="small">No daily calls for this one. It goes in the dashed “only when needed” pouch.</span></div>
            ) : (<>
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
            <div className="chips" role="radiogroup" aria-label="Food">
              {[["before", "Before food"], ["after", "After food"], ["with", "With food"]].map(([k, l]) => (
                <button key={k} className="chip" role="radio" aria-checked={edit.food === k} aria-pressed={edit.food === k} onClick={() => setEdit({ ...edit, food: k })}>{l}</button>
              ))}
            </div>
            <div className="field" style={{ maxWidth: 160 }}><label className="label" htmlFor="ed">For how many days</label><input id="ed" className="input" type="number" inputMode="numeric" value={edit.days} onChange={(e) => setEdit({ ...edit, days: +e.target.value })} /></div>
            </>)}
            <Btn disabled={!edit.name.trim()} onClick={() => {
              if (edit.id === "new") update((st) => ({ ...st, meds: [...st.meds, { ...edit, id: "m" + Date.now(), confirmed: true }] }));
              else setMed(edit.id, { ...edit, unclear: null, confirmed: true });
              setEdit(null);
            }}>Save</Btn>
            {edit.id !== "new" && <Btn kind="secondary" onClick={() => { removeMed(edit.id); setEdit(null); }} style={{ color: "var(--alert)" }}>Remove this medicine</Btn>}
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
