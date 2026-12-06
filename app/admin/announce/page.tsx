"use client";
import { useState } from "react";
import { AdminGate } from "@/components/AdminGate";
import { Icon } from "@/components/Icons";
import { supabase } from "@/lib/supabase";

// إعلانات جاهزة، النص بتاعها ثابت في السيرفر (app/api/notify-broadcast). كل واحد بيتبعت مرة واحدة بس.
const ANNOUNCEMENTS = [
  { key: "facebook-page", t: "بقى لينا صفحة على فيسبوك", d: "تابعنا من لينك فيسبوك اللي ضفناه تحت صفحة البداية وتحت كل مقال." },
];

function Inner() {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async (key: string) => {
    if (busy) return;
    setBusy(key);
    setMsg(null);
    try {
      const { data } = await supabase!.auth.getSession();
      const r = await fetch("/api/notify-broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ key }),
      });
      const j = await r.json();
      if (!j?.ok) setMsg({ ok: false, text: "مبعتش. جرب تاني، ولو فضل مش شغال قولي." });
      else if (j.sent === false) setMsg({ ok: false, text: "الإعلان ده اتبعت قبل كده، ومينفعش يتبعت تاني." });
      else setMsg({ ok: true, text: `اتبعت إشعار لـ ${j.push} موبايل.` });
    } catch {
      setMsg({ ok: false, text: "مبعتش. جرب تاني، ولو فضل مش شغال قولي." });
    }
    setBusy(null);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-[26px] font-bold">إشعار للمشتركين</h1>
      <p className="text-sm text-on-surface-variant">إعلان مستقل لكل اللي مفعّلين الإشعارات. كل إعلان بيتبعت مرة واحدة بس، والناس مش شايفة الصفحة دي.</p>
      <ul className="card divide-y divide-outline-variant overflow-hidden">
        {ANNOUNCEMENTS.map((a) => (
          <li key={a.key} className="space-y-3 p-4">
            <div>
              <p className="font-semibold">عنبر | {a.t}</p>
              <p className="text-sm text-on-surface-variant">{a.d}</p>
            </div>
            <button className="btn btn-primary" disabled={!!busy} onClick={() => send(a.key)}>
              <Icon name="notifications" size={20} /> {busy === a.key ? "بيبعت..." : "ابعت الإشعار"}
            </button>
          </li>
        ))}
      </ul>
      {msg && <p className={`banner ${msg.ok ? "banner-info" : "banner-error"}`} role="status">{msg.text}</p>}
    </div>
  );
}

export default function AdminAnnounce() {
  return (
    <AdminGate>
      <Inner />
    </AdminGate>
  );
}
