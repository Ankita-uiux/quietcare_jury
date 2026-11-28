"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Btn, Foot } from "@/components/ui";

export default function Welcome() {
  const [s, , ready] = useStore();
  const router = useRouter();
  useEffect(() => { if (ready && s.callsStarted) router.replace("/home"); }, [ready, s.callsStarted, router]);

  return (
    <main className="screen" style={{ padding: 0 }}>
      <div style={{ position: "relative" }}>
        <img src="/img/welcome.jpg" alt="A daughter showing her father his medicines on her phone" className="photo" style={{ borderRadius: "0 0 28px 28px", height: "52dvh" }} />
      </div>
      <div className="body" style={{ padding: "20px 16px 0", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img src="/icon.svg" alt="" width={36} height={36} />
          <span style={{ fontWeight: 700, fontSize: 20, color: "var(--plum)" }}>quietcare</span>
        </div>
        <h1>Medicines, handled quietly.</h1>
        <p className="sub">Set up once. We call your parent at every meal.</p>
      </div>
      <Foot>
        <Btn href="/setup/photo">Add a prescription</Btn>
      </Foot>
    </main>
  );
}
