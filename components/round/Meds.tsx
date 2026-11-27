"use client";
import { useState } from "react";
import { type Round, roundDay } from "@/lib/broiler";
import { medStatus } from "@/lib/round-extra";
import { ANTIBIOTIC_RULES } from "@/lib/support";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { Empty, n, toNum, uid } from "./ui";

export function Meds({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  const today = Math.max(1, roundDay(round.startDate));
  const { active, conflicts } = medStatus(round, today);
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [start, setStart] = useState(String(today));
  const [days, setDays] = useState("3");
  const [wd, setWd] = useState("");
  const [abx, setAbx] = useState(false);
  const list = [...(round.meds ?? [])].sort((a, b) => b.startDay - a.startDay);

  const add = () => {
    if (!name.trim() || !(toNum(start) > 0) || !(toNum(days) > 0)) return;
    onChange({ ...round, meds: [...(round.meds ?? []), { id: uid(), name: name.trim(), reason: reason.trim() || undefined, startDay: toNum(start), days: toNum(days), withdrawalDays: toNum(wd) > 0 ? toNum(wd) : undefined, antibiotic: abx || undefined }] });
    setName(""); setReason(""); setWd(""); setAbx(false);
  };
  const del = (id: string) => onChange({ ...round, meds: (round.meds ?? []).filter((m) => m.id !== id) });

  return (
    <div className="space-y-4">
      {conflicts.map(({ med, clearDay }) => (
        <div key={med.id} className="banner banner-error">
          <Icon name="warning" />
          <span><b>{med.name}</b>: فترة السحب بتخلص يوم {n(clearDay)}، بعد يوم البيع ({n(round.marketDay)}). ما تبيعش قبل يوم {n(clearDay)} عشان بواقي الدوا في اللحم.</span>
        </div>
      ))}
      {active.length > 0 && (
        <section className="card space-y-2 bg-tertiary-container p-4">
          <h2 className="flex items-center gap-2 font-semibold text-on-tertiary-container"><Icon name="medication" /> شغال النهارده</h2>
          {active.map((m) => (
            <p key={m.id} className="text-on-tertiary-container"><b>{m.name}</b> · يوم {n(today - m.startDay + 1)} من {n(m.days)}{m.reason ? ` · ${m.reason}` : ""}</p>
          ))}
        </section>
      )}

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">سجّل علاج</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label" htmlFor="mn">اسم الدوا</label>
            <input id="mn" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="زي ما مكتوب على العلبة" />
          </div>
          <div className="col-span-2">
            <label className="label" htmlFor="mr">ليه؟ (اختياري)</label>
            <input id="mr" className="field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلاً: كوكسيديا، بكتش الدكتور" />
          </div>
          <div>
            <label className="label" htmlFor="ms">بدأ يوم</label>
            <input id="ms" inputMode="numeric" className="field num" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="md">لمدة كام يوم</label>
            <input id="md" inputMode="numeric" className="field num" value={days} onChange={(e) => setDays(e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="label" htmlFor="mw">فترة السحب قبل الذبح (أيام)</label>
            <input id="mw" inputMode="numeric" className="field num" value={wd} onChange={(e) => setWd(e.target.value)} placeholder="مكتوبة في نشرة الدوا" />
          </div>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-primary" checked={abx} onChange={(e) => setAbx(e.target.checked)} /> ده مضاد حيوي (هنفكّرك بالبروبيوتيك بعده)
        </label>
        <button className="btn btn-primary w-full" onClick={add} disabled={!name.trim()}><Icon name="add" /> سجّل</button>
        <p className="text-xs text-on-surface-variant">اكتب العلاج اللي الدكتور كتبهولك بس. عنبر مش بيوصف أدوية.</p>
      </section>

      <details className="card p-4">
        <summary className="cursor-pointer font-semibold">قواعد المضاد الحيوي</summary>
        <ul className="mt-2 space-y-1.5 text-sm">
          {ANTIBIOTIC_RULES.map((t) => <li key={t} className="flex gap-2"><Icon name="check" size={16} className="mt-1 shrink-0 text-primary" />{t}</li>)}
        </ul>
        <Link href="/guides/support" className="mt-2 inline-block text-sm font-semibold text-primary">دليل المقويات والدعم</Link>
      </details>

      {list.length === 0 ? <Empty text="مفيش علاجات متسجلة في الدورة دي." /> : (
        <section className="card overflow-hidden">
          <h2 className="p-4 pb-2 font-semibold">العلاجات</h2>
          <ul>
            {list.map((m) => (
              <li key={m.id} className="flex items-center gap-3 border-t border-outline-variant px-4 py-3">
                <div className="flex-1">
                  <div className="font-bold">{m.name}</div>
                  <div className="text-xs text-on-surface-variant">من يوم {n(m.startDay)} لمدة {n(m.days)} أيام{m.reason ? ` · ${m.reason}` : ""}{m.withdrawalDays ? ` · سحب ${n(m.withdrawalDays)} يوم` : ""}</div>
                </div>
                <button className="btn-text p-2 text-on-surface-variant" aria-label="امسح" onClick={() => del(m.id)}><Icon name="delete" size={20} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
