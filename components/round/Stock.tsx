"use client";
import { useState } from "react";
import type { Round } from "@/lib/broiler";
import { feedStock } from "@/lib/round-extra";
import { Icon } from "@/components/Icons";
import { Big, Empty, egp, isoToday, n, shortDate, toNum, uid } from "./ui";

const PHASES = ["بادي", "نامي", "ناهي"];

export function Stock({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  const s = feedStock(round);
  const [bags, setBags] = useState("");
  const [company, setCompany] = useState("");
  const [phase, setPhase] = useState("بادي");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(isoToday());
  const list = [...(round.feedIn ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  const add = () => {
    const b = toNum(bags);
    if (!(b > 0)) return;
    const p = toNum(price);
    onChange({ ...round, feedIn: [...(round.feedIn ?? []), { id: uid(), date, kg: b * 50, company: company.trim() || undefined, phase, pricePerTon: p > 0 ? p : undefined }] });
    setBags(""); setPrice("");
  };
  const del = (id: string) => onChange({ ...round, feedIn: (round.feedIn ?? []).filter((f) => f.id !== id) });

  const low = s.daysLeft != null && s.daysLeft <= 3;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Big label="العلف الباقي" value={`${n(Math.max(0, s.bags), 1)} شكارة`} sub={`${n(Math.max(0, s.left))} كجم`} tone={s.left < 0 ? "bad" : undefined} />
        <Big label="هيكفي" value={s.daysLeft != null ? `${n(s.daysLeft)} يوم` : "—"} sub={s.perDay ? `على ${n(s.perDay)} كجم في اليوم` : "سجّل العلف اليومي"} tone={low ? "bad" : undefined} />
        <Big label="دخل العنبر" value={`${n(s.inKg / 50)} شكارة`} />
        <Big label="اتاكل" value={`${n(s.usedKg / 50, 1)} شكارة`} />
      </div>
      {low && <div className="banner banner-warn"><Icon name="warning" /> العلف هيخلص خلال {n(s.daysLeft!)} أيام. اطلب شحنة دلوقتي.</div>}
      {s.left < 0 && s.inKg > 0 && <div className="banner banner-info"><Icon name="info" /> المسجل إنه اتاكل أكتر من اللي دخل. يمكن في شحنة ما اتسجلتش.</div>}

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">سجّل شحنة علف دخلت</h2>
        <div className="flex flex-wrap gap-2">
          {PHASES.map((p) => <button key={p} className="chip" aria-pressed={phase === p} onClick={() => setPhase(p)}>{p}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="bg">عدد الشكاير (50 كجم)</label>
            <input id="bg" inputMode="numeric" className="field num" value={bags} onChange={(e) => setBags(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="pr">سعر الطن (اختياري)</label>
            <input id="pr" inputMode="decimal" className="field num" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="co">الشركة (اختياري)</label>
            <input id="co" className="field" value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="sd">التاريخ</label>
            <input id="sd" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <p className="text-xs text-on-surface-variant">لو كتبت السعر، تمن الشحنة بيتحسب لوحده في الحسابات.</p>
        <button className="btn btn-primary w-full" onClick={add} disabled={!(toNum(bags) > 0)}><Icon name="add" /> سجّل الشحنة</button>
      </section>

      {list.length === 0 ? <Empty text="سجّل أول شحنة علف عشان نحسبلك الباقي وهيكفي كام يوم." /> : (
        <section className="card overflow-hidden">
          <h2 className="p-4 pb-2 font-semibold">الشحنات</h2>
          <ul>
            {list.map((f) => (
              <li key={f.id} className="flex items-center gap-3 border-t border-outline-variant px-4 py-3">
                <div className="flex-1">
                  <div className="font-bold">{n(f.kg / 50)} شكارة {f.phase}{f.company ? ` · ${f.company}` : ""}</div>
                  <div className="text-xs text-on-surface-variant">{shortDate(f.date)}{f.pricePerTon ? ` · ${egp((f.kg / 1000) * f.pricePerTon)}` : ""}</div>
                </div>
                <button className="btn-text p-2 text-on-surface-variant" aria-label="امسح" onClick={() => del(f.id)}><Icon name="delete" size={20} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
