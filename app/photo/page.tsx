"use client";
import { useState } from "react";
import { waLink } from "@/lib/config";
import { saveCase } from "@/lib/store";
import { IconAlert, IconCamera } from "@/components/Icons";

type Report = {
  image_ok: boolean;
  image_issue?: string;
  observations: string[];
  possibilities: { name: string; likelihood: "high" | "medium" | "low"; why: string }[];
  urgent: boolean;
  notifiable_suspected: boolean;
  actions: string[];
  ask_vet: string[];
};

const KINDS = ["طائر عيان (حي)", "صفة تشريحية", "زرق / سبلة", "صورة للعنبر"];
const LIK = { high: { t: "احتمال عالي", c: "bg-error-container text-on-error-container" }, medium: { t: "احتمال متوسط", c: "bg-tertiary-container text-on-tertiary-container" }, low: { t: "احتمال ضعيف", c: "bg-surface-high text-on-surface-variant" } };

async function shrink(file: File): Promise<{ data: string; url: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { data: url.split(",")[1], url };
}

export default function PhotoPage() {
  const [img, setImg] = useState<{ data: string; url: string } | null>(null);
  const [kind, setKind] = useState(KINDS[0]);
  const [age, setAge] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);

  async function onFile(f?: File) {
    setError(""); setReport(null);
    if (!f) return;
    if (!f.type.startsWith("image/")) { setError("اختار صورة."); return; }
    try { setImg(await shrink(f)); } catch { setError("مش قادرين نقرا الصورة دي. جرّب صورة تانية."); }
  }

  async function analyze() {
    if (!img) return;
    setLoading(true); setError(""); setReport(null);
    try {
      const res = await fetch("/api/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: img.data, mediaType: "image/jpeg", kind, age, notes }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "حصلت مشكلة");
      setReport(j.report);
    } catch (e) {
      setError(e instanceof Error ? e.message : "حصلت مشكلة");
    } finally {
      setLoading(false);
    }
  }

  const summary = report
    ? [
        "حالة من عنبر (تحليل صورة)",
        `نوع الصورة: ${kind}`,
        age && `عمر الطيور: ${age} يوم`,
        notes && `ملاحظات: ${notes}`,
        `الملاحظات في الصورة: ${report.observations.join("، ")}`,
        `الاحتمالات: ${report.possibilities.map((p) => p.name).join("، ")}`,
        "(هبعتلك الصورة في الرسالة الجاية)",
      ].filter(Boolean).join("\n")
    : "";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight text-on-surface">التشخيص بالصورة</h1>
        <p className="mt-1 text-on-surface-variant">صوّر في نور كويس ومن قريب. صورة الصفة التشريحية (المعدة الغدية، غدة فابريشيوس، الأمعاء، الكلى) بتدّي أدق نتيجة.</p>
      </div>

      <div className="card space-y-4 p-4">
        <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-outline bg-surface text-center hover:border-primary">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img.url} alt="الصورة المختارة" className="max-h-80 w-full object-contain" />
          ) : (
            <>
              <IconCamera className="h-10 w-10 text-primary" />
              <span className="font-bold">صوّر أو اختار صورة</span>
              <span className="text-sm text-on-surface-variant">JPG أو PNG</span>
            </>
          )}
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {img && <button className="text-sm font-bold text-primary underline" onClick={() => { setImg(null); setReport(null); }}>غيّر الصورة</button>}

        <fieldset>
          <legend className="label">الصورة دي لإيه؟</legend>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}
          </div>
        </fieldset>
        <div className="grid grid-cols-[7rem_1fr] gap-3">
          <div>
            <label className="label" htmlFor="age">العمر (يوم)</label>
            <input id="age" inputMode="numeric" className="field num" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, ""))} />
          </div>
          <div>
            <label className="label" htmlFor="notes">أعراض تانية شايفها</label>
            <input id="notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="مثلاً: خرفشة وقلة أكل من يومين" />
          </div>
        </div>
        <button className="btn btn-primary w-full" disabled={!img || loading} onClick={analyze}>
          {loading ? "جاري التحليل… (ممكن ياخد 20 ثانية)" : "حلّل الصورة"}
        </button>
      </div>

      {error && <div className="rounded-2xl bg-error-container p-4 text-on-error-container" role="alert">{error}</div>}

      {report && (
        <div className="space-y-4" aria-live="polite">
          {!report.image_ok ? (
            <div className="card p-4">
              <h2 className="font-semibold">الصورة مش واضحة كفاية</h2>
              <p className="mt-1 text-on-surface-variant">{report.image_issue || "جرّب صورة أقرب وفي نور أحسن."}</p>
            </div>
          ) : (
            <>
              {(report.notifiable_suspected || report.urgent) && (
                <div className="flex items-start gap-2 rounded-2xl bg-error-container p-4 text-on-error-container" role="alert">
                  <IconAlert className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>
                    {report.notifiable_suspected
                      ? "فيه اشتباه مرض وبائي لازم يتبلّغ. اعزل العنبر، وما تبيعش ولا تنقل طيور، واتواصل مع دكتور النهارده."
                      : "الحالة محتاجة دكتور النهارده."}
                  </span>
                </div>
              )}
              <section className="card p-4">
                <h2 className="font-semibold">اللي باين في الصورة</h2>
                <ul className="mt-2 list-disc space-y-1 ps-5 text-on-surface-variant">{report.observations.map((o) => <li key={o}>{o}</li>)}</ul>
              </section>
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-on-surface">الاحتمالات</h2>
                {report.possibilities.map((p) => (
                  <article key={p.name} className="card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">{p.name}</h3>
                      <span className={`rounded-full px-3 py-1 text-sm font-bold ${LIK[p.likelihood]?.c ?? ""}`}>{LIK[p.likelihood]?.t ?? p.likelihood}</span>
                    </div>
                    <p className="mt-1 text-on-surface-variant">{p.why}</p>
                  </article>
                ))}
              </section>
              <section className="card p-4">
                <h2 className="font-semibold">تعمل إيه دلوقتي</h2>
                <ul className="mt-2 list-disc space-y-1 ps-5 text-on-surface-variant">{report.actions.map((a) => <li key={a}>{a}</li>)}</ul>
                {report.ask_vet.length > 0 && (
                  <>
                    <h3 className="mt-3 font-bold">اسأل الدكتور عن</h3>
                    <ul className="mt-1 list-disc space-y-1 ps-5 text-on-surface-variant">{report.ask_vet.map((a) => <li key={a}>{a}</li>)}</ul>
                  </>
                )}
              </section>
            </>
          )}
          <a className="btn btn-wa w-full" href={waLink(summary || "عندي حالة وعايز أستشير دكتور")} target="_blank" rel="noopener noreferrer" onClick={() => summary && saveCase(summary)}>
            ابعت النتيجة لدكتور على واتساب
          </a>
          <p className="text-sm text-on-surface-variant">التحليل ده من ذكاء اصطناعي، وبيغلط. التشخيص الأكيد بالتشريح والمعمل.</p>
        </div>
      )}
    </div>
  );
}
