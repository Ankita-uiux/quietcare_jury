"use client";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { TopBar, Btn, Foot } from "@/components/ui";

export const QC_NUMBER = process.env.NEXT_PUBLIC_QC_NUMBER || "+91 20 4855 0190";

export default function SaveNumber() {
  const [s, update, ready] = useStore();
  const router = useRouter();
  if (!ready) return null;
  const name = s.parent.name || "your parent";

  async function send() {
    const vcf = `BEGIN:VCARD\nVERSION:3.0\nFN:Quietcare औषध\nTEL;TYPE=CELL:${QC_NUMBER.replace(/\s/g, "")}\nNOTE:Medicine reminder calls\nEND:VCARD`;
    const file = new File([vcf], "Quietcare.vcf", { type: "text/vcard" });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Quietcare contact" });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = "Quietcare.vcf"; a.click(); }
    } catch {}
    update({ numberSaved: true });
    router.push("/setup/test");
  }

  return (
    <main className="screen">
      <TopBar step={4} />
      <div className="body">
        <div className="hero" style={{ height: 200 }}><img src="/img/phone.jpg" alt="" /></div>
        <h1>Save our number in {name}’s phone</h1>
        <p className="sub">So {name} knows it’s us and picks up.</p>
        <div className="card" style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <img src="/icon.svg" alt="" width={44} height={44} style={{ background: "var(--plum-tint)", borderRadius: 12, padding: 6 }} />
          <div><div className="mr" style={{ fontWeight: 600, fontSize: 17 }}>Quietcare औषध</div><div className="sub" style={{ fontSize: 15 }}>{QC_NUMBER}</div></div>
        </div>
      </div>
      <Foot>
        <Btn kind="secondary" onClick={() => { update({ numberSaved: true }); router.push("/setup/test"); }}>I’ve saved it</Btn>
        <Btn onClick={send}>Send contact to {s.parent.name || "them"}</Btn>
      </Foot>
    </main>
  );
}
