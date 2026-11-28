"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot, Icon, Spinner, Sheet, photoToPayload, readJson } from "@/components/ui";
import { dosesPerDay, daysLeft } from "@/lib/medicine";
import { identify, DEMO_MEDS } from "@/lib/demo";

export default function Strips() {
  const t = useT();
  const [s, update, ready] = useStore();
  const router = useRouter();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null); // items from AI
  const [edit, setEdit] = useState(null);
  if (!ready) return null;

  async function onFile(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true); setErr("");
    try {
      const p = await photoToPayload(f);
      update({ stripsPhoto: p.preview });
      const key = await identify(p.preview);
      let json;
      if (key && DEMO_MEDS[key]) { json = { items: DEMO_MEDS[key].map((x) => ({ ...x, printedName: x.printedName || x.matches })) }; update({ stripsPhoto: `/demo/${key}.jpg` }); await new Promise((r) => setTimeout(r, 1200)); }
      else {
        const res = await fetch("/api/read-strips", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images: [{ data: p.data, mime: p.mime }], names: s.meds.map((m) => m.name) }) });
        json = await readJson(res);
        if (!res.ok) throw new Error(json.error || "Could not read the photo.");
      }
      // merge onto meds
      update((st) => ({
        ...st,
        extras: (json.items || []).filter((it) => !it.matches).map((it) => it.printedName),
        meds: st.meds.map((m0) => { const m = { ...m0, stock: null, stripBox: null, substitute: false };
          const hit = (json.items || []).find((it) => it.matches && it.matches.toLowerCase() === m0.name.toLowerCase());
          return hit ? { ...m, stock: Number.isFinite(+hit.tabletsLeft) ? +hit.tabletsLeft : m.stock ?? null, look: hit.look || m.look, lookMr: hit.lookMr || m.lookMr, printedName: hit.printedName, substitute: !!hit.substitute, stripBox: hit.box || null } : { ...m, missing: true };
        }),
      }));
      setResult(json.items || []);
    } catch (e2) { setErr(String(e2.message || e2)); }
    setBusy(false);
  }

  const daily = s.meds.filter((m) => !m.sos);
  const found = s.meds.filter((m) => m.stock != null);
  const extras = (result || []).filter((it) => !it.matches);

  return (
    <main className="screen">
      <TopBar />
      <div className="body">
        {!s.stripsPhoto && !busy ? (
          <>
            <h1>{t("Photo of the medicines")}</h1>
            <p className="sub">{t("All strips flat, names facing up.")}</p>
            <button onClick={() => input.current?.click()} className="hero" style={{ height: 300, border: "2px dashed var(--lilac)", cursor: "pointer", padding: 0 }}>
              <img src="/img/photo-strips.jpg" alt="" />
            </button>
          </>
        ) : busy ? (
          <>
            <h1>Matching your strips</h1>
            <img src={s.stripsPhoto} alt="Your medicines" className="photo" style={{ height: 300 }} />
            <div className="card" style={{ display: "flex", gap: 12, alignItems: "center" }}><Spinner /> Finding each medicine and counting tablets</div>
          </>
        ) : (
          <>
            <h1>We found {found.length} of {daily.length}</h1>
            <img src={s.stripsPhoto} alt="Your medicines" className="photo" style={{ height: 200 }} />
            <div className="list">
              {s.meds.map((m) => (
                <button key={m.id} className="row" onClick={() => setEdit({ id: m.id, stock: m.stock ?? "", look: m.look || "" })}>
                  {m.stock != null ? <span className="check"><Icon name="check" size={14} color="#fff" /></span> : <span style={{ color: "var(--alert)" }}><Icon name="alert" /></span>}
                  <span className="grow">
                    <div style={{ fontWeight: 600 }}>{m.name}</div>
                    <div className="small">
                      {m.stock != null ? `${m.stock} tablets · ${daysLeft(m) ?? "—"} days` : m.sos ? "Only when needed · add if you have it" : "Not in the photo · tap to add"}
                      {m.substitute ? ` · different brand: ${m.printedName}` : ""}
                    </div>
                  </span>
                  <Icon name="edit" size={18} color="var(--ink-3)" />
                </button>
              ))}
            </div>
            {extras.length > 0 && <p className="small">Also in the photo, not on this prescription: {extras.map((x) => x.printedName).join(", ")}.</p>}
            <div style={{ display: "flex", gap: 18 }}><button className="link" style={{ textDecoration: "none" }} onClick={() => input.current?.click()}>Retake photo</button><button className="link" style={{ textDecoration: "none" }} onClick={() => { input.current.removeAttribute("capture"); input.current.click(); input.current.setAttribute("capture", "environment"); }}>{t("Choose from gallery")}</button></div>
          </>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      </div>
      <Foot>
        {!s.stripsPhoto ? (
          <>
            <div className="grid2">
              <Btn kind="secondary" onClick={() => { input.current.removeAttribute("capture"); input.current.click(); input.current.setAttribute("capture", "environment"); }}><Icon name="gallery" /> Gallery</Btn>
              <Btn onClick={() => input.current?.click()}><Icon name="camera" color="#fff" /> Camera</Btn>
            </div>
            <Btn kind="secondary" onClick={() => router.push(s.callsStarted ? "/home" : "/setup/about")}>{t("I’ll do this later")}</Btn>
          </>
        ) : !busy && (
          <Btn onClick={() => router.push(s.callsStarted ? "/home" : "/setup/check")}>{found.length < daily.length ? "Continue anyway" : "Counts look right"}</Btn>
        )}
      </Foot>

      <Sheet open={!!edit} onClose={() => setEdit(null)} label="Tablets left">
        {edit && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h2>{s.meds.find((m) => m.id === edit.id)?.name}</h2>
            <div className="field"><label className="label" htmlFor="st">Tablets you have</label><input id="st" className="input" type="number" inputMode="numeric" value={edit.stock} onChange={(e) => setEdit({ ...edit, stock: e.target.value })} /></div>
            <div className="field"><label className="label" htmlFor="lk">How it looks (said on the call)</label><input id="lk" className="input" value={edit.look} placeholder="e.g. silver strip, white round" onChange={(e) => setEdit({ ...edit, look: e.target.value })} /></div>
            <Btn onClick={() => { update((st) => ({ ...st, meds: st.meds.map((m) => m.id === edit.id ? { ...m, stock: edit.stock === "" ? null : +edit.stock, look: edit.look, missing: false } : m) })); setEdit(null); }}>Save</Btn>
          </div>
        )}
      </Sheet>
    </main>
  );
}
