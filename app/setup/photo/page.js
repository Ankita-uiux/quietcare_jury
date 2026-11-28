"use client";
import { useT } from "@/lib/i18n";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar, Btn, Foot, Icon, photoToPayload, Spinner, readJson } from "@/components/ui";
import { setState } from "@/lib/store";

const STEPS = ["Sorting your photos", "Reading the prescription", "Matching your strips", "Checking for unclear lines"];

export default function AddPhotos() {
  const t = useT();
  const input = useRef(null);
  const router = useRouter();
  const [photos, setPhotos] = useState([]); // [{data,mime,preview}]
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");

  async function onFile(e) {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    const out = [];
    for (const f of files) out.push(await photoToPayload(f, 1600, 1200));
    setPhotos((p) => [...p, ...out].slice(0, 6));
    setErr("");
  }
  const open = (gallery) => {
    const el = input.current;
    if (gallery) el.removeAttribute("capture"); else el.setAttribute("capture", "environment");
    el.click();
  };

  async function read() {
    setBusy(true); setErr(""); setStep(0);
    const timers = [3000, 9000, 16000].map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    try {
      const res = await fetch("/api/read-photos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images: photos.map(({ data, mime }) => ({ data, mime })) }) });
      const json = await readJson(res);
      if (!res.ok || json.error) throw new Error(json.error || "Could not read the photos.");
      if (!json.meds?.length) throw new Error("No prescription found. Add a clear photo of the prescription page.");
      const rot = Object.fromEntries((json.photos || []).map((p) => [p.index, p.rotation]));
      const kinds = Object.fromEntries((json.photos || []).map((p) => [p.index, p.kind]));
      const rxIdx = photos.findIndex((_, i) => kinds[i] === "prescription" || kinds[i] === "both");
      const stIdx = photos.findIndex((_, i) => kinds[i] === "medicines" || kinds[i] === "both");
      setState((s) => ({
        ...s,
        photos: photos.map((p, i) => ({ src: p.preview, rotation: rot[i] || 0, kind: kinds[i] || "other" })),
        rx: { doctor: json.doctor, clinic: json.clinic, date: json.date, patient: json.patient, photo: photos[Math.max(0, rxIdx)].preview, rotation: rot[Math.max(0, rxIdx)] || 0, model: json.model },
        stripsPhoto: stIdx >= 0 ? photos[stIdx].preview : null,
        extras: json.extras || [],
        meds: json.meds,
      }));
      router.push("/setup/check");
    } catch (e) {
      setErr(String(e.message || e));
      setBusy(false);
    } finally { timers.forEach(clearTimeout); }
  }

  if (busy) {
    return (
      <main className="screen">
        <TopBar back={false} />
        <div className="body">
          <div style={{ display: "grid", gridTemplateColumns: photos.length > 1 ? "1fr 1fr" : "1fr", gap: 8 }}>
            {photos.slice(0, 4).map((p, i) => <img key={i} src={p.preview} alt="" className="photo" style={{ height: photos.length > 1 ? 140 : 260 }} />)}
          </div>
          <h1>{t("Reading your photos")}</h1>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: 14 }} aria-live="polite">
            {STEPS.map((x, i) => (
              <div key={x} style={{ display: "flex", gap: 12, alignItems: "center", color: i > step ? "var(--ink-3)" : "var(--ink)" }}>
                {i < step ? <span className="check"><Icon name="check" size={14} color="#fff" /></span> : i === step ? <Spinner /> : <span className="dot" />}
                <span style={{ fontSize: 16 }}>{x}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="screen">
      <TopBar step={1} total={4} />
      <div className="body">
        <h1>{t("Add photos")}</h1>
        <p className="sub">{t("The prescription, and the medicines you bought. Any order.")}</p>
        {photos.length ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {photos.map((p, i) => (
              <div key={i} style={{ position: "relative" }}>
                <img src={p.preview} alt={`Photo ${i + 1}`} className="photo" style={{ height: 180, objectFit: "cover" }} />
                <button className="iconbtn" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))} style={{ position: "absolute", top: 8, right: 8, width: 36, height: 36 }}>
                  <Icon name="close" size={18} />
                </button>
              </div>
            ))}
            {photos.length < 6 && (
              <div style={{ height: 180, borderRadius: 20, border: "2px dashed var(--lilac)", background: "var(--plum-tint)", display: "flex", flexDirection: "column", justifyContent: "center", gap: 8, padding: 12 }}>
                <span style={{ color: "var(--plum)", fontWeight: 600, fontSize: 15, textAlign: "center" }}>{t("Add another")}</span>
                <button onClick={() => open(false)} className="btn btn-secondary btn-small" style={{ width: "100%", gap: 6 }}><Icon name="camera" size={18} /> {t("Camera")}</button>
                <button onClick={() => open(true)} className="btn btn-secondary btn-small" style={{ width: "100%", gap: 6 }}><Icon name="plus" size={18} /> {t("Gallery")}</button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="grid2">
              <div className="card" style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="hero" style={{ height: 130 }}><img src="/img/rx.jpg" alt="" /></div>
                <b style={{ fontSize: 15 }}>{t("Prescription")}</b>
                <span className="small">{t("Every page")}</span>
              </div>
              <div className="card" style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="hero" style={{ height: 130 }}><img src="/img/photo-strips.jpg" alt="" /></div>
                <b style={{ fontSize: 15 }}>{t("Medicines you bought")}</b>
                <span className="small">{t("Strips flat, names up · optional")}</span>
              </div>
            </div>
          </>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <input ref={input} type="file" accept="image/*" capture="environment" multiple hidden onChange={onFile} />
      </div>
      <Foot>
        {photos.length ? (
          <Btn onClick={read}>{t("Read")} {photos.length} {photos.length === 1 ? t("photo") : t("photos")}</Btn>
        ) : (
          <>
            <Btn kind="secondary" onClick={() => open(true)}>{t("Choose from gallery")}</Btn>
            <Btn onClick={() => open(false)}><Icon name="camera" color="#fff" /> {t("Take photos")}</Btn>
          </>
        )}
      </Foot>
    </main>
  );
}
