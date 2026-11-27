import Link from "next/link";
import { Icon, type IconName } from "@/components/Icons";

type Item = { href: string; t: string; d: string; icon: IconName };
const SECTIONS: { title: string; intro: string; items: Item[] }[] = [
  {
    title: "إدارة الدورة",
    intro: "سجّل كل يوم، وعنبر يحسبلك الباقي.",
    items: [
      { href: "/round", t: "دورتي", d: "النافق والعلف والوزن يوم بيوم، ومهام كل يوم.", icon: "today" },
      { href: "/round?tab=perf", t: "الأداء والتوقع", d: "الوزن مقابل المستهدف، والنفوق اليومي، وإمتى توصل لوزن البيع.", icon: "show_chart" },
      { href: "/round?tab=money", t: "حسابات الدورة", d: "المصاريف والمبيعات وتكلفة الكيلو والمكسب الحقيقي.", icon: "payments" },
      { href: "/round?tab=stock", t: "مخزن العلف", d: "الشحنات اللي دخلت، والباقي هيكفي كام يوم.", icon: "inventory_2" },
      { href: "/round?tab=meds", t: "العلاج وفترة السحب", d: "سجّل العلاج وينبهك لو هيأثر على ميعاد البيع.", icon: "medication" },
      { href: "/round?tab=report", t: "تقرير الدورة", d: "ملخص الدورة كلها، اطبعه أو احفظه PDF.", icon: "receipt_long" },
    ],
  },
  {
    title: "الحاسبات",
    intro: "أرقام الدورة في ثواني، ومتملية من دورتك لو عندك واحدة.",
    items: [
      { href: "/tools/fcr", t: "معامل التحويل", d: "كام كيلو علف لكل كيلو لحم، ومعامل الكفاءة EPEF.", icon: "calculate" },
      { href: "/tools/mortality", t: "نسبة النفوق", d: "النفوق من أول الدورة، وهل هو طبيعي.", icon: "percent" },
      { href: "/tools/profit", t: "مكسب الدورة", d: "المكسب المتوقع وأقل سعر تبيع بيه، بأسعار النهارده.", icon: "savings" },
      { href: "/tools/feed", t: "العلف المطلوب", d: "كام شكارة بادي ونامي وناهي لحد البيع.", icon: "scale" },
    ],
  },
  {
    title: "الصحة",
    intro: "لما الطيور تتعب، اتصرف بسرعة.",
    items: [
      { href: "/diagnose", t: "التشخيص بالأعراض", d: "اختار اللي شايفه وشوف الأمراض المحتملة.", icon: "stethoscope" },
      { href: "/photo", t: "التشخيص بالصورة", d: "صوّر الطيور أو التشريح وخد قراءة أولية.", icon: "photo_camera" },
      { href: "/guides/diseases", t: "الأمراض الشائعة", d: "أهم علامة لكل مرض وتعمل إيه.", icon: "coronavirus" },
      { href: "/guides/vaccines", t: "برامج التحصين", d: "برامج للتسمين والبياض بمصادرها، كل واحد يناسب مين.", icon: "vaccines" },
      { href: "/guides/support", t: "المقويات والدعم", d: "فيتامينات وأملاح وبروبيوتيك: إمتى وإزاي، والتجهيز لكل لقاح.", icon: "science" },
      { href: "/guides/breeds", t: "السلالات", d: "الأبيض والأحمر والمحلي: الفرق وأنهي يناسبك.", icon: "egg" },
    ],
  },
  {
    title: "المقالات",
    intro: "ملخصات أبحاث الدواجن بالعربي البسيط.",
    items: [
      { href: "/blog", t: "من البحث للعنبر", d: "البحث قال إيه، وتعمل إيه في عنبرك.", icon: "menu_book" },
    ],
  },
  {
    title: "السوق",
    intro: "بتتحدث لوحدها كل يوم.",
    items: [
      { href: "/prices", t: "بورصة الدواجن", d: "سعر الفراخ والكتاكيت في المزرعة والسوق.", icon: "trending_up" },
      { href: "/prices", t: "أسعار العلف", d: "بادي ونامي وناهي لكل شركة، والأرخص.", icon: "sell" },
    ],
  },
  {
    title: "الأطباء",
    intro: "دكتور بيطري قريب منك على واتساب.",
    items: [
      { href: "/vet", t: "كلّم دكتور", d: "ابعت حالتك وأرقام دورتك لدكتور في محافظتك.", icon: "support_agent" },
      { href: "/join", t: "انضم كطبيب", d: "لو انت دكتور بيطري، اشتغل مع عنبر.", icon: "health_and_safety" },
    ],
  },
];

export default function Resources() {
  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-[32px] font-semibold leading-tight">موارد عنبر</h1>
        <p className="text-lg text-on-surface-variant">كل اللي تحتاجه عشان تدير الدورة: أدوات يومية، وحاسبات، وأدلة للصحة والسوق. كله ببلاش ومن غير حساب.</p>
      </div>
      {SECTIONS.map((s) => (
        <section key={s.title} className="space-y-3">
          <div>
            <h2 className="text-xl font-semibold">{s.title}</h2>
            <p className="text-sm text-on-surface-variant">{s.intro}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {s.items.map((i) => (
              <Link key={i.t} href={i.href} className="card-outlined flex gap-3 bg-white p-4 transition-shadow hover:bg-surface-low">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-on-primary-container"><Icon name={i.icon} size={22} /></span>
                <span>
                  <span className="block font-semibold">{i.t}</span>
                  <span className="block text-sm text-on-surface-variant">{i.d}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
