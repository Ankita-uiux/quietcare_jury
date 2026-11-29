"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useT, LANG_LABEL } from "@/lib/i18n";
import { Btn, Foot } from "@/components/ui";

export default function Welcome() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  const t = useT();
  useEffect(() => { if (ready && s.callsStarted) router.replace("/home"); }, [ready, s.callsStarted, router]);
  const lang = s.appLang || "en";

  return (
    <main className="screen" style={{ padding: "12px 16px 0" }}>
      <div style={{ position: "relative" }}>
        <img src="/img/welcome.jpg" alt="A daughter showing her father his medicines on her phone" className="photo"
          style={{ height: "46dvh", borderRadius: 28, WebkitMaskImage: "linear-gradient(to bottom,#000 72%,transparent)", maskImage: "linear-gradient(to bottom,#000 72%,transparent)" }} />
        <div role="group" aria-label="App language" data-notr style={{ position: "absolute", top: 12, right: 12, background: "#fff", borderRadius: 999, padding: "4px 6px", display: "flex" }}>
          {Object.entries(LANG_LABEL).map(([k, l], i) => (
            <button key={k} onClick={() => update({ appLang: k })} aria-pressed={lang === k} className="mr"
              style={{ border: 0, background: "none", padding: "6px 6px", fontSize: 14, fontWeight: lang === k ? 700 : 500, color: lang === k ? "var(--plum)" : "var(--ink)", cursor: "pointer" }}>
              {l}{i < 2 ? <span style={{ color: "var(--ink-3)", fontWeight: 400, marginLeft: 6 }}>·</span> : null}
            </button>
          ))}
        </div>
        <div style={{ position: "absolute", left: "50%", bottom: -36, transform: "translateX(-50%)", width: 80, height: 80, borderRadius: 20, background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 6px 20px rgba(27,26,25,.12)" }}>
          <img src="/icon.svg" alt="Quietcare" width={56} height={56} />
        </div>
      </div>
      <div className="body" style={{ alignItems: "center", textAlign: "center", paddingTop: 52, gap: 12 }}>
        <h1 className={lang === "en" ? "" : "mr"} style={{ fontSize: 32 }}>{t("Welcome to Quietcare")}</h1>
        <p className={lang === "en" ? "sub" : "sub mr"} style={{ maxWidth: 320 }}>{t("Turn your parent’s prescription and available medicines into a clear routine.")}</p>
      </div>
      <Foot>
        <Btn kind="secondary" onClick={() => router.push(s.meds.length ? "/home" : "/setup/photo")}><span className={lang === "en" ? "" : "mr"}>{t("I already have an account")}</span></Btn>
        <Btn href="/setup/photo"><span className={lang === "en" ? "" : "mr"}>{t("Add a prescription")}</span></Btn>
      </Foot>
    </main>
  );
}
