"use client";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot, DoseTile, Icon } from "@/components/ui";
import { SLOTS, medsForSlot, mealLabel, callTime, fmtTime } from "@/lib/medicine";

export const QC_NUMBER = process.env.NEXT_PUBLIC_QC_NUMBER || "+91 20 4855 0190";

// Final setup step: calls are switched on here. The first call introduces itself, so no separate test call.
export default function CallsOn() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  const name = s.parent.name || "your parent";
  const slots = SLOTS.filter((x) => medsForSlot(s.meds, x).length);
  const now = new Date().toTimeString().slice(0, 5);
  const next = slots.map((sl) => ({ sl, t: callTime(s.parent, sl, s.meds) })).find((x) => x.t && x.t > now) || { sl: slots[0], t: callTime(s.parent, slots[0], s.meds) };

  async function sendContact() {
    const vcf = `BEGIN:VCARD\nVERSION:3.0\nFN:Quietcare औषध\nTEL;TYPE=CELL:${QC_NUMBER.replace(/\s/g, "")}\nNOTE:Medicine reminder calls\nEND:VCARD`;
    const file = new File([vcf], "Quietcare.vcf", { type: "text/vcard" });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Quietcare contact" });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = "Quietcare.vcf"; a.click(); }
      update({ numberSaved: true });
    } catch {}
  }

  return (
    <main className="screen">
      <TopBar step={4} />
      <div className="body">
        <h1>Calls start today</h1>
        <p className="sub">First call {next.t ? `at ${fmtTime(next.t)}` : "at the next meal"}. It tells {name} who we are.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {slots.map((sl) => {
            const list = medsForSlot(s.meds, sl);
            return <DoseTile key={sl} slot={sl} title={mealLabel(sl, list[0]?.food)} meds={list.map((m) => m.name).join(" · ")} status="upcoming" detail={`Call at ${fmtTime(callTime(s.parent, sl, s.meds))}`} />;
          })}
        </div>
        <div className="card" style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <img src="/icon.svg" alt="" width={44} height={44} style={{ background: "var(--plum-tint)", borderRadius: 12, padding: 6 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="small">Calls come from</div>
            <div className="mr" style={{ fontWeight: 600 }}>Quietcare औषध · {QC_NUMBER}</div>
          </div>
        </div>
        <button className="link" onClick={sendContact} style={{ alignSelf: "flex-start", display: "flex", gap: 6, alignItems: "center", textDecoration: "none" }}>
          <Icon name="share" size={18} /> {s.numberSaved ? "Contact sent" : `Send this number to ${name}’s phone`}
        </button>
      </div>
      <Foot>
        <Btn onClick={() => { update({ callsStarted: true }); router.replace("/home"); }}>Done</Btn>
      </Foot>
    </main>
  );
}
