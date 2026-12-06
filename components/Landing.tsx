"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "./Icons";
import { useAuth } from "@/lib/auth";
import { LatestPosts } from "./blog/LatestPosts";
import { PricesStrip } from "./Prices";
import { FacebookFollow } from "./Facebook";

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** رقم بيعدّ لحد قيمته */
function useCount(target: number, start: number, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (reduced()) { setV(target); return; }
    let raf = 0;
    const t0 = performance.now() + start;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setV(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, start, ms]);
  return v;
}

/** معاينة صغيرة من شاشة النهارده (أرقام مثال) — بتتحرك كأن المربي بيسجّل يومه */
function Preview() {
  const days = ["سبت", "أحد", "اتنين", "تلات", "أربع", "خميس", "جمعة"];
  const [done, setDone] = useState(false);   // التحصين اتعلّم
  const [logged, setLogged] = useState(false); // يوم النهارده اتسجّل
  useEffect(() => {
    if (reduced()) { setDone(true); setLogged(true); return; }
    const t1 = setTimeout(() => setDone(true), 1500);
    const t2 = setTimeout(() => setLogged(true), 2300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const birds = useCount(4850, 700);
  const mort = useCount(1.4, 900);
  const checked = (i: number) => i < 5 || (i === 5 && logged);
  return (
    <div aria-hidden className="anim-up mx-auto w-full max-w-[320px] select-none" style={{ "--d": "250ms" } as React.CSSProperties}>
      <div className="anim-float space-y-3 rounded-2xl border border-outline-variant bg-surface p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold">النهارده</p>
            <p className="num text-xs text-on-surface-variant">عنبر 1 · يوم 13 من الدورة</p>
          </div>
          <span key={logged ? "6" : "5"} className="pill num anim-pop">{logged ? 6 : 5} أيام ورا بعض</span>
        </div>
        <ol className="flex justify-between">
          {days.map((d, i) => (
            <li key={d} className="flex flex-col items-center gap-1">
              {checked(i) ? (
                <span key="ok" className="anim-pop grid h-6 w-6 place-items-center rounded-full bg-primary text-on-primary" style={{ "--d": i < 5 ? `${400 + i * 90}ms` : "0ms" } as React.CSSProperties}>
                  <Icon name="check" size={14} />
                </span>
              ) : (
                <span key="no" className="h-6 w-6 rounded-full border-2 border-dashed border-outline-variant" />
              )}
              <span className="text-[10px] text-on-surface-variant">{d}</span>
            </li>
          ))}
        </ol>
        <ul className="divide-y divide-outline-variant rounded-xl border border-outline-variant">
          <li className="anim-up flex items-center gap-2.5 p-2.5" style={{ "--d": "600ms" } as React.CSSProperties}>
            <span className="chip-icon chip-icon-green h-8 w-8"><Icon name="vaccines" size={18} /></span>
            <span className="flex-1 text-sm font-semibold">تحصين جمبورو</span>
            {done
              ? <span className="anim-pop flex items-center gap-1 rounded-md bg-primary-container px-2 py-1 text-xs font-semibold text-primary"><Icon name="check" size={14} /> تم</span>
              : <span className="rounded-md border border-outline-variant px-2 py-1 text-xs font-semibold text-primary">علّم تم</span>}
          </li>
          <li className="anim-up flex items-center gap-2.5 p-2.5" style={{ "--d": "720ms" } as React.CSSProperties}>
            <span className="chip-icon h-8 w-8"><Icon name="thermostat" size={18} /></span>
            <span className="num flex-1 text-sm font-semibold">الحرارة 28–29°</span>
          </li>
          <li className="anim-up flex items-center gap-2.5 p-2.5" style={{ "--d": "840ms" } as React.CSSProperties}>
            <span className="chip-icon h-8 w-8"><Icon name="grass" size={18} /></span>
            <span className="num flex-1 text-sm font-semibold">علف نامي · 335 كجم</span>
          </li>
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <div className="anim-up rounded-xl border border-outline-variant p-2.5" style={{ "--d": "950ms" } as React.CSSProperties}>
            <p className="text-[11px] text-on-surface-variant">العدد الحالي</p>
            <p className="num text-lg font-bold leading-tight">{Math.round(birds).toLocaleString("en-US")}</p>
          </div>
          <div className="anim-up rounded-xl border border-outline-variant p-2.5" style={{ "--d": "1050ms" } as React.CSSProperties}>
            <p className="text-[11px] text-on-surface-variant">النفوق</p>
            <p className="num text-lg font-bold leading-tight">{mort.toFixed(1)}%</p>
            <p className="text-[10px] font-medium text-primary">في المعدل الطبيعي</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ListCard({ items }: { items: { href?: string; icon: IconName; title: string; sub: string }[] }) {
  return (
    <ul className="card divide-y divide-outline-variant overflow-hidden">
      {items.map((it) => {
        const body = (
          <>
            <span className="chip-icon chip-icon-green"><Icon name={it.icon} size={22} /></span>
            <span className="flex-1">
              <span className="block font-semibold">{it.title}</span>
              <span className="block text-sm text-on-surface-variant">{it.sub}</span>
            </span>
            {it.href && <Icon name="chevron_left" className="text-on-surface-variant" />}
          </>
        );
        return (
          <li key={it.title}>
            {it.href
              ? <Link href={it.href} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-low">{body}</Link>
              : <div className="flex items-center gap-3 px-4 py-3.5">{body}</div>}
          </li>
        );
      })}
    </ul>
  );
}

const TRUST: { icon: IconName; label: string }[] = [
  { icon: "check_circle", label: "مجاني" },
  { icon: "no_accounts", label: "من غير حساب" },
  { icon: "smartphone", label: "بياناتك على موبايلك" },
  { icon: "translate", label: "بالعربي بالكامل" },
];

export function Landing() {
  const a = useAuth();
  const router = useRouter();
  const [choice, setChoice] = useState(false);
  const startGuest = () => {
    if (a.cloud && a.status !== "signedIn") a.continueAsGuest();
    router.push("/round?new=1");
  };
  // لو داخل بحساب خلاص، على طول للدورة. غير كده اختار: حساب ولا من غير
  const open = () => (a.status === "signedIn" || a.guest ? startGuest() : setChoice(true));
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section className="space-y-6 pt-2">
        <div className="space-y-3 text-center">
          <span className="anim-up pill border border-primary/20">لمربي الدواجن في مصر · تسمين وبياض</span>
          <h1 className="anim-up text-[32px] font-bold leading-[1.2]" style={{ "--d": "80ms" } as React.CSSProperties}>دورتك كلها<br />في جيبك</h1>
          <p className="anim-up mx-auto max-w-md text-on-surface-variant" style={{ "--d": "160ms" } as React.CSSProperties}>كل يوم هتعرف تحصّن إمتى، وتظبط الحرارة على كام، وتحط علف قد إيه. وأول ما النفوق يزيد هننبّهك.</p>
        </div>
        <Preview />
        <div className="anim-up space-y-2" style={{ "--d": "1100ms" } as React.CSSProperties}>
          {a.status === "signedIn" ? (
            <button onClick={startGuest} className="btn btn-primary w-full text-lg">افتح عنبر <Icon name="arrow_back" size={20} /></button>
          ) : (
            <div className="space-y-2">
              <button onClick={startGuest} className="btn btn-primary w-full text-lg">كمّل من غير تسجيل <Icon name="arrow_back" size={20} /></button>
              <Link href="/login" className="btn btn-outlined w-full"><Icon name="person" size={20} /> اعمل حساب أو ادخل</Link>
            </div>
          )}
          <p className="text-center text-sm text-on-surface-variant">مجاني · من غير إيميل ولا باسورد · الحساب اختياري</p>
        </div>
      </section>

      <PricesStrip />

      <section className="space-y-2">
        <h2 className="px-1 text-sm font-semibold text-on-surface-variant">عندك مشكلة دلوقتي؟</h2>
        <ListCard items={[
          { href: "/diagnose", icon: "stethoscope", title: "عندي طيور عيانة", sub: "اختار الأعراض وشوف الاحتمالات وتعمل إيه" },
          { href: "/photo", icon: "photo_camera", title: "صوّر الحالة", sub: "صورة للطائر أو التشريح أو الزرق والتحليل قدامك" },
          { href: "/vet", icon: "chat", title: "كلّم دكتور", sub: "على واتساب، والحالة متلخّصة جاهزة" },
        ]} />
      </section>

      <section className="space-y-2">
        <h2 className="px-1 text-sm font-semibold text-on-surface-variant">كل يوم في عنبر</h2>
        <ListCard items={[
          { icon: "event_available", title: "خطة النهارده جاهزة", sub: "التحصين والحرارة والإضاءة والعلف، حسب عمر دورتك بالظبط" },
          { icon: "timer", title: "تسجيل اليوم في دقيقة", sub: "نافق وعلف ومياه وحرارة، أربع خانات وخلاص" },
          { icon: "notifications", title: "تنبيه قبل ما الخسارة تكبر", sub: "أول ما النفوق يزيد عن الطبيعي هننبّهك على طول" },
        ]} />
      </section>

      <LatestPosts />

      <div className="banner banner-info items-center">
        <span className="chip-icon bg-white text-primary"><Icon name="chat" size={22} /></span>
        <span>
          <span className="block font-semibold text-on-surface">التنبيهات والدكتور على واتساب</span>
          <span className="block text-sm text-on-surface-variant">مش محتاج تفتح التطبيق عشان تعرف المهم</span>
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-2">
        {TRUST.map((t) => (
          <li key={t.label} className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface p-1.5 pe-3 text-sm">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-outline-variant text-primary"><Icon name={t.icon} size={18} /></span>
            {t.label}
          </li>
        ))}
      </ul>

      <p className="px-1 text-sm text-on-surface-variant">عنبر مجاني، ومش محتاج حساب، وبياناتك بتفضل على موبايلك. التشخيص فيه مبدئي، والعلاج يحدده الدكتور.</p>

      <div className="space-y-2">
        <button onClick={open} className="btn btn-primary w-full text-lg">افتح عنبر دلوقتي <Icon name="arrow_back" size={20} /></button>
        {a.status !== "signedIn" && (
          <p className="text-center text-sm text-on-surface-variant">
            عندك حساب؟ <Link href="/login" className="font-semibold text-primary">ادخل</Link>
            {" · "}
            <Link href="/login?join=1" className="font-semibold text-primary">عندي كود مزرعة</Link>
          </p>
        )}
      </div>
      <div className="flex flex-col items-center gap-2">
        <FacebookFollow />
        <p className="text-center text-xs text-on-surface-variant">
          <Link href="/privacy" className="underline">الخصوصية</Link>{" · "}<Link href="/terms" className="underline">الشروط</Link>
        </p>
      </div>
      {choice && <StartChoice cloud={a.cloud} onGuest={startGuest} onClose={() => setChoice(false)} />}
    </div>
  );
}

function StartChoice({ cloud, onGuest, onClose }: { cloud: boolean; onGuest: () => void; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const Point = ({ children }: { children: React.ReactNode }) => <li className="flex gap-2"><Icon name="check" size={16} className="mt-1 shrink-0 text-primary" />{children}</li>;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="choice-h" onClick={(e) => e.stopPropagation()}
        className="rise w-full max-w-md space-y-4 rounded-t-2xl bg-surface p-5 md:rounded-3xl" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto h-1 w-10 rounded-full bg-outline-variant md:hidden" />
        <div className="flex items-center justify-between">
          <h2 id="choice-h" className="text-lg font-bold">تحب تبدأ إزاي؟</h2>
          <button className="grid h-10 w-10 place-items-center rounded-lg hover:bg-surface-mid" aria-label="اقفل" onClick={onClose}><Icon name="close" /></button>
        </div>

        <section className={`card space-y-3 p-4 ${cloud ? "border-primary/40" : ""}`}>
          <div className="flex items-center gap-3">
            <span className="chip-icon chip-icon-green"><Icon name="cloud_done" size={22} /></span>
            <div><h3 className="font-bold">سجّل حساب</h3><p className="text-sm text-on-surface-variant">بجوجل أو بالإيميل، في دقيقة</p></div>
          </div>
          <ul className="space-y-1 text-sm">
            <Point>دورتك محفوظة أونلاين، لو الموبايل ضاع أو اتغير</Point>
            <Point>تفتحها من أي موبايل، وتضيف عمالك بكود</Point>
            <Point>تنبيه على الموبايل لما النفوق يزيد</Point>
          </ul>
          {cloud
            ? <Link href="/login" className="btn btn-primary w-full">اعمل حساب</Link>
            : <p className="rounded-lg bg-surface-mid p-2 text-center text-sm text-on-surface-variant">الحسابات هتشتغل قريب. ابدأ من غير تسجيل دلوقتي، ودورتك هتتنقل لحسابك بعدين.</p>}
        </section>

        <section className="card space-y-3 p-4">
          <div className="flex items-center gap-3">
            <span className="chip-icon"><Icon name="smartphone" size={22} /></span>
            <div><h3 className="font-bold">كمّل من غير تسجيل</h3><p className="text-sm text-on-surface-variant">تبدأ على طول</p></div>
          </div>
          <ul className="space-y-1 text-sm">
            <Point>كل حاجة شغالة: الخطة والتسجيل والتشخيص</Point>
            <Point>البيانات على الموبايل ده بس</Point>
            <Point>تقدر تعمل حساب بعدين، ودورتك بتتنقل معاك</Point>
          </ul>
          <button className={`btn w-full ${cloud ? "btn-ghost" : "btn-primary"}`} onClick={onGuest}>كمّل من غير تسجيل</button>
        </section>
      </div>
    </div>
  );
}
