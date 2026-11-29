"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SLOT } from "@/lib/medicine";

const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
const paths = {
  back: <path d="M15 18l-6-6 6-6" {...P} />,
  chev: <path d="M9 6l6 6-6 6" {...P} />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" {...P} strokeWidth={2.5} />,
  clock: <g {...P}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></g>,
  alert: <g {...P}><path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5M12 17.5v.01" /></g>,
  phone: <path d="M5 4h3l2 5-2.5 1.5a11 11 0 006 6L15 14l5 2v3a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" {...P} />,
  camera: <g {...P}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></g>,
  plus: <path d="M12 5v14M5 12h14" {...P} />,
  gallery: <g {...P}><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="M4 17l5-5 4 4 2.5-2.5L20 17" /></g>,
  print: <g {...P}><path d="M7 9V4h10v5M7 17H5v-6h14v6h-2" /><path d="M7 14h10v6H7z" /></g>,
  share: <g {...P}><path d="M12 3v12M7 8l5-5 5 5" /><path d="M5 13v7h14v-7" /></g>,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" {...P} />,
  mic: <g {...P}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></g>,
  speaker: <g {...P}><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11" /></g>,
  scissors: <g {...P}><circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8 8.5L20 18M8 15.5L20 6" /></g>,
  info: <g {...P}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></g>,
  home: <path d="M4 11l8-7 8 7M6 9.5V20h12V9.5" {...P} />,
  close: <path d="M6 6l12 12M18 6L6 18" {...P} />,
  calendar: <g {...P}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></g>,
  bag: <g {...P}><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 016 0v2" /></g>,
  doc: <g {...P}><path d="M7 3h7l4 4v14H7z" /><path d="M10 12h5M10 16h5" /></g>,
  morning: <g {...P}><path d="M4 18h16M7 18a5 5 0 0110 0M12 7v2M5.5 11.5l1.4 1M18.5 11.5l-1.4 1" /></g>,
  afternoon: <g {...P}><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></g>,
  night: <path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z" {...P} />,
  bedtime: <g {...P}><path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5" /><circle cx="7" cy="11" r="1.6" /></g>,
};

export function Icon({ name, size = 22, color, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ color, flex: "none", ...style }}>
      {paths[name]}
    </svg>
  );
}

function homeHref() { try { const s = JSON.parse(localStorage.getItem("quietcare.v1") || "{}"); return s.callsStarted ? "/home" : "/"; } catch { return "/"; } }
function HomeBtn() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(homeHref() === "/home" && location.pathname !== "/home"); }, []);
  return show ? <button className="iconbtn" aria-label="Home" onClick={() => router.push("/home")}><Icon name="home" /></button> : null;
}
export function TopBar({ step, total = 4, back = true, right }) {
  const router = useRouter();
  return (
    <div className="topbar">
      {back ? (
        <button className="iconbtn" aria-label="Back" onClick={() => (typeof window !== "undefined" && window.history.length > 1 ? router.back() : router.push(homeHref()))}>
          <Icon name="back" />
        </button>
      ) : null}
      {step ? (
        <>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step} aria-label={`Step ${step} of ${total}`}>
            <i style={{ width: `${(step / total) * 100}%` }} />
          </div>
          <span className="small" style={{ minWidth: 40, textAlign: "right" }}>{step} of {total}</span>
        </>
      ) : <div style={{ flex: 1 }} />}
      {right}
      {!step && <HomeBtn />}
    </div>
  );
}

export function Btn({ kind = "primary", href, children, className, ...p }) {
  const cls = `btn btn-${kind}` + (className ? " " + className : "");
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <button className={cls} {...p}>{children}</button>;
}

export function Foot({ children }) {
  return <div className="foot">{children}</div>;
}

export function TimeSquare({ slot, size = 44 }) {
  const s = SLOT[slot];
  return (
    <div className="tsq" style={{ background: s.tint, width: size, height: size }} aria-hidden="true">
      <Icon name={slot} color={s.colour} size={Math.round(size * 0.5)} />
    </div>
  );
}

export function StatusPill({ status }) {
  if (status === "taken") return <span className="pill pill-taken"><Icon name="check" size={14} />Taken</span>;
  if (status === "attention") return <span className="pill pill-alert"><Icon name="alert" size={14} />Needs attention</span>;
  return <span className="pill pill-upcoming"><Icon name="clock" size={14} />Upcoming</span>;
}

export function DoseTile({ slot, title, meds, status, detail, onClick }) {
  return (
    <button className="tile" onClick={onClick} style={{ border: 0, textAlign: "left", width: "100%", cursor: onClick ? "pointer" : "default" }}
      aria-label={`${title}, ${meds}, ${status === "attention" ? "needs attention" : status}, ${detail}`}>
      <TimeSquare slot={slot} />
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ fontSize: 17, fontWeight: 600 }}>{title}</div>
        <div className="sub" style={{ fontSize: 15 }}>{meds}</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <StatusPill status={status} />
          <span className="small">{detail}</span>
        </div>
      </div>
    </button>
  );
}

export function Sheet({ open, onClose, children, label }) {
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <button className="iconbtn" aria-label="Close" onClick={onClose} style={{ position: "absolute", top: 14, right: 14, width: 40, height: 40 }}><Icon name="close" size={18} /></button>
        {children}
      </div>
    </div>
  );
}

export function Spinner() { return <span className="spinner" role="status" aria-label="Loading" />; }

// Shrink a photo before sending (keeps under server limits, fast on 4G)
export async function photoToPayload(file, max = 1600, previewMax = 700) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL("image/jpeg", 0.8);
  URL.revokeObjectURL(url);
  // small preview for storing on the phone
  const t = document.createElement("canvas"); const tk = Math.min(1, previewMax / Math.max(c.width, c.height));
  t.width = Math.round(c.width * tk); t.height = Math.round(c.height * tk);
  t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
  return { data: dataUrl.split(",")[1], mime: "image/jpeg", preview: t.toDataURL("image/jpeg", 0.75) };
}

// Cut out one line (0-1000 box on the original photo), turn it upright, show it big.
export function CropView({ src, box, rotation = 0, height = 72 }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!src || !box) return;
    const img = new Image();
    img.onload = () => {
      const W = img.width, H = img.height;
      let [y0, x0, y1, x1] = box.map((v) => v / 1000);
      // pad: more along the line, a little across it
      const along = rotation % 180 === 0 ? "x" : "y";
      const padA = 0.03, padC = 0.012;
      if (along === "x") { x0 -= padA; x1 += padA; y0 -= padC; y1 += padC; } else { y0 -= padA; y1 += padA; x0 -= padC; x1 += padC; }
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
      const sw = Math.max(4, (x1 - x0) * W), sh = Math.max(4, (y1 - y0) * H);
      const turned = rotation === 90 || rotation === 270;
      const c = document.createElement("canvas");
      const k = Math.min(3, 900 / (turned ? sh : sw));
      c.width = Math.round((turned ? sh : sw) * k); c.height = Math.round((turned ? sw : sh) * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.translate(c.width / 2, c.height / 2);
      g.rotate((rotation * Math.PI) / 180);
      g.drawImage(img, x0 * W, y0 * H, sw, sh, (-sw * k) / 2, (-sh * k) / 2, sw * k, sh * k);
      setUrl(c.toDataURL("image/jpeg", 0.9));
    };
    img.src = src;
  }, [src, box, rotation]);
  if (!url) return null;
  return <img src={url} alt="The line on the prescription" style={{ width: "100%", maxHeight: height * 1.6, minHeight: 40, objectFit: "contain", borderRadius: 10, background: "#fff", display: "block" }} />;
}

// Read a server reply safely even when the host returns a plain-text error page
export async function readJson(res) {
  const text = await res.text();
  try { return JSON.parse(text); } catch {
    if (/timeout|timed out|FUNCTION_INVOCATION/i.test(text) || res.status === 504) return { error: "The AI took too long. Please tap Read again." };
    if (res.status === 413) return { error: "The photo is too large. Try again." };
    return { error: "Something went wrong (" + res.status + "). Please try again." };
  }
}
