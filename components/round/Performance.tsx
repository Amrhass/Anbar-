"use client";
import { useState } from "react";
import { type Round, computeStats, targetWeightG, dailyFeedPerBirdG, roundDay, eggSummary } from "@/lib/broiler";
import { breedInfo, isLayer } from "@/lib/breeds";
import { layerStd } from "@/lib/layers";
import { forecastDay, projectedWeightG, defaultGoalG } from "@/lib/round-extra";
import { epef } from "@/lib/calc";
import { dateForDay } from "@/lib/broiler";
import { Big, Empty, n, toNum } from "./ui";

/** رسم خطين: الفعلي والمستهدف */
function LineChart({ points, target, unit, maxDay }: { points: { x: number; y: number }[]; target: { x: number; y: number }[]; unit: string; maxDay: number }) {
  const W = 320, H = 170, P = 28;
  const maxY = Math.max(1, ...points.map((p) => p.y), ...target.map((p) => p.y)) * 1.1;
  const X = (x: number) => W - P - ((x - 1) / Math.max(1, maxDay - 1)) * (W - 2 * P); // RTL: اليوم 1 على اليمين
  const Y = (y: number) => H - P - (y / maxY) * (H - 2 * P);
  const path = (ps: { x: number; y: number }[]) => ps.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} direction="ltr" className="w-full" role="img" aria-label="رسم بياني">
      {[0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}>
          <line x1={P} x2={W - P} y1={Y(maxY * t / 1.1)} y2={Y(maxY * t / 1.1)} stroke="var(--color-outline-variant)" strokeWidth="0.5" />
          <text x={W - 2} y={Y(maxY * t / 1.1) + 3} fontSize="8" textAnchor="end" fill="var(--color-on-surface-variant)">{n(maxY * t / 1.1)}</text>
        </g>
      ))}
      {[1, Math.round(maxDay / 2), maxDay].map((d) => (
        <text key={d} x={X(d)} y={H - 8} fontSize="8" textAnchor="middle" fill="var(--color-on-surface-variant)">يوم {n(d)}</text>
      ))}
      <path d={path(target)} fill="none" stroke="var(--color-outline)" strokeWidth="1.5" strokeDasharray="4 3" />
      {points.length > 1 && <path d={path(points)} fill="none" stroke="var(--color-primary)" strokeWidth="2.5" />}
      {points.map((p) => <circle key={p.x} cx={X(p.x)} cy={Y(p.y)} r="3.5" fill="var(--color-primary)" />)}
      <text x={P} y={12} fontSize="8" fill="var(--color-on-surface-variant)">{unit}</text>
    </svg>
  );
}

function Bars({ data, maxDay, limit }: { data: { x: number; y: number }[]; maxDay: number; limit: number }) {
  const W = 320, H = 120, P = 20;
  const maxY = Math.max(limit * 1.5, ...data.map((d) => d.y));
  const bw = Math.max(2, (W - 2 * P) / maxDay - 1);
  const X = (x: number) => W - P - (x / maxDay) * (W - 2 * P);
  const Y = (y: number) => H - P - (y / maxY) * (H - 2 * P);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} direction="ltr" className="w-full" role="img" aria-label="النفوق اليومي">
      <line x1={P} x2={W - P} y1={Y(limit)} y2={Y(limit)} stroke="var(--color-error)" strokeWidth="1" strokeDasharray="3 3" />
      <text x={W - P} y={10} fontSize="9" direction="rtl" textAnchor="start" fill="var(--color-error)">- - الحد بعد أول أسبوع {n(limit, 1)}%</text>
      {data.map((d) => (
        <rect key={d.x} x={X(d.x)} y={Y(d.y)} width={bw} height={Math.max(0.5, H - P - Y(d.y))} rx="1" fill={d.y > (d.x <= 7 ? 0.5 : limit) ? "var(--color-error)" : "var(--color-primary)"} />
      ))}
      <text x={W - P} y={H - 6} fontSize="8" textAnchor="end" fill="var(--color-on-surface-variant)">يوم 1</text>
      <text x={P} y={H - 6} fontSize="8" fill="var(--color-on-surface-variant)">يوم {n(maxDay)}</text>
    </svg>
  );
}

function LayerPerformance({ round }: { round: Round }) {
  const today = Math.max(1, roundDay(round.startDate));
  const info = breedInfo(round.breed);
  const e = eggSummary(round, today);
  const logs = [...round.logs].sort((a, b) => a.day - b.day);
  let alive = round.chicks;
  const hd: { x: number; y: number }[] = [];
  const mort: { x: number; y: number }[] = [];
  for (const l of logs) {
    if (l.eggs != null && alive > 0) hd.push({ x: l.day, y: (l.eggs / alive) * 100 });
    mort.push({ x: l.day, y: alive > 0 ? (l.deaths / alive) * 100 : 0 });
    alive -= l.deaths;
  }
  const first = Math.max(1, Math.min(...logs.map((l) => l.day), today));
  const last = Math.max(today, ...logs.map((l) => l.day));
  const span = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const stdLine = info.std === "none" ? [] : span.filter((d) => d >= 119).map((d) => ({ x: d - first + 1, y: layerStd(d).henDay }));
  const shift = (ps: { x: number; y: number }[]) => ps.map((p) => ({ x: p.x - first + 1, y: p.y }));
  const weights = logs.filter((l) => l.avgWeightG).map((l) => ({ x: l.day - first + 1, y: l.avgWeightG! }));
  const wStd = info.std === "brown" ? span.map((d) => ({ x: d - first + 1, y: layerStd(d).bodyG })) : [];
  if (logs.length === 0) return <Empty text="سجّل النافق والبيض والعلف من خانة النهارده، والأرقام والرسوم هتظهر هنا." />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Big label="نسبة الإنتاج" value={e.henDay != null ? `${n(e.henDay, 1)}%` : "—"} sub={e.std ? `المعيار ${n(e.std, 0)}%` : e.lastDay ? `يوم ${n(e.lastDay)}` : "سجّل البيض"} tone={e.henDay != null && e.std ? (e.henDay >= e.std - 5 ? "good" : "bad") : undefined} />
        <Big label="البيض الكلي" value={n(e.totalEggs)} sub={`${n(Math.floor(e.totalEggs / 30))} طبق`} />
        <Big label="بيض للفرخة" value={n(e.perHen, 1)} sub="من أول التسجيل" />
        <Big label="علف للبيضة" value={e.feedPerEggG ? `${n(e.feedPerEggG)} جم` : "—"} sub={e.feedPerEggG ? `${n((e.feedPerEggG * 12) / 1000, 2)} كجم للدستة` : "سجّل العلف والبيض"} />
      </div>
      <section className="card p-4">
        <h2 className="font-semibold">الإنتاج % يوم بيوم</h2>
        <p className="mb-2 text-sm text-on-surface-variant">{info.std === "none" ? "الأخضر = إنتاجك." : "الخط المتقطع = معيار Hy-Line Brown. الأخضر = إنتاجك."}</p>
        {hd.length ? <LineChart points={shift(hd)} target={stdLine} unit="%" maxDay={span.length} /> : <Empty text="أول ما البيض يبدأ سجّل عدده كل يوم." />}
      </section>
      {(weights.length > 0 || wStd.length > 0) && (
        <section className="card p-4">
          <h2 className="font-semibold">وزن الجسم</h2>
          <p className="mb-2 text-sm text-on-surface-variant">في التربية الوزن ده أهم رقم: الفرخة اللي ما وصلتش لوزنها مش هتوصل للذروة.</p>
          {weights.length ? <LineChart points={weights} target={wStd} unit="جم" maxDay={span.length} /> : <Empty text="اوزن عينة كل أسبوع وسجّل المتوسط." />}
        </section>
      )}
      <section className="card p-4">
        <h2 className="font-semibold">النفوق اليومي %</h2>
        <Bars data={shift(mort)} maxDay={span.length} limit={0.05} />
      </section>
    </div>
  );
}

export function Performance({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  return isLayer(round.breed) ? <LayerPerformance round={round} /> : <BroilerPerformance round={round} onChange={onChange} />;
}

function BroilerPerformance({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  const s = computeStats(round);
  const today = Math.max(1, roundDay(round.startDate));
  const maxDay = Math.max(round.marketDay, ...round.logs.map((l) => l.day));
  const goal = round.goalWeightG ?? defaultGoalG(round.breed);
  const [goalText, setGoalText] = useState(String(goal));
  const fc = forecastDay(round, goal);

  const weights = round.logs.filter((l) => l.avgWeightG).map((l) => ({ x: l.day, y: l.avgWeightG! })).sort((a, b) => a.x - b.x);
  const target = Array.from({ length: maxDay }, (_, i) => ({ x: i + 1, y: targetWeightG(i + 1, round.breed) }));

  let alive = round.chicks;
  const mort = [...round.logs].sort((a, b) => a.day - b.day).map((l) => {
    const pct = alive > 0 ? (l.deaths / alive) * 100 : 0;
    alive -= l.deaths;
    return { x: l.day, y: pct };
  });

  const feedRows = [...round.logs].filter((l) => l.feedKg).sort((a, b) => b.day - a.day).slice(0, 7).map((l) => {
    const aliveThen = round.chicks - round.logs.filter((x) => x.day < l.day).reduce((a, x) => a + x.deaths, 0);
    const per = aliveThen > 0 ? (l.feedKg! * 1000) / aliveThen : 0;
    const std = dailyFeedPerBirdG(l.day, round.breed);
    return { day: l.day, per, std, diff: std ? (per - std) / std : 0 };
  });

  const liv = round.chicks > 0 ? (s.alive / round.chicks) * 100 : 0;
  const ep = s.fcr && s.lastWeightG && s.lastWeightDay ? epef(liv, s.lastWeightG / 1000, s.lastWeightDay, s.fcr) : null;
  const proj = projectedWeightG(round, today);

  if (round.logs.length === 0) return <Empty text="سجّل النافق والعلف والوزن من خانة النهارده، والأرقام والرسوم هتظهر هنا." />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Big label="معامل التحويل" value={s.fcr ? n(s.fcr, 2) : "—"} sub={s.lastWeightDay ? `حسب وزن يوم ${n(s.lastWeightDay)}` : "سجّل وزن"} />
        <Big label="معامل الكفاءة EPEF" value={ep ? n(ep) : "—"} sub="كل ما يعلى أحسن" />
        <Big label="نسبة الحي" value={`${n(liv, 1)}%`} tone={liv < 95 ? "bad" : undefined} />
        <Big label="الوزن النهارده تقريباً" value={proj ? `${n(proj)} جم` : "—"} sub={proj ? "متوقع من آخر وزنة" : "سجّل وزن"} />
      </div>

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">توقع البيع</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-40">
            <label className="label" htmlFor="goal">وزن البيع اللي عايزه (جم)</label>
            <input id="goal" inputMode="numeric" className="field num" value={goalText} onChange={(e) => setGoalText(e.target.value)}
              onBlur={() => { const v = toNum(goalText); if (v > 300 && v < 6000) onChange({ ...round, goalWeightG: v }); }} />
          </div>
          {fc ? (
            <p className="min-w-[220px] flex-1 text-on-surface">
              هتوصل <b className="num">{n(goal)} جم</b> تقريباً يوم <b className="num">{n(fc.day)}</b> ({dateForDay(round.startDate, fc.day).toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}).
              <span className="block text-sm text-on-surface-variant">
                الطيور ماشية {fc.ratio >= 1 ? "أحسن من" : "أقل من"} المستهدف بـ {n(Math.abs(fc.ratio - 1) * 100)}% في آخر وزنة.
              </span>
            </p>
          ) : <p className="flex-1 text-on-surface-variant">سجّل متوسط وزن في أي يوم عشان نحسب.</p>}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">الوزن مقابل المستهدف</h2>
        <p className="mb-2 text-sm text-on-surface-variant">الخط المتقطع = المستهدف التقريبي لسلالتك. الأخضر = وزنك.</p>
        {weights.length ? <LineChart points={weights} target={target} unit="جم" maxDay={maxDay} /> : <Empty text="لسه مفيش وزنات. اوزن 50 طائر من أماكن مختلفة وسجّل المتوسط." />}
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">النفوق اليومي %</h2>
        <p className="mb-2 text-sm text-on-surface-variant">العمود الأحمر = يوم النفوق فيه فوق الطبيعي.</p>
        <Bars data={mort} maxDay={maxDay} limit={0.1} />
      </section>

      {feedRows.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="p-4 pb-2 font-semibold">أكل الطائر مقابل المستهدف</h2>
          <table className="num w-full text-sm">
            <thead className="bg-surface-high text-on-surface-variant">
              <tr><th className="p-2 text-start">اليوم</th><th className="p-2 text-start">أكل فعلاً</th><th className="p-2 text-start">المستهدف</th><th className="p-2 text-start">الفرق</th></tr>
            </thead>
            <tbody>
              {feedRows.map((r) => (
                <tr key={r.day} className="border-t border-outline-variant">
                  <td className="p-2 font-bold">{n(r.day)}</td>
                  <td className="p-2">{n(r.per)} جم</td>
                  <td className="p-2">{n(r.std)} جم</td>
                  <td className={`p-2 font-bold ${r.diff < -0.1 ? "text-error" : r.diff > 0.1 ? "text-tertiary" : "text-primary"}`}>{r.diff >= 0 ? "+" : "−"}{n(Math.abs(r.diff) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="p-3 text-xs text-on-surface-variant">أكل أقل من المستهدف بأكتر من 10٪ غالباً أول علامة مرض أو حر أو مشكلة في العلف.</p>
        </section>
      )}
    </div>
  );
}
