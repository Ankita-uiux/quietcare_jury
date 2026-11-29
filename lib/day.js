// Today's status per slot, computed from the log + clock
import { SLOTS, medsForSlot, callTime, mealLabel, fmtTime, addDays } from "./medicine";
import { today } from "./store";

export function dayStatus(s, date = today(), now = new Date()) {
  const isToday = date === today();
  return SLOTS.filter((sl) => medsForSlot(s.meds, sl).length).map((sl) => {
    const list = medsForSlot(s.meds, sl);
    const entries = s.log.filter((l) => l.date === date && l.slot === sl);
    const last = entries[entries.length - 1];
    const ct = callTime(s.parent, sl, s.meds);
    const noAns = entries.filter((e) => e.status === "no_answer").length;
    let status = "upcoming", detail = ct ? `Call at ${fmtTime(ct)}` : "";
    if (last?.status === "taken") { status = "taken"; detail = `${fmtTime(last.at.slice(11, 16) && new Date(last.at).toTimeString().slice(0, 5))} · ${last.by === "caregiver" ? "by you" : "on the call"}`; }
    else if (last?.status === "help") { status = "attention"; detail = "Asked for help"; }
    else if (last?.status === "missed") { status = "attention"; detail = "Said not taken"; }
    else if (last?.status === "partial") { status = "attention"; detail = "Took only some"; }
    else if (last?.status === "finished") { status = "attention"; detail = "Medicine finished"; }
    else if (last?.status === "confused") { status = "attention"; detail = "Unsure which tablet"; }
    else if (last?.status === "stop") { status = "attention"; detail = "Asked to stop calls"; }
    else if (last?.status === "not_taken") { detail = "Said not taken · calling again"; }
    else if (noAns >= 2) { status = "attention"; detail = `${noAns} calls missed`; }
    else if (last?.status === "no_answer") { detail = "No answer · calling again"; }
    else if (last?.status === "later") { detail = "Said later · calling back"; }
    else if (last?.status === "not_eaten") { detail = "Not eaten yet · calling after"; }
    else if (!isToday) { status = "attention"; detail = "No record"; }
    return { slot: sl, title: mealLabel(sl, list[0]?.food), meds: list.map((m) => m.name).join(" · "), status, detail, time: ct };
  });
}

export function weekDates(end = today()) {
  return Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));
}
