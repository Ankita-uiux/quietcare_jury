"use client";
import { useT } from "@/lib/i18n";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar, Btn, Foot, Icon, photoToPayload, Spinner, readJson } from "@/components/ui";
import { setState } from "@/lib/store";

const STEPS = ["Reading the medicines", "Reading strengths and timings", "Checking for unclear lines"];

export default function PrescriptionPhoto() {
  const t = useT();
  const input = useRef(null);
  const router = useRouter();
  const [pages, setPages] = useState([]); // [{data,mime,preview}]
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");

  async function onFile(e) {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    const out = [];
    for (const f of files) out.push(await photoToPayload(f, 1600, 1400));
    setPages((p) => [...p, ...out].slice(0, 4));
    setErr("");
  }

  async function read() {
    setBusy(true); setErr(""); setStep(0);
    const t1 = setTimeout(() => setStep(1), 3500), t2 = setTimeout(() => setStep(2), 9000);
    try {
      const res = await fetch("/api/read-prescription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images: pages.map(({ data, mime }) => ({ data, mime })) }) });
      const json = await readJson(res);
      if (!res.ok) throw new Error(json.error || "Could not read the photo.");
      if (!json.meds?.length) throw new Error("No medicines found. Try a clearer, closer photo in good light.");
      setState((s) => ({ ...s, rx: { doctor: json.doctor, clinic: json.clinic, date: json.date, patient: json.patient, photo: pages[0].preview, rotation: json.rotation || 0, model: json.model }, meds: json.meds }));
      router.push("/setup/check");
    } catch (e) {
      setErr(String(e.message || e));
      setBusy(false);
    } finally { clearTimeout(t1); clearTimeout(t2); }
  }

  if (busy) {
    return (
      <main className="screen">
        <TopBar back={false} />
        <div className="body">
          <img src={pages[0].preview} alt="Your prescription" className="photo" style={{ height: 260 }} />
          <h1>{t("Reading the prescription")}</h1>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: 14 }} aria-live="polite">
            {STEPS.map((t, i) => (
              <div key={t} style={{ display: "flex", gap: 12, alignItems: "center", color: i > step ? "var(--ink-3)" : "var(--ink)" }}>
                {i < step ? <span className="check"><Icon name="check" size={14} color="#fff" /></span> : i === step ? <Spinner /> : <span className="dot" />}
                <span style={{ fontSize: 16 }}>{t}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="screen">
      <TopBar step={1} />
      <div className="body">
        <h1>{t("Photo of the prescription")}</h1>
        <p className="sub">{t("Fit the whole page. Good light, no shadow.")}</p>
        {pages.length ? (
          <div style={{ display: "grid", gridTemplateColumns: pages.length > 1 ? "1fr 1fr" : "1fr", gap: 10 }}>
            {pages.map((p, i) => (
              <div key={i} style={{ position: "relative" }}>
                <img src={p.preview} alt={`Page ${i + 1}`} className="photo" style={{ height: pages.length > 1 ? 200 : 360, objectFit: "contain", background: "#fff" }} />
                <button className="iconbtn" aria-label={`Remove page ${i + 1}`} onClick={() => setPages((ps) => ps.filter((_, j) => j !== i))} style={{ position: "absolute", top: 8, right: 8, width: 36, height: 36 }}>
                  <Icon name="close" size={18} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <button onClick={() => input.current?.click()} className="hero" style={{ height: 300, border: "2px dashed var(--lilac)", cursor: "pointer" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <img src="/img/rx.jpg" alt="" style={{ height: 180, borderRadius: 16 }} />
              <span style={{ fontWeight: 600, color: "var(--plum)" }}>Tap to take a photo</span>
            </div>
          </button>
        )}
        {pages.length > 0 && pages.length < 4 && (
          <button className="link" onClick={() => input.current?.click()} style={{ alignSelf: "flex-start", display: "flex", gap: 6, alignItems: "center", textDecoration: "none" }}>
            <Icon name="plus" size={18} /> Add another page
          </button>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <input ref={input} type="file" accept="image/*" capture="environment" multiple hidden onChange={onFile} />
      </div>
      <Foot>
        {pages.length ? (
          <Btn onClick={read}>{pages.length > 1 ? `Read ${pages.length} pages` : t("Read prescription")}</Btn>
        ) : (
          <>
            <Btn kind="secondary" onClick={() => { input.current.removeAttribute("capture"); input.current.click(); input.current.setAttribute("capture", "environment"); }}>{t("Choose from gallery")}</Btn>
            <Btn onClick={() => input.current?.click()}><Icon name="camera" color="#fff" /> Take photo</Btn>
          </>
        )}
      </Foot>
    </main>
  );
}
