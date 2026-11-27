"use client";
import type { Round } from "@/lib/broiler";
import { computeStats, eggSummary } from "@/lib/broiler";
import { breedInfo, isLayer } from "@/lib/breeds";
import { moneySummary, catLabel } from "@/lib/round-extra";
import { epef } from "@/lib/calc";
import { Icon } from "@/components/Icons";
import { egp, n } from "./ui";

export function Report({ round, showMoney = true }: { round: Round; showMoney?: boolean }) {
  const s = computeStats(round);
  const m = moneySummary(round);
  const liv = round.chicks > 0 ? (s.alive / round.chicks) * 100 : 0;
  const ep = s.fcr && s.lastWeightG && s.lastWeightDay ? epef(liv, s.lastWeightG / 1000, s.lastWeightDay, s.fcr) : null;
  const rows: [string, string][] = [
    ["السلالة", breedInfo(round.breed)?.name ?? round.breed],
    ["تاريخ الوصول", new Date(round.startDate + "T00:00:00").toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" })],
    ["عدد الكتاكيت", n(round.chicks)],
    ["الحي", n(s.alive)],
    ["النفوق", `${n(s.totalDeaths)} (${n(s.mortalityPct, 2)}%)`],
    ["العلف المستهلك", `${n(s.totalFeedKg)} كجم`],
    ["آخر وزن", s.lastWeightG ? `${n(s.lastWeightG)} جم يوم ${n(s.lastWeightDay!)}` : "—"],
    ...(isLayer(round.breed) ? (() => {
      const e = eggSummary(round);
      return [
        ["البيض الكلي", `${n(e.totalEggs)} بيضة (${n(Math.floor(e.totalEggs / 30))} طبق)`],
        ["بيض للفرخة", n(e.perHen, 1)],
        ["آخر نسبة إنتاج", e.henDay != null ? `${n(e.henDay, 1)}%${e.std ? ` (المعيار ${n(e.std, 0)}%)` : ""}` : "—"],
        ["علف للبيضة", e.feedPerEggG ? `${n(e.feedPerEggG)} جم` : "—"],
      ] as [string, string][];
    })() : [
      ["معامل التحويل", s.fcr ? n(s.fcr, 2) : "—"],
      ["معامل الكفاءة EPEF", ep ? n(ep) : "—"],
    ] as [string, string][]),
    ["التحصينات اللي اتعملت", `${n(round.doneVaccines.length)} من ${n(round.vaccines.length)}`],
    ["العلاجات", n((round.meds ?? []).length)],
  ];
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2">
        <button className="btn btn-primary flex-1" onClick={() => window.print()}><Icon name="print" /> اطبع أو احفظ PDF</button>
      </div>
      <section className="card print-sheet space-y-4 p-5">
        <div>
          <h2 className="text-xl font-semibold">تقرير {round.name}</h2>
          <p className="text-sm text-on-surface-variant">من عنبر · {new Date().toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <table className="num w-full text-sm">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="border-t border-outline-variant"><td className="py-2 text-on-surface-variant">{k}</td><td className="py-2 font-bold">{v}</td></tr>
            ))}
          </tbody>
        </table>
        {showMoney && (m.expenses > 0 || m.income > 0) && (
          <>
            <h3 className="font-semibold">الحسابات</h3>
            <table className="num w-full text-sm">
              <tbody>
                {m.byCat.map((c) => <tr key={c.cat} className="border-t border-outline-variant"><td className="py-2 text-on-surface-variant">{catLabel(c.cat)}</td><td className="py-2">{egp(c.amount)}</td></tr>)}
                <tr className="border-t border-outline-variant"><td className="py-2 font-bold">إجمالي المصاريف</td><td className="py-2 font-bold">{egp(m.expenses)}</td></tr>
                <tr className="border-t border-outline-variant"><td className="py-2 font-bold">المبيعات</td><td className="py-2 font-bold">{egp(m.income)}</td></tr>
                <tr className="border-t border-outline-variant"><td className="py-2 font-bold">{m.net >= 0 ? "صافي المكسب" : "صافي الخسارة"}</td><td className={`py-2 font-bold ${m.net >= 0 ? "text-primary" : "text-error"}`}>{egp(Math.abs(m.net))}</td></tr>
              </tbody>
            </table>
          </>
        )}
      </section>
    </div>
  );
}
