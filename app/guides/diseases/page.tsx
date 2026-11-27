import { DISEASES } from "@/lib/diseases";
import { ToolPage } from "@/components/Tool";

const n = (x: number) => x.toLocaleString("ar-EG-u-nu-latn");

export default function DiseasesGuide() {
  return (
    <ToolPage kicker="دليل" title="أشهر أمراض التسمين" intro="أهم علامة لكل مرض، بيظهر في أنهي عمر، وتعمل إيه أول ما تشك."
      problem={{ t: "ده دليل، مش تشخيص", d: ["أمراض كتير شبه بعض من برة. التشخيص الأكيد محتاج دكتور وتشريح وساعات معمل. استخدم الدليل ده عشان تعرف تتصرف بسرعة وتوصف للدكتور صح."] }}
      related={[{ href: "/diagnose", label: "شخّص بالأعراض" }, { href: "/photo", label: "شخّص بالصورة" }, { href: "/vet", label: "كلّم دكتور" }]}
    >
      <div className="space-y-3">
        {DISEASES.map((d) => (
          <details key={d.id} className="card-outlined group bg-white p-4">
            <summary className="cursor-pointer list-none">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{d.name}</h2>
                <span className="text-sm text-on-surface-variant">{d.nameEn}</span>
                {d.notifiable && <span className="rounded-full bg-error-container px-2 py-0.5 text-xs font-bold text-on-error-container">لازم يتبلغ عنه</span>}
              </div>
              <p className="num text-sm text-on-surface-variant">بيظهر غالباً من يوم {n(d.minDay)} لـ {n(d.maxDay)}</p>
            </summary>
            <p className="mt-3"><b>أهم العلامات: </b>{d.keySigns}</p>
            <h3 className="mt-3 font-semibold">تعمل إيه</h3>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">{d.actions.map((a) => <li key={a}>{a}</li>)}</ul>
          </details>
        ))}
      </div>
    </ToolPage>
  );
}
