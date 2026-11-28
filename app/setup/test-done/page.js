"use client";
import { useStore } from "@/lib/store";
import { Btn, Foot, Icon, TopBar } from "@/components/ui";

export default function TestDone() {
  const [s, , ready] = useStore();
  if (!ready) return null;
  const t = s.testCall;
  const name = s.parent.name || "Your parent";
  const ok = t && ["taken", "later", "not_eaten"].includes(t.result);
  return (
    <main className="screen">
      <TopBar back={false} />
      <div className="body">
        <span className="check" style={{ width: 56, height: 56, borderRadius: 28, background: ok ? "var(--plum)" : "var(--alert)" }}><Icon name={ok ? "check" : "alert"} color="#fff" size={28} /></span>
        <h1>{ok ? `${name} answered` : t?.result === "help" ? `${name} asked for help` : "The call didn’t finish"}</h1>
        <div className="list">
          <div className="row" style={{ cursor: "default" }}><span className="grow">Answered</span><b>{t?.at ? new Date(t.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "—"}</b></div>
          <div className="row" style={{ cursor: "default" }}><span className="grow">Reply</span><b className="mr">{t?.said ? t.said.split(" | ")[0] : "Keypad"}</b></div>
          <div className="row" style={{ cursor: "default" }}><span className="grow">Understood as</span><b>{{ taken: "Taken", later: "Later", not_eaten: "Not eaten yet", help: "Help", missed: "Not taken" }[t?.result] || "—"}</b></div>
        </div>
      </div>
      <Foot>
        {!ok && <Btn kind="secondary" href="/setup/test">Try again</Btn>}
        <Btn href="/setup/start">See the schedule</Btn>
      </Foot>
    </main>
  );
}
