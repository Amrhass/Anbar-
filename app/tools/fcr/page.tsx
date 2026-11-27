"use client";
import { useState } from "react";
import { fcr, epef } from "@/lib/calc";
import { computeStats, roundDay } from "@/lib/broiler";
import { useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { NumInput, Result, ToolPage, f, num } from "@/components/Tool";

export default function FcrPage() {
  const { rounds } = useRounds();
  const [birds, setBirds] = useState("");
  const [weight, setWeight] = useState("");
  const [feed, setFeed] = useState("");
  const [age, setAge] = useState("");
  const [placed, setPlaced] = useState("");

  const { round: cur } = useCurrentRound(rounds);
  const r = cur;
  const fill = () => {
    if (!r) return;
    const s = computeStats(r);
    setBirds(String(s.alive));
    setPlaced(String(r.chicks));
    setFeed(String(s.totalFeedKg || ""));
    setAge(String(Math.max(1, roundDay(r.startDate))));
    if (s.lastWeightG) setWeight(String(s.lastWeightG));
  };

  const v = fcr(num(feed), num(birds), num(weight));
  const live = num(placed) > 0 && num(birds) > 0 ? (num(birds) / num(placed)) * 100 : NaN;
  const e = v && isFinite(live) && num(age) > 0 ? epef(live, num(weight) / 1000, num(age), v) : null;

  return (
    <ToolPage title="حاسبة معامل التحويل" intro="كام كيلو علف عشان تطلع كيلو لحم. أهم رقم في الدورة، واحسبه في ثواني."
      problem={{ t: "ناس كتير بتحسب التحويل غلط", d: ["أغلب الناس بتقسم العلف على الوزن وخلاص، من غير ما تشيل وزن الكتكوت وهو داخل ولا تحسب الطيور الحية بس. الرقم اللي بيطلع ما بيقولش حاجة.", "التحويل الصح هو أساس كل قرار بعده: من شرا العلف لحد ميعاد البيع."] }}
      why={[
        { t: "بيحدد المكسب", d: "العلف حوالي 70٪ من تكلفة الدورة. كل 0.1 في التحويل فرقها آلاف." },
        { t: "علامة صحة", d: "لو التحويل بدأ يعلى فجأة، ممكن يكون أول علامة مرض أو مشكلة في التهوية." },
        { t: "مقارنة", d: "قارن الدورات والمواسم والعنابر برقم واحد." },
        { t: "تفاوض مع المصنع", d: "اتكلم مع شركة العلف بأرقام حقيقية مش بإحساس." },
      ]}
      uses={[
        { t: "مراجعة آخر الدورة", d: "احسب التحويل بعد كل بيعة واكتبه." },
        { t: "تجربة شركة علف", d: "جرّب شركة جديدة وقارن تحويلها بالقديمة." },
        { t: "مقارنة عنبرين", d: "اعرف أنهي عنبر إدارته أحسن." },
        { t: "هدف للدورة الجاية", d: "حط رقم مستهدف وتابعه أسبوع بأسبوع." },
      ]}
      faq={[
        { q: "التحويل الكويس كام؟", a: "في التسمين الأبيض (كوب وروس) ما بين 1.5 و1.8 تقريباً عند 35 يوم في ظروف كويسة. في الحقل المصري 1.6 لـ 1.9 شائع. السلالات البلدي والساسو تحويلها أعلى طبيعي." },
        { q: "أحسب علف الطيور اللي ماتت؟", a: "أيوه. العلف الكلي يعني كل العلف اللي اتحط، حتى اللي أكلته طيور ماتت بعدين. ده اللي بيدّي الرقم الحقيقي." },
        { q: "يعني إيه معامل الكفاءة EPEF؟", a: "رقم بيجمع نسبة الحي والوزن والعمر والتحويل. فوق 300 كويس، فوق 350 ممتاز." },
        { q: "عنبر بيحسبه لوحده؟", a: "أيوه. لو بتسجل العلف اليومي والوزن في دورتي، التحويل بيتحسب لوحده في خانة الأداء." },
      ]}
      related={[{ href: "/tools/profit", label: "حاسبة المكسب" }, { href: "/tools/feed", label: "العلف المطلوب" }, { href: "/tools/mortality", label: "نسبة النفوق" }, { href: "/round", label: "دورتي" }]}
    >
      {r && <button className="btn btn-ghost w-full" onClick={fill}>خد الأرقام من دورتي ({r.name})</button>}
      <div className="card grid grid-cols-2 gap-4 p-4">
        <NumInput id="birds" label="الطيور الحية" value={birds} set={setBirds} />
        <NumInput id="weight" label="متوسط الوزن" value={weight} set={setWeight} suffix="جم" />
        <NumInput id="feed" label="العلف الكلي من أول الدورة" value={feed} set={setFeed} suffix="كجم" />
        <NumInput id="age" label="العمر" value={age} set={setAge} suffix="يوم" hint="اختياري، لمعامل الكفاءة" />
        <NumInput id="placed" label="الكتاكيت في الأول" value={placed} set={setPlaced} hint="اختياري، لمعامل الكفاءة" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Result big label="معامل التحويل" value={v ? f(v, 2) : "—"} sub={v ? `كل كيلو لحم أكل ${f(v, 2)} كيلو علف` : "دخّل الطيور والوزن والعلف"} />
        <Result label="معامل الكفاءة الأوروبي (EPEF)" value={e ? f(e, 0) : "—"} sub={e ? "بيجمع الحي والوزن والعمر والتحويل في رقم واحد. كل ما يعلى أحسن" : "محتاج العمر وعدد الكتاكيت في الأول"} />
      </div>
      <p className="text-sm text-on-surface-variant">المعادلة: العلف ÷ (عدد الطيور × (متوسط الوزن − وزن الكتكوت 42 جم)).</p>
    </ToolPage>
  );
}
