"use client";
import { useState } from "react";
import { mortality } from "@/lib/calc";
import { computeStats } from "@/lib/broiler";
import { useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { NumInput, Result, ToolPage, f, num } from "@/components/Tool";

export default function MortalityPage() {
  const { rounds } = useRounds();
  const [placed, setPlaced] = useState("");
  const [deaths, setDeaths] = useState("");
  const { round: cur } = useCurrentRound(rounds);
  const r = cur;
  const m = mortality(num(placed), num(deaths));

  return (
    <ToolPage title="حاسبة نسبة النفوق" intro="نسبة النفوق من أول الدورة، وعدد اللي فاضل حي، وهل ده طبيعي ولا لأ."
      problem={{ t: "النفوق بيتعد، بس ما بيتحسبش", d: ["أغلب المربيين بيعرفوا عدد النافق النهارده، بس ما يعرفوش النسبة من أول الدورة ولا يقارنوها بالطبيعي.", "النفوق اللي بيزيد شوية بشوية أخطر من يوم واحد عالي، لأنه ما بيبانش غير لما تحسبه."] }}
      why={[
        { t: "إنذار بدري", d: "زيادة النفوق يومين ورا بعض غالباً أول علامة لمرض." },
        { t: "بيأثر على المكسب", d: "كل طائر بيموت أكل علف ودوا قبل ما يموت، فخسارته أكبر من تمن الكتكوت." },
        { t: "تقييم الكتكوت", d: "نفوق الأسبوع الأول العالي بيقولك حاجة عن جودة الكتكوت والمفرخ." },
        { t: "قرار سريع", d: "تعرف إمتى تكلم الدكتور قبل ما المشكلة تكبر." },
      ]}
      uses={[
        { t: "متابعة يومية", d: "سجّل النافق كل يوم وشوف الرسم في خانة الأداء." },
        { t: "مقارنة مفرخ", d: "قارن نفوق أول أسبوع بين كتاكيت من مفرخين مختلفين." },
      ]}
      faq={[
        { q: "النفوق الطبيعي كام؟", a: "في التسمين الأبيض: أول أسبوع أقل من 1٪، وبعده أقل من 0.1٪ في اليوم، والدورة كلها أقل من 4-5٪ في ظروف كويسة." },
        { q: "إمتى أقلق؟", a: "لو النفوق اتضاعف عن امبارح، أو عدّى 0.3٪ في يوم بعد الأسبوع الأول، أو قلّ الشرب فجأة. ساعتها افتح التشخيص وكلّم دكتور." },
        { q: "أحسب النسبة من الأول ولا من الحي؟", a: "النسبة الكلية من عدد الكتاكيت في الأول. النسبة اليومية من الحي في أول اليوم، وده اللي عنبر بيعمله في التنبيهات." },
      ]}
      related={[{ href: "/diagnose", label: "التشخيص بالأعراض" }, { href: "/tools/fcr", label: "معامل التحويل" }, { href: "/vet", label: "كلّم دكتور" }]}
    >
      {r && (
        <button className="btn btn-ghost w-full" onClick={() => { setPlaced(String(r.chicks)); setDeaths(String(computeStats(r).totalDeaths)); }}>
          خد الأرقام من دورتي ({r.name})
        </button>
      )}
      <div className="card grid grid-cols-2 gap-4 p-4">
        <NumInput id="placed" label="الكتاكيت في الأول" value={placed} set={setPlaced} />
        <NumInput id="deaths" label="النافق لحد النهارده" value={deaths} set={setDeaths} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Result big label="نسبة النفوق" value={m ? `${f(m.pct, 2)}%` : "—"} />
        <Result label="الطيور الحية" value={m ? f(m.alive) : "—"} sub={m ? `نسبة الحي ${f(m.livability, 1)}%` : undefined} />
      </div>
      {m && <p className={`banner ${m.pct > 5 ? "banner-error" : m.pct > 3 ? "banner-warn" : "banner-info"}`}>{m.pct > 5 ? "النفوق عالي. راجع التشخيص وكلّم دكتور." : m.pct > 3 ? "النفوق فوق المتوسط شوية. تابع بالرسم اليومي." : "النفوق في الحدود الطبيعية لحد دلوقتي."}</p>}
    </ToolPage>
  );
}
