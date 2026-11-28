"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, setState } from "@/lib/store";
import { TopBar, Btn, Foot, Icon, Spinner, photoToPayload, readJson } from "@/components/ui";
import { patternText } from "@/lib/medicine";

const key = (n = "") => n.toLowerCase().replace(/^(tab|cap|syp|inj)\.?\s+/, "").replace(/[^a-z0-9]/g, "");
const base = (n = "") => key(n).replace(/\d+$/, "");

// Compare the new prescription with the current medicines
function diff(oldMeds, newMeds) {
  const added = [], changed = [], same = [];
  const used = new Set();
  for (const n of newMeds) {
    const o = oldMeds.find((m) => key(m.name) === key(n.name)) || oldMeds.find((m) => base(m.name) === base(n.name));
    if (!o) { added.push(n); continue; }
    used.add(o.id);
    const before = patternText(o), after = patternText(n);
    if (before !== after || key(o.name) !== key(n.name)) changed.push({ o, n, before, after });
    else same.push({ o, n });
  }
  const gone = oldMeds.filter((m) => !used.has(m.id));
  return { added, changed, same, gone };
}

export default function NewRx() {
  const [s, , ready] = useStore();
  const router = useRouter();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState(null); // { rx, meds, d }
  const [keep, setKeep] = useState({}); // gone med id -> "yes" | "no" | "ask"
  if (!ready) return null;

  async function onFile(e) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setBusy(true); setErr("");
    try {
      const p = await photoToPayload(f, 1600, 1400);
      const r = await fetch("/api/read-prescription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images: [{ data: p.data, mime: p.mime }] }) });
      const j = await readJson(r);
      if (!r.ok || j.error) throw new Error(j.error || "Could not read it.");
      setRes({ rx: { doctor: j.doctor, date: j.date, clinic: j.clinic, photo: p.preview, rotation: j.rotation || 0 }, meds: j.meds, d: diff(s.meds, j.meds) });
    } catch (e2) { setErr(String(e2.message || e2)); }
    setBusy(false);
  }

  function confirm() {
    const { d } = res;
    const keepOld = d.gone.filter((m) => keep[m.id] === "yes" || keep[m.id] === "ask");
    setState((st) => ({ ...st,
      rx: res.rx,
      labelsPrinted: false,
      pouches: { packedOn: null, packedUntil: null, skipped: false },
      meds: [
        ...res.meds.map((n) => { const o = st.meds.find((m) => base(m.name) === base(n.name)); return { ...n, confirmed: !n.unclear, stock: o?.stock ?? null, look: o?.look, lookMr: o?.lookMr }; }),
        ...keepOld.map((m) => ({ ...m, askDoctor: keep[m.id] === "ask" })),
      ],
    }));
    router.push(res.meds.some((m) => m.unclear) ? "/setup/check" : "/labels");
  }

  if (busy) return (
    <main className="screen"><TopBar back={false} /><div className="body">
      <h1>Reading the new prescription</h1>
      <div className="card" style={{ display: "flex", gap: 12, alignItems: "center" }}><Spinner /> Comparing with the current medicines</div>
    </div></main>
  );

  if (!res) return (
    <main className="screen">
      <TopBar />
      <div className="body">
        <div className="hero" style={{ height: 220 }}><img src="/img/rx.jpg" alt="" /></div>
        <h1>New prescription</h1>
        <p className="sub">After a doctor visit. We’ll show what changed.</p>
        {err && <p className="err" role="alert">{err}</p>}
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      </div>
      <Foot>
        <div className="grid2">
          <Btn kind="secondary" onClick={() => { input.current.removeAttribute("capture"); input.current.click(); input.current.setAttribute("capture", "environment"); }}><Icon name="gallery" /> Gallery</Btn>
          <Btn onClick={() => input.current?.click()}><Icon name="camera" color="#fff" /> Camera</Btn>
        </div>
      </Foot>
    </main>
  );

  const { d } = res;
  const n = d.added.length + d.changed.length + d.gone.length;
  const goneOpen = d.gone.filter((m) => !keep[m.id]).length;
  const Tag = ({ t, c }) => <span className="pill" style={{ background: c, color: "var(--ink)", alignSelf: "flex-start" }}>{t}</span>;

  return (
    <main className="screen">
      <TopBar />
      <div className="body">
        <h1>{n ? `${n} change${n > 1 ? "s" : ""}` : "No changes"}{res.rx.doctor && res.rx.doctor !== "Not specified" ? ` from ${res.rx.doctor}` : ""}</h1>
        {res.rx.date && <p className="small" style={{ margin: 0 }}>{res.rx.date} · compared with the current medicines</p>}
        {(d.added.length > 0 || d.changed.length > 0) && (
          <div className="list">
            {d.added.map((m) => (
              <div key={m.id} className="row" style={{ cursor: "default", flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                <Tag t="Added" c="var(--afternoon-t)" /><b>{m.name}</b><span className="small">{patternText(m)} · {m.days} days</span>
              </div>
            ))}
            {d.changed.map(({ o, n: m, before, after }) => (
              <div key={m.id} className="row" style={{ cursor: "default", flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                <Tag t="Changed" c="var(--morning-t)" /><b>{o.name === m.name ? m.name : `${o.name} → ${m.name}`}</b>
                <span className="small" style={{ textDecoration: before !== after ? "line-through" : "none" }}>{before !== after ? before : ""}</span>
                <span className="small">{after}</span>
              </div>
            ))}
          </div>
        )}
        {d.gone.map((m) => (
          <div key={m.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Tag t="Not on the new one" c="var(--sunken)" />
            <b style={{ fontSize: 17 }}>Is {s.parent.name || "your parent"} still taking {m.name}?</b>
            <div className="chips">
              {[["yes", "Yes"], ["no", "No, stop it"], ["ask", "Ask doctor"]].map(([k, l]) => (
                <button key={k} className="chip" aria-pressed={keep[m.id] === k} onClick={() => setKeep({ ...keep, [m.id]: k })}>{l}</button>
              ))}
            </div>
          </div>
        ))}
        {d.same.length > 0 && <p className="small">Unchanged: {d.same.map((x) => x.n.name).join(", ")}</p>}
      </div>
      <Foot>
        <Btn disabled={goneOpen > 0} onClick={confirm}>{goneOpen ? `Answer ${goneOpen} question${goneOpen > 1 ? "s" : ""}` : "Confirm changes"}</Btn>
      </Foot>
    </main>
  );
}
