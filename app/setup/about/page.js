"use client";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot, TimeSquare } from "@/components/ui";
import { SLOTS, SLOT, medsForSlot } from "@/lib/medicine";

const LANGS = [["mr", "मराठी"], ["hi", "हिंदी"], ["en", "English"]];
const DEF = { breakfast: "08:30", lunch: "13:30", dinner: "20:30", bedtime: "22:30" };

export default function About() {
  const t = useT();
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  const p = s.parent;
  const set = (patch) => update((st) => ({ ...st, parent: { ...st.parent, ...patch } }));
  const setMeal = (k, v) => update((st) => ({ ...st, parent: { ...st.parent, meals: { ...st.parent.meals, [k]: v } } }));
  // only ask for meal times the medicines need
  const needed = SLOTS.filter((sl) => medsForSlot(s.meds, sl).length);
  const phoneOk = p.phone.replace(/\D/g, "").length >= 10;
  const timesOk = needed.every((sl) => p.meals[SLOT[sl].meal]);
  const ok = p.name.trim() && phoneOk && timesOk;
  const missing = [!p.name.trim() && "name", !phoneOk && "phone number", !timesOk && "meal times"].filter(Boolean);

  return (
    <main className="screen">
      <TopBar step={3} />
      <div className="body">
        <h1>{p.name.trim() ? `About ${p.name.trim()}` : t("About your parent")}</h1>

        <div className="field">
          <label className="label" htmlFor="nm">{t("What do you call them?")}</label>
          <input id="nm" className="input" value={p.name} placeholder="e.g. Aai, Baba, Aaji" onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
          <span className="small">The call uses this name.</span>
        </div>

        <div className="field">
          <span className="label">{t("Language of the call")}</span>
          <div className="chips">{LANGS.map(([k, l]) => <button key={k} className="chip mr" aria-pressed={p.language === k} onClick={() => set({ language: k })}>{l}</button>)}</div>
        </div>

        <div className="field">
          <label className="label" htmlFor="ph">{t("Their phone number")}</label>
          <input id="ph" className="input" type="tel" inputMode="tel" value={p.phone} placeholder="+91 98xxx xxxxx" onChange={(e) => set({ phone: e.target.value })} autoComplete="tel" />
        </div>

        <h2 style={{ marginTop: 4 }}>{t("When do they usually eat?")}</h2>
        <div className="grid2">
          {needed.map((sl) => {
            const k = SLOT[sl].meal;
            return (
              <label key={sl} className="card" style={{ display: "flex", gap: 10, alignItems: "center", padding: 12, cursor: "pointer" }}>
                <TimeSquare slot={sl} size={36} />
                <span style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                  <span className="small" style={{ color: "var(--ink-2)" }}>{k === "bedtime" ? "Bedtime" : k[0].toUpperCase() + k.slice(1)}</span>
                  <input type="time" value={p.meals[k]} onChange={(e) => setMeal(k, e.target.value)}
                    onFocus={(e) => { if (!p.meals[k]) setMeal(k, DEF[k]); }}
                    aria-label={`${k} time`}
                    style={{ border: 0, padding: 0, fontSize: 17, fontWeight: 600, background: "none", color: p.meals[k] ? "var(--ink)" : "var(--plum)", width: "100%" }} />
                </span>
              </label>
            );
          })}
        </div>
      </div>
      <Foot>
        {!ok && <p className="small" style={{ textAlign: "center", margin: 0 }}>Add {missing.join(", ")} to continue.</p>}
        <Btn disabled={!ok} onClick={() => router.push("/setup/pouches")}>{t("Continue")}</Btn>
      </Foot>
    </main>
  );
}
