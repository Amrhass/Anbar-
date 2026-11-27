"use client";
import { useState } from "react";

// بيعمل مفاتيح الإشعارات (VAPID) جوه المتصفح بتاعك. ما بتتبعتش لأي حد.
const b64u = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export default function Keys() {
  const [keys, setKeys] = useState<{ pub: string; priv: string; cron: string } | null>(null);
  const make = async () => {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pub = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
    const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
    const cron = b64u(crypto.getRandomValues(new Uint8Array(24)).buffer);
    setKeys({ pub, priv: jwk.d!, cron });
  };
  const Row = ({ name, value }: { name: string; value: string }) => (
    <div className="space-y-1">
      <div className="text-sm font-semibold" dir="ltr">{name}</div>
      <div className="flex gap-2">
        <code dir="ltr" className="flex-1 break-all rounded-xl bg-surface-high p-2 text-xs">{value}</code>
        <button className="btn btn-ghost px-3 text-sm" onClick={() => navigator.clipboard.writeText(value)}>انسخ</button>
      </div>
    </div>
  );
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">مفاتيح الإشعارات</h1>
      <p className="text-on-surface-variant">الصفحة دي بتعمل المفاتيح جوه موبايلك أو الكمبيوتر بتاعك، ومش بتتبعت لأي حد. انسخ كل واحد وحطه في Vercel ← Environment Variables بنفس الاسم. اعملهم مرة واحدة بس.</p>
      <button className="btn btn-primary w-full" onClick={make}>اعمل المفاتيح</button>
      {keys && (
        <div className="card space-y-4 p-4">
          <Row name="NEXT_PUBLIC_VAPID_PUBLIC_KEY" value={keys.pub} />
          <Row name="VAPID_PRIVATE_KEY" value={keys.priv} />
          <Row name="CRON_SECRET" value={keys.cron} />
          <p className="text-xs text-on-surface-variant">VAPID_PRIVATE_KEY و CRON_SECRET سر: ما تبعتهمش لحد.</p>
        </div>
      )}
    </div>
  );
}
