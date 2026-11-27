"use client";
import { useState } from "react";
import { ADMIN_WHATSAPP, waLink } from "@/lib/config";
import { GOVS } from "@/lib/vets";
import { Icon, type IconName } from "@/components/Icons";

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "edit", title: "قدّم", body: "املا البيانات تحت وابعتها لنا على واتساب، ومعاها صورة كارنيه النقابة." },
  { icon: "shield", title: "بنراجع", body: "بنتأكد من قيدك في نقابة الأطباء البيطريين، وبنكلمك مكالمة قصيرة." },
  { icon: "check_circle", title: "بتظهر للمربيين", body: "اسمك بيظهر للمربيين في المحافظات والمراكز اللي بتغطيها، واللي في منطقتك بالظبط بيشوفوك الأول." },
  { icon: "chat", title: "الحالات بتوصلك", body: "على واتساب، ومعاها ملخص جاهز: العمر والأعراض والنفوق وبيانات الدورة." },
];

const RULES = [
  "ترد على الحالات في المواعيد اللي حددتها.",
  "ما توصفش علاج قبل ما تشوف صور أو فيديو كفاية، واطلب تشريح أو معمل لما يكون لازم.",
  "تبلّغ الطب البيطري عن أي اشتباه في مرض وبائي (أنفلونزا الطيور أو نيوكاسل).",
  "السعر يكون واضح للمربي قبل ما تبدأ الاستشارة.",
];

const SPECIALTIES = ["دواجن تسمين", "دواجن تسمين وبياض", "دواجن وأمهات", "دواجن وحيوانات مزرعة"];

export default function JoinPage() {
  const [f, setF] = useState({ name: "", phone: "", syndicate: "", specialty: SPECIALTIES[0], years: "", visits: "yes", hours: "", fee: "" });
  const [coverage, setCoverage] = useState<{ gov: string; areas: string }[]>([]);
  const [newGov, setNewGov] = useState("");
  const [newAreas, setNewAreas] = useState("");
  const addCoverage = () => {
    if (!newGov) return;
    const rest = coverage.filter((c) => c.gov !== newGov);
    setCoverage([...rest, { gov: newGov, areas: newAreas.trim() }]);
    setNewGov("");
    setNewAreas("");
  };
  const [agree, setAgree] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  // لو اختار محافظة ونسي يدوس "ضيف"، بنحسبها برضه
  const allCoverage = newGov ? [...coverage.filter((c) => c.gov !== newGov), { gov: newGov, areas: newAreas.trim() }] : coverage;
  const ok = f.name.trim() && f.phone.replace(/\D/g, "").length >= 10 && f.syndicate.trim() && allCoverage.length > 0 && agree;
  const message = [
    "طلب انضمام طبيب بيطري لعنبر",
    `الاسم: ${f.name}`,
    `واتساب: ${f.phone}`,
    `رقم القيد بالنقابة: ${f.syndicate}`,
    `التخصص: ${f.specialty}`,
    f.years && `سنين الخبرة: ${f.years}`,
    "المناطق اللي بغطيها:",
    ...allCoverage.map((c) => `- ${c.gov}: ${c.areas || "المحافظة كلها"}`),
    `زيارات ميدانية: ${f.visits === "yes" ? "أيوه" : "لأ، أونلاين بس"}`,
    f.hours && `مواعيد الرد: ${f.hours}`,
    f.fee && `سعر الاستشارة: ${f.fee}`,
    "موافق على شروط عنبر.",
    "(هبعت صورة كارنيه النقابة في الرسالة الجاية)",
  ].filter(Boolean).join("\n");

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-2">
        <span className="inline-block rounded-full bg-tertiary-container px-3 py-1 text-sm text-on-tertiary-container">للأطباء البيطريين</span>
        <h1 className="text-[32px] font-semibold leading-tight">اشتغل مع عنبر</h1>
        <p className="max-w-xl text-on-surface-variant">مربيين الدواجن في منطقتك بيدوّروا على دكتور يرد عليهم بسرعة. الحالة بتوصلك جاهزة ومرتّبة، وانت بتحدد مواعيدك وسعرك.</p>
      </header>

      <ol className="grid gap-3 sm:grid-cols-2">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-3xl bg-surface-low p-4">
            <span className="num grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary">{i + 1}</span>
            <div>
              <h2 className="flex items-center gap-1.5 font-semibold"><Icon name={s.icon} size={18} className="text-primary" /> {s.title}</h2>
              <p className="mt-0.5 text-sm text-on-surface-variant">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">المطلوب</h2>
        <ul className="space-y-1.5 text-on-surface-variant">
          <li className="flex gap-2"><Icon name="check" size={20} className="text-primary" /> بكالوريوس طب بيطري، وعضوية سارية في نقابة الأطباء البيطريين</li>
          <li className="flex gap-2"><Icon name="check" size={20} className="text-primary" /> خبرة عملية في أمراض الدواجن</li>
          <li className="flex gap-2"><Icon name="check" size={20} className="text-primary" /> رقم واتساب بترد عليه</li>
        </ul>
      </section>

      <form className="card space-y-4 p-5" onSubmit={(e) => e.preventDefault()}>
        <h2 className="text-lg font-semibold">بياناتك</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="vname">الاسم بالكامل</label>
            <input id="vname" className="field" value={f.name} onChange={set("name")} autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="vphone">رقم الواتساب</label>
            <input id="vphone" inputMode="tel" dir="ltr" className="field num text-end" value={f.phone} onChange={set("phone")} placeholder="010xxxxxxxx" autoComplete="tel" />
          </div>
          <div>
            <label className="label" htmlFor="vsyn">رقم القيد بنقابة البيطريين</label>
            <input id="vsyn" className="field num" value={f.syndicate} onChange={set("syndicate")} />
          </div>
          <div>
            <label className="label" htmlFor="vspec">التخصص</label>
            <select id="vspec" className="field" value={f.specialty} onChange={set("specialty")}>
              {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="vyears">سنين الخبرة</label>
            <input id="vyears" inputMode="numeric" className="field num" value={f.years} onChange={(e) => setF({ ...f, years: e.target.value.replace(/\D/g, "") })} />
          </div>
          <div>
            <label className="label" htmlFor="vvisits">بتعمل زيارات للمزارع؟</label>
            <select id="vvisits" className="field" value={f.visits} onChange={set("visits")}>
              <option value="yes">أيوه</option>
              <option value="no">لأ، أونلاين بس</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="vhours">مواعيد الرد</label>
            <input id="vhours" className="field" value={f.hours} onChange={set("hours")} placeholder="مثلاً: 9 الصبح لـ 10 بالليل" />
          </div>
          <div>
            <label className="label" htmlFor="vfee">سعر الاستشارة (اختياري)</label>
            <input id="vfee" className="field" value={f.fee} onChange={set("fee")} placeholder="مثلاً: 100 جنيه" />
          </div>
        </div>

        <fieldset className="space-y-3">
          <legend className="label">المناطق اللي بتغطيها</legend>
          {coverage.length > 0 && (
            <ul className="space-y-2">
              {coverage.map((c) => (
                <li key={c.gov} className="flex items-center gap-3 rounded-2xl bg-secondary-container px-4 py-2.5 text-on-secondary-container">
                  <Icon name="check" size={20} />
                  <span className="flex-1"><span className="font-semibold">{c.gov}</span>: {c.areas || "المحافظة كلها"}</span>
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5" aria-label={`شيل ${c.gov}`}
                    onClick={() => setCoverage(coverage.filter((x) => x.gov !== c.gov))}><Icon name="close" size={20} /></button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-3 rounded-2xl border border-dashed border-outline p-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
            <div>
              <label className="label" htmlFor="cgov">المحافظة</label>
              <select id="cgov" className="field" value={newGov} onChange={(e) => setNewGov(e.target.value)}>
                <option value="">اختار</option>
                {GOVS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="careas">المراكز أو المدن</label>
              <input id="careas" className="field" value={newAreas} onChange={(e) => setNewAreas(e.target.value)} placeholder="مثلاً: بلبيس، الزقازيق، منيا القمح" />
            </div>
            <button type="button" className="btn btn-ghost" onClick={addCoverage} disabled={!newGov}><Icon name="add" size={20} /> ضيف</button>
          </div>
          <p className="text-sm text-on-surface-variant">ضيف كل محافظة لوحدها. لو سبت المراكز فاضية، يبقى بتغطي المحافظة كلها.</p>
        </fieldset>

        <div className="rounded-2xl bg-surface p-4">
          <h3 className="font-semibold">شروط الشغل مع عنبر</h3>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-on-surface-variant">
            {RULES.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <label className="mt-3 flex cursor-pointer items-center gap-3">
            <input type="checkbox" className="h-5 w-5" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span className="font-medium">موافق على الشروط دي</span>
          </label>
        </div>

        {ok ? (
          <a className="btn btn-wa w-full" href={waLink(message, ADMIN_WHATSAPP)} target="_blank" rel="noopener noreferrer">ابعت الطلب على واتساب</a>
        ) : (
          <button type="button" className="btn btn-wa w-full" disabled>كمّل الاسم والرقم والقيد والمناطق ووافق على الشروط</button>
        )}
        <p className="text-sm text-on-surface-variant">بعد ما تبعت الطلب، ابعت صورة كارنيه النقابة في نفس المحادثة.</p>
      </form>
    </div>
  );
}
