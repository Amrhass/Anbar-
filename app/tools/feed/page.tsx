"use client";
import { useState } from "react";
import { feedNeeded } from "@/lib/calc";
import { computeStats, feedPhase, roundDay } from "@/lib/broiler";
import { BREEDS } from "@/lib/breeds";
import { useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { NumInput, Result, ToolPage, f, num } from "@/components/Tool";

export default function FeedPage() {
  const { rounds } = useRounds();
  const [birds, setBirds] = useState("5000");
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("35");
  const [breed, setBreed] = useState("cobb");
  const { round: cur } = useCurrentRound(rounds);
  const r = cur;
  const fill = () => {
    if (!r) return;
    setBirds(String(computeStats(r).alive)); setBreed(r.breed);
    setFrom(String(Math.max(1, roundDay(r.startDate)))); setTo(String(r.marketDay));
  };
  const a = Math.max(1, num(from)), b = num(to);
  const ok = num(birds) > 0 && b >= a;
  const total = ok ? feedNeeded(num(birds), a, b, breed) : null;
  // تقسيم على المراحل
  const phases: { name: string; kg: number }[] = [];
  if (ok) for (let d = a; d <= b; d++) {
    const p = feedPhase(d, breed).name;
    const kg = feedNeeded(num(birds), d, d, breed).kg;
    const last = phases[phases.length - 1];
    if (last && last.name === p) last.kg += kg; else phases.push({ name: p, kg });
  }

  return (
    <ToolPage title="حاسبة العلف المطلوب" intro="هتحتاج كام شكارة بادي ونامي وناهي لحد البيع، عشان تحجز بدري وما يخلصش منك."
      problem={{ t: "العلف بيخلص في أسوأ وقت", d: ["أغلب المربيين بيطلبوا العلف لما يقرب يخلص، وساعات الشحنة تتأخر أو السعر يعلى في نفس الأسبوع.", "لو عارف هتحتاج كام من كل مرحلة، تقدر تحجز وتتفاوض على السعر."] }}
      why={[
        { t: "تخطيط الفلوس", d: "تعرف هتدفع كام في العلف قبل ما تبدأ." },
        { t: "تغيير المرحلة في ميعادها", d: "تعرف إمتى تحتاج النامي والناهي بالظبط." },
        { t: "تفاوض أحسن", d: "طلبية كبيرة محسوبة أحسن من شكاير متفرقة." },
        { t: "ما يخلصش فجأة", d: "سجّل الشحنات في مخزن الدورة وهينبهك قبل ما يخلص." },
      ]}
      faq={[
        { q: "الأرقام دي جاية منين؟", a: "من منحنى أكل تقريبي لكل سلالة، معمول على أهداف السلالات التجارية وموزون على سرعة نمو كل سلالة. الأكل الحقيقي بيزيد في البرد ويقل في الحر." },
        { q: "بيحسب الهدر؟", a: "لأ. زوّد 3-5٪ للهدر لو العلافات مش مظبوطة." },
      ]}
      related={[{ href: "/prices", label: "أسعار العلف" }, { href: "/tools/profit", label: "حاسبة المكسب" }, { href: "/round", label: "مخزن دورتي" }]}
    >
      {r && <button className="btn btn-ghost w-full" onClick={fill}>خد الأرقام من دورتي ({r.name})</button>}
      <div className="card space-y-4 p-4">
        <div>
          <label className="label" htmlFor="breed">السلالة</label>
          <select id="breed" className="field" value={breed} onChange={(e) => setBreed(e.target.value)}>
            {BREEDS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <NumInput id="b" label="عدد الطيور" value={birds} set={setBirds} />
          <NumInput id="f" label="من يوم" value={from} set={setFrom} />
          <NumInput id="t" label="لحد يوم" value={to} set={setTo} />
        </div>
      </div>
      {total && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Result big label="هتحتاج" value={`${f(total.bags50)} شكارة`} sub={`${f(total.tons, 1)} طن`} />
            <Result label="للطائر الواحد" value={`${f(total.kg / num(birds), 2)} كجم`} />
          </div>
          <div className="card overflow-hidden">
            <table className="num w-full text-sm">
              <thead className="bg-surface-high text-on-surface-variant"><tr><th className="p-3 text-start">المرحلة</th><th className="p-3 text-start">شكاير</th><th className="p-3 text-start">كجم</th></tr></thead>
              <tbody>{phases.map((p) => <tr key={p.name} className="border-t border-outline-variant"><td className="p-3 font-bold">{p.name}</td><td className="p-3">{f(Math.ceil(p.kg / 50))}</td><td className="p-3">{f(p.kg)}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </ToolPage>
  );
}
