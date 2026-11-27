import { BREEDS, BREED_TYPE_LABEL, isLayer } from "@/lib/breeds";
import { programById } from "@/lib/programs";
import { targetWeightG } from "@/lib/broiler";
import { ToolPage } from "@/components/Tool";

const n = (x: number) => x.toLocaleString("ar-EG-u-nu-latn");

export default function BreedsGuide() {
  return (
    <ToolPage kicker="دليل" title="سلالات التسمين والبياض في مصر" intro="تسمين: الأبيض والأحمر والمحلي، سرعة النمو وميعاد البيع. بياض: الهجن البني والأبيض والسلالات المصرية، والإنتاج المتوقع."
      faq={[
        { q: "أنهي أكسب؟", a: "مفيش إجابة واحدة. الأبيض أسرع وتحويله أحسن بس محتاج إدارة دقيقة. الساسو والمحلي أبطأ بس أقوى قدام الحر والأمراض وسعرهم أعلى في السوق." },
        { q: "الأوزان دي مضمونة؟", a: "لأ. دي أوزان تقريبية في ظروف كويسة، وعنبر بيستخدمها عشان يقارن وزنك ويتوقع ميعاد البيع." },
      ]}
      related={[{ href: "/guides/vaccines", label: "برامج التحصين" }, { href: "/tools/feed", label: "العلف المطلوب" }, { href: "/round", label: "ابدأ دورة" }]}
    >
      <div className="grid gap-3">
        {BREEDS.filter((b) => b.id !== "other").map((b) => (
          <article key={b.id} className="card-outlined space-y-2 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{b.name}</h2>
              <span className="rounded-full bg-surface-mid px-3 py-1 text-xs font-bold">{BREED_TYPE_LABEL[b.type]}</span>
            </div>
            <div className="num grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-xl bg-surface-low p-2"><div className="text-on-surface-variant">الدورة</div><div className="font-bold">{b.cycle}</div></div>
              {isLayer(b.id)
                ? <div className="rounded-xl bg-surface-low p-2"><div className="text-on-surface-variant">المعيار</div><div className="font-bold">{b.std === "brown" ? "Hy-Line Brown" : b.std === "eggs-only" ? "الإنتاج بس" : "مفيش"}</div></div>
                : <div className="rounded-xl bg-surface-low p-2"><div className="text-on-surface-variant">وزن يوم 35</div><div className="font-bold">≈ {n(targetWeightG(35, b.id))} جم</div></div>}
              <div className="rounded-xl bg-surface-low p-2"><div className="text-on-surface-variant">التحصين</div><div className="font-bold">{programById(b.program)?.name ?? "—"}</div></div>
            </div>
            <p className="text-sm"><b className="text-primary">مميزاتها: </b>{b.pros}</p>
            <p className="text-sm"><b className="text-error">عيوبها: </b>{b.cons}</p>
          </article>
        ))}
      </div>
    </ToolPage>
  );
}
