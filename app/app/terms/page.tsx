import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "شروط الاستخدام | عنبر" };

const ITEMS: [string, string][] = [
  ["عنبر أداة مساعدة", "الخطط والتنبيهات والحاسبات بتساعدك تتابع دورتك، لكنها مش بديل عن متابعتك للعنبر بنفسك."],
  ["التشخيص مبدئي", "التشخيص بالأعراض أو بالصورة قراءة أولية. العلاج والمضادات الحيوية يحددها الطبيب البيطري."],
  ["البرامج والجرعات", "برامج التحصين والمقويات أمثلة من مصادر علمية، وممكن تحتاج تتعدل حسب منطقتك ومصدر الكتاكيت. اسأل دكتورك."],
  ["الأسعار", "أسعار السوق تقريبية للاسترشاد، والسعر الفعلي بيختلف."],
  ["حسابك", "إنت مسؤول عن البيانات اللي بتسجلها، وعن مين تديله كود مزرعتك."],
  ["الخدمة مجانية", "عنبر مجاني دلوقتي، وممكن نطوّره أو نغيّر فيه. لو حصل تغيير كبير هنقولك."],
];

export default function Terms() {
  return (
    <article className="space-y-4 pb-10 leading-relaxed">
      <h1 className="text-2xl font-bold">شروط الاستخدام</h1>
      <p className="text-sm text-on-surface-variant">آخر تحديث: نوفمبر 2026</p>
      {ITEMS.map(([t, d]) => (
        <section key={t} className="card space-y-1 p-4">
          <h2 className="font-bold">{t}</h2>
          <p className="text-on-surface-variant">{d}</p>
        </section>
      ))}
      <p className="text-sm"><Link href="/privacy" className="font-semibold text-primary">سياسة الخصوصية</Link></p>
    </article>
  );
}
