"use client";
import { useEffect, useRef, useState } from "react";
import { profit } from "@/lib/calc";
import { computeStats } from "@/lib/broiler";
import { useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { usePrices } from "@/components/Prices";
import { NumInput, Result, ToolPage, f, num } from "@/components/Tool";

const mid = (x?: { min: number; max: number }) => (x ? Math.round((x.min + x.max) / 2 * 100) / 100 : undefined);

export default function ProfitPage() {
  const prices = usePrices();
  const { rounds } = useRounds();
  const [chicks, setChicks] = useState("5000");
  const [chickPrice, setChickPrice] = useState("");
  const [feedKg, setFeedKg] = useState("");
  const [feedPrice, setFeedPrice] = useState("");
  const [other, setOther] = useState("");
  const [sold, setSold] = useState("");
  const [weight, setWeight] = useState("2");
  const [kgPrice, setKgPrice] = useState("");
  const filled = useRef(false);

  // املا الأسعار من البورصة أول ما توصل
  useEffect(() => {
    if (filled.current || prices.status !== "ok") return;
    filled.current = true;
    const items = prices.report?.items ?? [];
    const get = (k: string) => mid(items.find((i) => i.key === k));
    const c = get("chick_white"); if (c) setChickPrice(String(c));
    const w = get("white_farm"); if (w) setKgPrice(String(w));
    const feeds = (prices.companies?.companies ?? []).map((x) => x.finisher ?? x.grower ?? x.starter).filter((x): x is number => !!x);
    if (feeds.length) setFeedPrice(String(Math.min(...feeds)));
  }, [prices]);

  const n = num(chicks);
  const fk = feedKg ? num(feedKg) : n * 3.5; // تقدير: 3.5 كجم للطائر لو مش مكتوب
  const s = num(sold) || Math.round(n * 0.95);
  const r = profit({ chicks: n, chickPrice: num(chickPrice) || 0, feedKg: fk, feedPricePerTon: num(feedPrice) || 0, otherCosts: num(other) || 0, birdsSold: s, avgWeightKg: num(weight), pricePerKg: num(kgPrice) || 0 });
  const ok = n > 0 && num(chickPrice) > 0 && num(feedPrice) > 0 && num(kgPrice) > 0 && num(weight) > 0;
  const { round: cur } = useCurrentRound(rounds);
  const round = cur;

  return (
    <ToolPage title="حاسبة مكسب الدورة" intro="احسب الدورة هتكسب كام قبل ما تدخلها، وأقل سعر تبيع بيه من غير خسارة."
      problem={{ t: "الدورة بتتحسب في الآخر، والقرار بيتاخد في الأول", d: ["أغلب المربيين بيعرفوا كسبوا ولا خسروا بعد ما يبيعوا. بس وقت ما بتشتري الكتكوت ممكن تعرف السعر اللي لازم تبيع بيه عشان ما تخسرش.", "الأسعار هنا بتتملي لوحدها من بورصة النهارده، وتقدر تغيرها."] }}
      why={[
        { t: "سعر التعادل", d: "تعرف أقل سعر للكيلو تبيع بيه من غير خسارة، فما تتضغطش من التاجر." },
        { t: "تدخل ولا تستنى", d: "لو الكتكوت غالي والفرخ رخيص، الحاسبة تقولك قبل ما تدفع." },
        { t: "العلف أكبر بند", d: "تشوف نسبة العلف من التكلفة، وتعرف فرق شركة عن شركة." },
        { t: "مقارنة السيناريوهات", d: "غيّر الوزن أو السعر وشوف المكسب بيتغير إزاي." },
      ]}
      faq={[
        { q: "الأسعار جاية منين؟", a: "من أسعار البورصة اليومية اللي في صفحة الأسعار: سعر الكتكوت الأبيض، والفرخ الأبيض في المزرعة، وأرخص علف ناهي من الشركات. دي أسعار استرشادية وبتختلف من منطقة للتانية." },
        { q: "لو ما كتبتش العلف؟", a: "بنفترض 3.5 كجم للطائر، وده متوسط تسمين أبيض لحد 35 يوم. اكتب الرقم الحقيقي لو تعرفه." },
        { q: "مصاريف تانية يعني إيه؟", a: "الأدوية والتحصينات والفرشة والغاز والكهربا والعمالة والإيجار. اجمعهم في رقم واحد." },
        { q: "عايز أحسب دورتي الحقيقية؟", a: "سجّل المصاريف والمبيعات في دورتي في خانة الحسابات، وهتطلعلك المكسب الحقيقي وتكلفة الكيلو." },
      ]}
      related={[{ href: "/prices", label: "أسعار النهارده" }, { href: "/tools/fcr", label: "معامل التحويل" }, { href: "/tools/feed", label: "العلف المطلوب" }, { href: "/round", label: "حسابات دورتي" }]}
    >
      {round && (
        <button className="btn btn-ghost w-full" onClick={() => { setChicks(String(round.chicks)); const s = computeStats(round); setSold(String(s.alive)); if (s.totalFeedKg) setFeedKg(String(s.totalFeedKg)); }}>
          خد الأرقام من دورتي ({round.name})
        </button>
      )}
      {prices.status === "ok" && <p className="text-sm text-on-surface-variant">الأسعار متملية من بورصة النهارده. غيّرها لو سعرك مختلف.</p>}
      <div className="card space-y-4 p-4">
        <h2 className="font-semibold">التكلفة</h2>
        <div className="grid grid-cols-2 gap-4">
          <NumInput id="chicks" label="عدد الكتاكيت" value={chicks} set={setChicks} />
          <NumInput id="cp" label="سعر الكتكوت" value={chickPrice} set={setChickPrice} suffix="ج" />
          <NumInput id="fk" label="العلف الكلي" value={feedKg} set={setFeedKg} suffix="كجم" hint={feedKg ? undefined : `فاضي = ${f(n * 3.5)} كجم تقدير`} />
          <NumInput id="fp" label="سعر طن العلف" value={feedPrice} set={setFeedPrice} suffix="ج" />
          <NumInput id="oc" label="مصاريف تانية" value={other} set={setOther} suffix="ج" hint="دوا، فرشة، غاز، عمالة" />
        </div>
        <h2 className="pt-2 font-semibold">البيع</h2>
        <div className="grid grid-cols-2 gap-4">
          <NumInput id="sold" label="عدد اللي هيتباع" value={sold} set={setSold} hint={sold ? undefined : `فاضي = ${f(Math.round(n * 0.95))} (نفوق 5٪)`} />
          <NumInput id="w" label="متوسط الوزن" value={weight} set={setWeight} suffix="كجم" />
          <NumInput id="kp" label="سعر الكيلو" value={kgPrice} set={setKgPrice} suffix="ج" />
        </div>
      </div>
      {ok ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Result big label={r.net >= 0 ? "المكسب المتوقع" : "الخسارة المتوقعة"} value={`${f(Math.abs(r.net))} ج`} sub={`${f(Math.abs(r.perBird), 1)} ج في الطائر`} />
          <Result label="أقل سعر للكيلو من غير خسارة" value={`${f(r.breakEvenPrice, 2)} ج`} sub={`السعر دلوقتي ${f(num(kgPrice), 2)} ج`} />
          <Result label="التكلفة الكلية" value={`${f(r.cost)} ج`} sub={`العلف ${f(r.feedShare)}% منها`} />
          <Result label="الإيراد" value={`${f(r.revenue)} ج`} sub={`${f(r.kgSold)} كجم`} />
        </div>
      ) : <p className="banner banner-info">اكتب سعر الكتكوت وسعر طن العلف وسعر الكيلو عشان نحسب.</p>}
    </ToolPage>
  );
}
