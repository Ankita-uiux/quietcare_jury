"use client";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { Btn, Foot, DoseTile, TopBar } from "@/components/ui";
import { SLOTS, medsForSlot, mealLabel, callTime, fmtTime } from "@/lib/medicine";

export default function Start() {
  const t = useT();
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  const slots = SLOTS.filter((x) => medsForSlot(s.meds, x).length);
  return (
    <main className="screen">
      <TopBar back />
      <div className="body">
        <div className="hero" style={{ height: 130 }}><img src="/img/pouches.jpg" alt="" /></div>
        <h1>{t("Calls start today")}</h1>
        <p className="sub">{slots.length} short call{slots.length === 1 ? "" : "s"} a day.</p>
        {slots.map((sl) => {
          const list = medsForSlot(s.meds, sl);
          return <DoseTile key={sl} slot={sl} title={mealLabel(sl, list[0]?.food)} meds={list.map((m) => m.name).join(" · ")} status="upcoming" detail={`Call at ${fmtTime(callTime(s.parent, sl, s.meds))}`} />;
        })}
      </div>
      <Foot>
        <Btn kind="secondary" href="/setup/about">{t("Change meal times")}</Btn>
        <Btn onClick={() => { update({ callsStarted: true }); router.replace("/home"); }}>{t("Start calls")}</Btn>
      </Foot>
    </main>
  );
}
