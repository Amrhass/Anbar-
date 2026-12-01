"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PRICE_LABELS, daysOld, type CompanyReport, type PriceKey, type PriceReport } from "@/lib/prices";
import { ar } from "@/lib/broiler";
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

export function whenLabel(date: string) {
  const d = daysOld(date);
  if (d <= 0) return "النهارده";
  if (d === 1) return "امبارح";
  return ar(`من ${d} أيام`);
}

/** كارت صغير في شاشة النهارده */
export function PricesStrip() {
  const s = usePrices();
  if (s.status === "error" || (s.status === "ok" && !s.report)) return null;
  const pick: PriceKey[] = ["white_farm", "sasso_farm", "egg_carton", "chick_white"];
  return (
    <Link href="/prices" className="block rounded-3xl bg-surface-low p-4 transition-colors hover:bg-surface-mid">
      <div className="mb-3 flex items-center justify-between text-sm text-on-surface-variant">
        <span className="font-medium">بورصة الدواجن {s.status === "ok" && s.report ? `· ${whenLabel(s.report.date)}` : ""}</span>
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
      {s.status === "ok" && s.report && <div className="mt-2 text-xs text-on-surface-variant">المصدر: {s.report.source.name}</div>}
    </Link>
  );
}
