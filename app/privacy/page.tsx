import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "سياسة الخصوصية | عنبر" };

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function Privacy() {
  return (
    <article className="space-y-4 pb-10 leading-relaxed">
      <h1 className="text-2xl font-bold">سياسة الخصوصية</h1>
      <p className="text-sm text-on-surface-variant">آخر تحديث: نوفمبر 2026</p>

      <Section t="من غير حساب">
        لو استخدمت عنبر من غير تسجيل، كل بيانات دورتك بتتحفظ على موبايلك بس، ومش بتوصلنا.
      </Section>

      <Section t="لو عملت حساب">
        بنحفظ: إيميلك واسمك (من جوجل لو دخلت بيه)، واسم المزرعة والمحافظة، وبيانات دوراتك اللي بتسجلها (النافق والعلف والوزن والحسابات)، ورقم الموبايل لو كتبته عشان تنبيهات واتساب. البيانات دي متخزنة عند Supabase، ومحدش يشوف بيانات مزرعتك غير أعضاءها.
      </Section>

      <Section t="بنستخدمها في إيه">
        عشان نحفظ دورتك أونلاين، ونعمل خطة اليوم، ونبعتلك تنبيهات لما النفوق يزيد. مش بنبيع بياناتك، ومش بنبعتلك إعلانات، ومش بنشاركها مع حد لأغراض تسويق.
      </Section>

      <Section t="خدمات بتساعدنا">
        الموقع شغال على Vercel. صور التشخيص بتتبعت لخدمة ذكاء اصطناعي (Groq) عشان تتحلل وبس. حالة الجو بتيجي من Open-Meteo بالمحافظة، مش بمكانك بالظبط. تنبيهات واتساب بتتبعت عن طريق WhatsApp من Meta لو فعّلتها.
      </Section>

      <Section t="الدخول بجوجل">
        بناخد من جوجل الإيميل والاسم والصورة بس، عشان نعرّفك. مش بنوصل لأي حاجة تانية في حسابك.
      </Section>

      <Section t="مسح بياناتك">
        تقدر تمسح أي دورة من جوه التطبيق. ولو عاوز نمسح حسابك كله وبياناته
        {CONTACT ? <> ابعتلنا على <a className="font-semibold text-primary" href={`mailto:${CONTACT}`} dir="ltr">{CONTACT}</a></> : " كلمنا"}
        ، وهنمسحها.
      </Section>

      <p className="text-sm"><Link href="/terms" className="font-semibold text-primary">شروط الاستخدام</Link></p>
    </article>
  );
}

function Section({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-1 p-4">
      <h2 className="font-bold">{t}</h2>
      <p className="text-on-surface-variant">{children}</p>
    </section>
  );
}
