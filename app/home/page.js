"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";
import { useStore, today, setState } from "@/lib/store";
import { DoseTile, Icon, Btn } from "@/components/ui";
import { dayStatus } from "@/lib/day";
import { fmtTime, daysLeft, niceDate, addDays, SLOT } from "@/lib/medicine";

export default function Home() {
  const t = useT();
  const [s, , ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  if (!s.meds.length) { if (typeof window !== "undefined") router.replace("/"); return null; }
  const day = dayStatus(s);
  const name = s.parent.name || "Your parent";
  const att = day.filter((d) => d.status === "attention");
  const alert = s.alerts.find((a) => a.open && today(new Date(a.at)) === today());
  const allDone = day.every((d) => d.status === "taken");
  const next = day.find((d) => d.status === "upcoming");
  const title = alert || att.length ? "Needs attention" : allDone ? "All taken today" : day.some((d) => d.status === "taken") ? "All taken so far today" : "Calls are on today";

  const lowStock = s.meds.filter((m) => !m.sos && daysLeft(m) != null).map((m) => ({ m, d: daysLeft(m) })).sort((a, b) => a.d - b.d)[0];
  const pouchDays = s.pouches.packedUntil ? Math.round((new Date(s.pouches.packedUntil) - new Date(today())) / 864e5) : null;

  const markTaken = (slot) => setState((st) => ({ ...st, log: [...st.log, { date: today(), slot, status: "taken", at: new Date().toISOString(), by: "caregiver" }], alerts: st.alerts.map((a) => (a.slot === slot ? { ...a, open: false } : a)) }));

  return (
    <main className="screen">
      <div className="topbar" style={{ height: 56 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flex: 1 }}><img src="/icon.svg" width={34} height={34} alt="" /><b style={{ color: "var(--plum)", fontSize: 20 }}>quietcare</b></div>
        <Link href="/settings" className="btn btn-secondary btn-small" style={{ border: 0, gap: 4 }}>{name}’s calls <Icon name="chev" size={16} style={{ transform: "rotate(90deg)" }} /></Link>
      </div>
      <div className="body">
        <h1 className="mr">{t(title)}</h1>
        {next && !alert && <p className="sub" style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 15 }}><Icon name="phone" size={18} /> Next call {fmtTime(next.time)} · {next.title.toLowerCase()}</p>}

        {alert && (
          <div className="card" style={{ background: "var(--alert-tint)", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", color: "var(--alert)", fontWeight: 600, fontSize: 14 }}><Icon name="alert" size={16} /> {alert.kind === "urgent" ? "Urgent" : "Needs attention"} · {new Date(alert.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>{alert.title}</div>
            <div className="sub" style={{ fontSize: 15 }}>{alert.detail}</div>
            <div className="grid2">
              {alert.slot && <Btn kind="secondary" className="btn-small" style={{ width: "100%" }} onClick={() => markTaken(alert.slot)}>Mark as taken</Btn>}
              <Btn className="btn-small" style={{ width: "100%" }} onClick={() => (location.href = `tel:${s.parent.phone}`)}>Call {name}</Btn>
            </div>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {day.map((d) => <DoseTile key={d.slot} {...d} onClick={() => router.push(d.status === "attention" ? `/alert?slot=${d.slot}` : `/call?slot=${d.slot}`)} />)}
        </div>
        <p className="small" style={{ margin: "-4px 0 0" }}>Tap a meal to play its call now (demo).</p>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>{t("Coming up")}</h2>
          <Link href="/new-rx" className="link" style={{ display: "flex", gap: 4, alignItems: "center", textDecoration: "none" }}><Icon name="plus" size={18} />{t("Add prescription")}</Link>
        </div>
        <div className="list">
          <Link href={pouchDays == null ? "/setup/pouches" : "/setup/pack"} className="row" style={{ textDecoration: "none" }}>
            <img src="/img/pouches.jpg" alt="" width={52} height={52} style={{ borderRadius: 14, objectFit: "cover" }} />
            <span className="grow"><div style={{ fontWeight: 600 }}>{pouchDays == null ? "Pouches not packed yet" : `Pouches last ${pouchDays} more days`}</div><div className="small">{pouchDays == null ? "Calls will name each strip" : `Pack again by ${niceDate(addDays(s.pouches.packedUntil, -1))}`}</div></span>
            <Icon name="chev" color="var(--ink-3)" />
          </Link>
          {!s.meds.some((m) => m.stock != null) && (
            <Link href="/setup/strips" className="row" style={{ textDecoration: "none" }}>
              <img src="/img/photo-strips.jpg" alt="" width={52} height={52} style={{ borderRadius: 14, objectFit: "cover" }} />
              <span className="grow"><div style={{ fontWeight: 600 }}>Add a photo of the medicines</div><div className="small">So calls can say how each strip looks</div></span>
              <Icon name="chev" color="var(--ink-3)" />
            </Link>
          )}
          {lowStock && (
            <Link href="/refill" className="row" style={{ textDecoration: "none" }}>
              <img src="/img/stock.jpg" alt="" width={52} height={52} style={{ borderRadius: 14, objectFit: "cover" }} />
              <span className="grow"><div style={{ fontWeight: 600 }}>Refill {lowStock.m.name}</div><div className="small">Runs out {niceDate(addDays(today(), lowStock.d))}</div></span>
              <Icon name="chev" color="var(--ink-3)" />
            </Link>
          )}
          <Link href="/week" className="row" style={{ textDecoration: "none" }}>
            <span className="tsq" style={{ background: "var(--plum-tint)", width: 52, height: 52, borderRadius: 14 }}><Icon name="calendar" color="var(--plum)" /></span>
            <span className="grow"><div style={{ fontWeight: 600 }}>{t("This week")}</div><div className="small">Every dose, day by day</div></span>
            <Icon name="chev" color="var(--ink-3)" />
          </Link>
          <Link href="/doctor" className="row" style={{ textDecoration: "none" }}>
            <img src="/img/doctor.jpg" alt="" width={52} height={52} style={{ borderRadius: 14, objectFit: "cover" }} />
            <span className="grow"><div style={{ fontWeight: 600 }}>{t("For the doctor visit")}</div><div className="small">One-page summary to share</div></span>
            <Icon name="chev" color="var(--ink-3)" />
          </Link>
        </div>
      </div>
    </main>
  );
}
