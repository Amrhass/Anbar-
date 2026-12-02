"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PRICE_LABELS, daysOld, type CompanyReport, type PriceItem, type PriceKey, type PriceReport } from "@/lib/prices";
import { Icon } from "./Icons";

type State = { status: "loading" } | { status: "error" } | { status: "ok"; report: PriceReport | null; companies: CompanyReport | null };

export function usePrices(): State {
  const [s, setS] = useState<State>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    fetch("/api/prices")
      .then((r) => r.json())
      .then((j) => alive && setS(j?.report || j?.companies ? { status: "ok", report: j.report ?? null, companies: j.companies ?? null } : { status: "error" }))
      .catch(() => alive && setS({ status: "error" }));
    return () => { alive = false; };
  }, []);
  return s;
}

export const fmt = (x: number) => x.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 2 });
export const fmtRange = (min: number, max: number) => (min === max ? fmt(min) : `${fmt(min)}–${fmt(max)}`);
export const fmtDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" });

/** تاريخ السعر الفعلي لصنف: تاريخ صفحته عند المصدر، ولو مش معروف تاريخ التقرير كله */
export const itemDate = (report: PriceReport, it?: PriceItem) => it?.date ?? report.date;

/** أقدم تاريخ في مجموعة أصناف، عشان التسمية متقولش "النهارده" على سعر قديم */
export function groupDate(report: PriceReport, items: PriceItem[]): string {
  const dates = items.map((it) => itemDate(report, it));
  return dates.length ? dates.reduce((a, b) => (daysOld(b) > daysOld(a) ? b : a)) : report.date;
}

/** "النهارده" بس لو تاريخ المصدر هو النهارده فعلاً. غير كده التاريخ بيتقال بصراحة */
export function whenLabel(date: string) {
  const d = daysOld(date);
  if (d === 0) return "النهارده";
  if (d === 1) return "امبارح";
  return `آخر سعر ${fmtDate(date)}`;
}

/** كارت صغير في شاشة النهارده */
export function PricesStrip() {
  const s = usePrices();
  if (s.status === "error" || (s.status === "ok" && !s.report)) return null;
  const pick: PriceKey[] = ["white_farm", "sasso_farm", "egg_carton", "chick_white"];
  const shown = s.status === "ok" && s.report ? pick.map((k) => s.report!.items.find((i) => i.key === k)).filter((i): i is PriceItem => !!i) : [];
  return (
    <Link href="/prices" className="block rounded-3xl bg-surface-low p-4 transition-colors hover:bg-surface-mid">
      <div className="mb-3 flex items-center justify-between text-sm text-on-surface-variant">
        <span className="font-medium">بورصة الدواجن {s.status === "ok" && s.report && shown.length ? `· ${whenLabel(groupDate(s.report, shown))}` : ""}</span>
        <Icon name="chevron_left" size={20} />
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {pick.map((k) => {
          const it = s.status === "ok" ? s.report?.items.find((i) => i.key === k) : undefined;
          return (
            <div key={k}>
              <div className="text-xs text-on-surface-variant">{PRICE_LABELS[k].label}</div>
              <div className="num text-lg font-semibold">
                {s.status === "loading" ? <span className="inline-block h-5 w-12 animate-pulse rounded bg-surface-high" /> : it ? fmtRange(it.min, it.max) : "—"}
              </div>
            </div>
          );
        })}
      </div>
      {s.status === "ok" && s.report && (
        <div className="mt-2 text-xs text-on-surface-variant">
          المصدر: {s.report.source.name} · أسعار سوق مُبلَّغ عنها واسترشادية، مش ضمان لسعر التعامل الفعلي في منطقتك
        </div>
      )}
    </Link>
  );
}
