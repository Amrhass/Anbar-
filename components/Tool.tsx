"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icons";

export const num = (s: string) => {
  const n = Number(s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[,٬\s]/g, "").replace("٫", "."));
  return isFinite(n) ? n : NaN;
};
export const f = (x: number, d = 0) => x.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: d, minimumFractionDigits: 0 });

type Card = { t: string; d: string };
export function ToolPage({ kicker = "حاسبة", title, intro, problem, why, uses, faq, related, children }: {
  kicker?: string; title: string; intro: string; problem?: { t: string; d: string[] };
  why?: Card[]; uses?: Card[]; faq?: { q: string; a: string }[]; related?: { href: string; label: string }[]; children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-3">
        <Link href="/resources" className="inline-flex items-center gap-1 text-sm text-on-surface-variant hover:text-on-surface">
          <Icon name="arrow_forward" size={18} /> كل الموارد
        </Link>
        <div className="text-xs font-bold tracking-wide text-primary">{kicker}</div>
        <h1 className="text-[30px] font-semibold leading-tight">{title}</h1>
        <p className="text-lg text-on-surface-variant">{intro}</p>
      </div>
      {problem && (
        <section className="space-y-2">
          <h2 className="text-xl font-semibold">{problem.t}</h2>
          {problem.d.map((p) => <p key={p} className="text-on-surface-variant">{p}</p>)}
        </section>
      )}
      <section className="space-y-4">{children}</section>
      {why && <CardGrid title="ليه الرقم ده مهم" items={why} />}
      {uses && <CardGrid title="المربيين بيستخدموه إزاي" items={uses} />}
      {faq && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">أسئلة بتتسأل كتير</h2>
          {faq.map((f) => (
            <details key={f.q} className="card-outlined group p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">
                {f.q}<Icon name="expand_more" className="transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-on-surface-variant">{f.a}</p>
            </details>
          ))}
        </section>
      )}
      {related && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">أدوات وأدلة قريبة</h2>
          <div className="flex flex-wrap gap-2">
            {related.map((r) => <Link key={r.href} href={r.href} className="chip">{r.label}</Link>)}
          </div>
        </section>
      )}
    </div>
  );
}

function CardGrid({ title, items }: { title: string; items: Card[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((c) => (
          <div key={c.t} className="card-outlined bg-white p-4">
            <div className="font-semibold">{c.t}</div>
            <p className="mt-1 text-sm text-on-surface-variant">{c.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function NumInput({ id, label, value, set, hint, suffix }: { id: string; label: string; value: string; set: (s: string) => void; hint?: string; suffix?: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} inputMode="decimal" className="field num" value={value} onChange={(e) => set(e.target.value)} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-sm text-on-surface-variant">{suffix}</span>}
      </div>
      {hint && <p className="mt-1 text-xs text-on-surface-variant">{hint}</p>}
    </div>
  );
}

export function Result({ label, value, sub, big }: { label: string; value: string; sub?: string; big?: boolean }) {
  return (
    <div className={`rounded-2xl ${big ? "bg-primary text-on-primary" : "bg-surface-low"} p-4`}>
      <div className={`text-sm ${big ? "text-on-primary/80" : "text-on-surface-variant"}`}>{label}</div>
      <div className={`num font-semibold ${big ? "text-[40px] leading-tight" : "text-2xl"}`}>{value}</div>
      {sub && <div className={`text-sm ${big ? "text-on-primary/80" : "text-on-surface-variant"}`}>{sub}</div>}
    </div>
  );
}
