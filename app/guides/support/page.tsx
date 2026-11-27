import { ToolPage } from "@/components/Tool";
import { Icon } from "@/components/Icons";
import { SUPPLEMENTS, ANTIBIOTIC_RULES, stepsFor } from "@/lib/support";

const METHODS = [
  { title: "لقاح حي في المية", v: { name: "لقاح حي", method: "مياه شرب" } },
  { title: "لقاح رش", v: { name: "لقاح حي", method: "رش" } },
  { title: "لقاح ميت بالحقن", v: { name: "لقاح ميت", method: "حقن تحت الجلد" } },
  { title: "تقطير في العين", v: { name: "لقاح حي", method: "تقطير في العين" } },
  { title: "وخز الجناح", v: { name: "جدري حي", method: "وخز في غشاء الجناح" } },
];
const when = (o: number) => (o === 0 ? "يومها" : o < 0 ? `قبلها بـ ${-o} يوم` : `بعدها بـ ${o} يوم`);

export default function SupportGuide() {
  return (
    <ToolPage kicker="دليل" title="المقويات والدعم حوالين التحصين" intro="إمتى تدي فيتامينات وأملاح وبروبيوتيك، وتجهّز إزاي لكل نوع لقاح. بالمادة الفعالة، والجرعة دايماً من نشرة المنتج."
      problem={{ t: "المقوي مش دوا، والمضاد مش مقوي", d: ["المقويات بتساعد الطيور تعدّي الإجهاد: التحصين، والنقل، والحر. بس مش بتعالج مرض.", "المضاد الحيوي بروشتة الدكتور بس، بعد ما يعرف المرض. استخدامه من غير داعي بيخلّي الميكروب يقاوم، وبيسيب بواقي في اللحم والبيض."] }}
      faq={[
        { q: "ليه مفيش أسماء تجارية؟", a: "المنتجات كتير وبتتغير، والمهم المادة الفعالة. اشتري من صيدلية بيطرية، واقرا النشرة، واسأل الدكتور لو مش متأكد." },
        { q: "أحط الفيتامين مع اللقاح في نفس المية؟", a: "لأ. اللقاح الحي في المية يتحط مع مثبت اللقاح بس (لبن مجفف خالي الدسم). الفيتامينات قبل وبعد." },
        { q: "البروبيوتيك ينفع مع المضاد الحيوي؟", a: "لأ، المضاد بيموّته. اديه بعد ما الكورس يخلص 3–5 أيام." },
      ]}
      related={[{ href: "/guides/vaccines", label: "برامج التحصين" }, { href: "/guides/diseases", label: "الأمراض الشائعة" }, { href: "/vet", label: "كلّم دكتور" }]}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">المقويات بالمادة الفعالة</h2>
        <div className="grid gap-3">
          {SUPPLEMENTS.map((x) => (
            <article key={x.id} className="card space-y-2 p-4">
              <div className="flex items-center gap-3">
                <span className="chip-icon chip-icon-green"><Icon name="science" size={22} /></span>
                <div><h3 className="font-bold">{x.name}</h3><p className="text-sm text-on-surface-variant">{x.active}</p></div>
              </div>
              <div className="flex flex-wrap gap-1.5">{x.when.map((w) => <span key={w} className="pill bg-surface-mid text-on-surface-variant">{w}</span>)}</div>
              <p className="text-sm"><b>إزاي: </b>{x.how}</p>
              <p className="text-sm text-tertiary"><b>خد بالك: </b>{x.careful}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">التجهيز لكل نوع لقاح</h2>
        {METHODS.map((m) => (
          <details key={m.title} className="card-outlined group bg-white p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{m.title}<Icon name="expand_more" className="transition-transform group-open:rotate-180" /></summary>
            <ul className="mt-3 space-y-1.5 text-sm">
              {stepsFor(m.v).sort((a, b) => a.offset - b.offset).map((st, i) => (
                <li key={i} className="flex gap-2"><span className="w-24 shrink-0 text-xs font-semibold text-on-surface-variant">{when(st.offset)}</span><span>{st.text}</span></li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <section className="banner banner-error block space-y-2">
        <h2 className="font-bold text-on-surface">المضادات الحيوية</h2>
        <ul className="space-y-1.5 text-sm text-on-surface">
          {ANTIBIOTIC_RULES.map((t) => <li key={t} className="flex gap-2"><Icon name="warning" size={16} className="mt-1 shrink-0 text-error" />{t}</li>)}
        </ul>
      </section>
    </ToolPage>
  );
}
