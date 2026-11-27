"use client";
import Link from "next/link";
import { Suspense, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  SYMPTOMS, GROUP_LABELS, MORTALITY_LABELS, diagnose, symptomLabel,
  type MortalityPattern, type SymptomGroup, type DiagnoseResult,
} from "@/lib/diseases";
import { waLink } from "@/lib/config";
import { saveCase } from "@/lib/store";
import { IconAlert } from "@/components/Icons";

const GROUPS: SymptomGroup[] = ["general", "resp", "nervous", "digestive", "pm"];
const STRENGTH: Record<DiagnoseResult["strength"], { label: string; cls: string }> = {
  strong: { label: "تطابق قوي", cls: "bg-error-container text-on-error-container" },
  medium: { label: "تطابق متوسط", cls: "bg-tertiary-container text-on-tertiary-container" },
  weak: { label: "تطابق ضعيف", cls: "bg-surface-high text-on-surface-variant" },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Diagnose />
    </Suspense>
  );
}

function Diagnose() {
  const params = useSearchParams();
  const [day, setDay] = useState(params.get("day") ?? "");
  const [mortality, setMortality] = useState<MortalityPattern>("moderate");
  const [picked, setPicked] = useState<string[]>([]);
  const [showPm, setShowPm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const results = useMemo(
    () => (submitted ? diagnose({ day: Number(day) || 0, symptoms: picked, mortality }) : []),
    [submitted, day, picked, mortality],
  );

  const toggle = (id: string) => {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    setSubmitted(false);
  };

  const summary = useMemo(() => {
    const lines = [
      "حالة من عنبر",
      `عمر الطيور: ${day || "؟"} يوم`,
      `النفوق: ${MORTALITY_LABELS[mortality]}`,
      `الأعراض: ${picked.map(symptomLabel).join("، ")}`,
    ];
    if (results.length) lines.push(`الاحتمالات المبدئية: ${results.map((r) => r.disease.name).join("، ")}`);
    return lines.join("\n");
  }, [day, mortality, picked, results]);

  const canRun = picked.length > 0 && Number(day) > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight text-on-surface">مساعد التشخيص بالأعراض</h1>
        <p className="mt-1 text-on-surface-variant">اختار كل اللي شايفه. كل ما تختار أعراض أكتر، الترتيب بيبقى أدق، والصفة التشريحية بتفرق جداً.</p>
      </div>

      <div className="card grid gap-4 p-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="age">عمر الطيور (يوم)</label>
          <input id="age" inputMode="numeric" className="field num" value={day} placeholder="مثلاً 24"
            onChange={(e) => { setDay(e.target.value.replace(/\D/g, "")); setSubmitted(false); }} />
        </div>
        <fieldset>
          <legend className="label">النفوق</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MORTALITY_LABELS) as MortalityPattern[]).map((m) => (
              <button key={m} type="button" className="chip" aria-pressed={mortality === m} onClick={() => { setMortality(m); setSubmitted(false); }}>
                {MORTALITY_LABELS[m]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {GROUPS.map((g) => {
        if (g === "pm" && !showPm) {
          return (
            <button key={g} className="btn btn-ghost w-full" onClick={() => setShowPm(true)}>
              + فتحت طائر نافق؟ أضف الصفة التشريحية (بتفرق جداً في الدقة)
            </button>
          );
        }
        return (
          <fieldset key={g} className="card p-4">
            <legend className="sr-only">{GROUP_LABELS[g]}</legend>
            <h2 className="mb-3 font-semibold" aria-hidden>{GROUP_LABELS[g]}</h2>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.filter((s) => s.group === g).map((s) => (
                <button key={s.id} type="button" className="chip" aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>
        );
      })}

      <div className="sticky bottom-20 z-10 md:bottom-4">
        <button
          className="btn btn-primary w-full shadow-lg"
          disabled={!canRun}
          onClick={() => {
            setSubmitted(true);
            requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
          }}
        >
          {!Number(day) ? "اكتب عمر الطيور الأول" : picked.length === 0 ? "اختار عرض واحد على الأقل" : `اعرض الاحتمالات (${picked.length} عرض)`}
        </button>
      </div>

      <div ref={resultsRef} className="scroll-mt-20 space-y-4">
        {submitted && results.length === 0 && (
          <div className="card p-4">الأعراض دي مش كفاية نطلع منها باحتمال واضح. أضف أعراض أكتر، أو كلّم دكتور.</div>
        )}

        {submitted && results.length > 0 && (
          <>
            <h2 className="text-xl font-semibold text-on-surface">الاحتمالات الأقرب</h2>
            {results.some((r) => r.disease.notifiable && r.strength !== "weak") && (
              <div className="flex items-start gap-2 rounded-2xl bg-error-container p-4 text-on-error-container" role="alert">
                <IconAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <span>من الاحتمالات مرض وبائي لازم يتبلّغ. اعزل العنبر، وما تبيعش ولا تنقل طيور، واتواصل مع دكتور أو الطب البيطري في مديريتك النهارده.</span>
              </div>
            )}
            {results.map((r, i) => (
              <article key={r.disease.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold">{i + 1}. {r.disease.name} <span className="text-sm font-normal text-on-surface-variant" dir="ltr">{r.disease.nameEn}</span></h3>
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${STRENGTH[r.strength].cls}`}>{STRENGTH[r.strength].label}</span>
                </div>
                <p className="mt-2 text-on-surface-variant">{r.disease.keySigns}</p>
                <p className="mt-2 text-sm text-on-surface-variant">مطابق مع: {r.matched.map(symptomLabel).join("، ")}</p>
                {(Number(day) < r.disease.minDay || Number(day) > r.disease.maxDay) && (
                  <p className="mt-1 text-sm text-on-tertiary-container">ملحوظة: العمر ده مش المعتاد للمرض ده.</p>
                )}
                <h4 className="mt-3 font-bold">تعمل إيه دلوقتي</h4>
                <ul className="mt-1 list-disc space-y-1 ps-5 text-on-surface-variant">
                  {r.disease.actions.map((a) => <li key={a}>{a}</li>)}
                </ul>
              </article>
            ))}

            <div className="card space-y-2 bg-primary-container p-4">
              <h3 className="font-semibold">في كل الحالات</h3>
              <ul className="list-disc space-y-1 ps-5 text-on-surface-variant">
                <li>شيل النافق فوراً وما ترميهوش في الترع ولا الزبالة</li>
                <li>ما تديش مضاد حيوي عشوائي. استخدامه غلط بيضيّع فلوسك وبيعمل مقاومة</li>
                <li>ابعت 3 لـ 5 طيور نافقة طازة (أو عيانة) لمعمل تشخيص عشان تتأكد</li>
                <li>أكتر من مرض ممكن يبقوا مع بعض، وده منتشر جداً في مصر</li>
              </ul>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <a className="btn btn-wa" href={waLink(summary)} target="_blank" rel="noopener noreferrer" onClick={() => saveCase(summary)}>
                ابعت الحالة لدكتور على واتساب
              </a>
              <Link className="btn btn-ghost" href="/photo" onClick={() => saveCase(summary)}>أضف صورة للتشخيص</Link>
            </div>
            <p className="text-sm text-on-surface-variant">النتيجة دي ترتيب احتمالات مبدئي على حسب الأعراض اللي اخترتها، ومش تشخيص نهائي.</p>
          </>
        )}
      </div>
    </div>
  );
}
