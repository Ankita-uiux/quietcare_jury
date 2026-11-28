"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot, Icon } from "@/components/ui";
import { pouchPlan } from "@/lib/medicine";

export default function Pouches() {
  const t = useT();
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  const plan = pouchPlan(s.meds);
  const printed = !!s.labelsPrinted;
  const n = plan.slots.length + (plan.sos.length ? 1 : 0);

  async function share() {
    const url = location.origin + "/labels";
    if (navigator.share) { try { await navigator.share({ title: "Quietcare labels", url }); update({ labelsPrinted: true }); } catch {} }
    else { await navigator.clipboard?.writeText(url); update({ labelsPrinted: true }); alert("Link copied. Open it on a computer to print."); }
  }

  const Step = ({ n: k, img, title, children }) => (
    <div className="card" style={{ display: "flex", gap: 14, alignItems: "center", padding: 10, paddingRight: 16 }}>
      <img src={img} alt="" style={{ width: 92, height: 92, borderRadius: 14, objectFit: "cover", background: "var(--plum-tint)" }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--plum)", letterSpacing: "0.04em" }}>STEP {k}</span>
        <span style={{ fontSize: 17, fontWeight: 600 }}>{title}</span>
        {children}
      </div>
    </div>
  );

  return (
    <main className="screen">
      <TopBar step={3} />
      <div className="body">
        <h1>{t("Make the pouches")}</h1>
        <p className="sub">About 20 min · {n} zip pouches · scissors</p>
        <Step n={1} img="/img/printer.jpg" title={t("Print the label sheet")}>
          {printed && <span className="small" style={{ display: "flex", gap: 4, alignItems: "center", color: "var(--afternoon)" }}><Icon name="check" size={14} /> Done</span>}
        </Step>
        <Step n={2} img="/img/stick-label.jpg" title={t("Stick a label on each pouch")} />
        <Step n={3} img="/img/fill-pouch.jpg" title={t("Put the strips in")} />
        {plan.days > 0 && <p className="small" style={{ margin: 0 }}>Your medicines fill {plan.days} days of pouches.</p>}
      </div>
      <Foot>
        {printed ? (
          <>
            <Btn kind="secondary" onClick={() => { update((st) => ({ ...st, pouches: { ...st.pouches, skipped: true } })); router.push("/setup/number"); }}>{t("Do it later")}</Btn>
            <Btn onClick={() => router.push("/setup/pack")}>{t("Start packing")}</Btn>
          </>
        ) : (
          <>
            <div className="grid2">
              <Btn kind="secondary" onClick={() => { update((st) => ({ ...st, pouches: { ...st.pouches, skipped: true } })); router.push("/setup/number"); }}>{t("Do it later")}</Btn>
              <Btn kind="secondary" onClick={share}><Icon name="share" size={18} /> Send PDF</Btn>
            </div>
            <Btn onClick={() => { update({ labelsPrinted: true }); router.push("/labels"); }}><Icon name="print" size={18} color="#fff" /> Print the label sheet</Btn>
          </>
        )}
      </Foot>
    </main>
  );
}
