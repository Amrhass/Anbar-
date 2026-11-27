"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icons";
import { Mark } from "./Mark";
import { useAuth } from "@/lib/auth";
import { useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { roundDay, ageLabel } from "@/lib/broiler";
import { buildPlan } from "@/lib/plan";
import { useIsAdmin } from "@/lib/posts-client";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "النهارده", icon: "today" },
  { href: "/round", label: "دورتي", icon: "egg" },
  { href: "/diagnose", label: "الأعراض", icon: "stethoscope" },
  { href: "/photo", label: "صورة", icon: "photo_camera" },
  { href: "/vet", label: "الدكتور", icon: "chat" },
  { href: "/blog", label: "المقالات", icon: "menu_book" },
];
// صفحات من غير شريط تحت (البداية والدخول)
const BARE = ["/welcome", "/login", "/start", "/setup", "/admin"];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="عنبر، النهارده">
      <Mark size={34} />
      <span className="text-xl font-bold leading-none text-on-surface">عنبر</span>
    </Link>
  );
}

/** هل الصفحة الرئيسية دلوقتي صفحة الترحيب (مفيش دورة)؟ */
function useLanding() {
  const path = usePathname();
  const { rounds, ready } = useRounds();
  return BARE.some((p) => path.startsWith(p)) || (path === "/" && ready && rounds.length === 0);
}

/** شريط التنقل اللي تحت (موبايل) */
export function BottomNav() {
  const path = usePathname();
  if (useLanding()) return null;
  return (
    <nav aria-label="التنقل" className="fixed inset-x-0 bottom-0 z-20 border-t border-outline-variant bg-surface md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <ul className="mx-auto grid max-w-xl grid-cols-6">
        {items.map(({ href, label, icon }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className="flex min-h-[64px] flex-col items-center justify-center gap-0.5 text-[11px] sm:text-xs">
                <span className={`grid h-8 w-12 place-items-center rounded-full transition-colors duration-200 ${active ? "bg-primary-container text-primary" : "text-on-surface-variant"}`}>
                  <Icon name={icon} size={22} />
                </span>
                <span className={active ? "font-semibold text-primary" : "text-on-surface-variant"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** الشريط اللي فوق: اللوجو، اختيار الدورة، الجرس */
export function TopNav() {
  const path = usePathname();
  const landing = useLanding();
  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 md:h-16 md:px-6">
        <Logo />
        <nav aria-label="التنقل الرئيسي" className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {!landing && items.map(({ href, label, icon }) => {
            const active = isActive(path, href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors ${active ? "bg-primary-container font-semibold text-primary" : "text-on-surface-variant hover:bg-surface-mid"}`}>
                <Icon name={icon} size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        {landing ? (
          <div className="flex items-center gap-2">
            <Link href="/blog" className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-primary hover:bg-surface-mid"><Icon name="menu_book" size={18} /> المقالات</Link>
            <LoginButton />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <RoundPicker />
            <AccountIcon />
            <Bell />
          </div>
        )}
      </div>
    </header>
  );
}

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", on);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", on); document.removeEventListener("keydown", esc); };
  }, [open, close]);
  return ref;
}

function RoundPicker() {
  const { rounds } = useRounds();
  const { round, pick } = useCurrentRound(rounds);
  const a = useAuth();
  const admin = useIsAdmin();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const day = round ? roundDay(round.startDate) : 0;
  const status = (r: { endedOn?: string; endReason?: string; startDate: string; breed: string }) => (r.endedOn ? (r.endReason === "cancelled" ? "اتلغت" : "خلصت") : ageLabel(roundDay(r.startDate), r.breed));
  const label = round ? `${round.name} · ${status(round)}` : "مفيش دورة";
  const menuLink = "flex items-center gap-2 rounded-md px-3 py-2.5 text-sm hover:bg-surface-mid";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        className="flex h-10 max-w-[40vw] items-center gap-1.5 rounded-lg border sm:max-w-[52vw] border-outline-variant bg-surface px-3 text-sm font-semibold hover:bg-surface-mid">
        <span className="num truncate">{label}</span>
        <Icon name="expand_more" size={18} className="shrink-0 text-on-surface-variant" />
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-12 z-40 w-64 rounded-xl border border-outline-variant bg-surface p-1.5 shadow-lg">
          {rounds.length > 0 && <p className="px-3 pb-1 pt-1.5 text-xs text-on-surface-variant">الدورات</p>}
          {rounds.map((r) => (
            <button key={r.id} role="menuitemradio" aria-checked={r.id === round?.id} onClick={() => { pick(r.id); setOpen(false); }}
              className={`${menuLink} w-full text-start ${r.id === round?.id ? "font-semibold text-primary" : ""}`}>
              <Icon name={r.id === round?.id ? "check_circle" : "egg"} size={18} />
              <span className="num flex-1 truncate">{r.name}</span>
              <span className="num text-xs text-on-surface-variant">{status(r)}</span>
            </button>
          ))}
          <Link href="/round?new=1" className={`${menuLink} text-primary`} onClick={() => { setOpen(false); window.dispatchEvent(new Event("anbar:newround")); }}><Icon name="add" size={18} /> دورة جديدة</Link>
          <div className="my-1 h-px bg-outline-variant" />
          <Link href="/prices" className={menuLink} onClick={() => setOpen(false)}><Icon name="trending_up" size={18} /> الأسعار</Link>
          <Link href="/welcome" className={menuLink} onClick={() => setOpen(false)}><Icon name="home" size={18} /> صفحة البداية</Link>
          <Link href="/resources" className={menuLink} onClick={() => setOpen(false)}><Icon name="apps" size={18} /> الحاسبات والأدلة</Link>
          {admin && <Link href="/admin" className={menuLink} onClick={() => setOpen(false)}><Icon name="lock" size={18} /> لوحة الأدمن</Link>}
          {a.cloud && (a.status === "signedIn"
            ? <Link href="/farm" className={menuLink} onClick={() => setOpen(false)}><Icon name="person" size={18} /> {a.current?.farm.name ?? "مزرعتي"}</Link>
            : <Link href="/login" className={menuLink} onClick={() => setOpen(false)}><Icon name="person" size={18} /> ادخل أو اعمل حساب</Link>)}
        </div>
      )}
    </div>
  );
}

function Bell() {
  const { rounds } = useRounds();
  const { round } = useCurrentRound(rounds);
  const a = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const urgent = round ? buildPlan(round).filter((p) => p.level === "urgent") : [];
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={urgent.length ? `التنبيهات (${urgent.length})` : "التنبيهات"}
        className="relative grid h-10 w-10 place-items-center rounded-lg border border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-mid">
        <Icon name="notifications" size={20} />
        {urgent.length > 0 && <span className="absolute end-2 top-2 h-2 w-2 rounded-full bg-error ring-2 ring-surface" />}
      </button>
      {open && (
        <div className="absolute end-0 top-12 z-40 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-outline-variant bg-surface p-3 shadow-lg">
          <p className="mb-2 font-semibold">التنبيهات</p>
          {urgent.length === 0 ? (
            <div className="rounded-lg border border-dashed border-outline-variant p-4 text-center text-sm text-on-surface-variant">
              <Icon name="check_circle" className="mb-1 text-primary" size={28} />
              <p>مفيش حاجة مستعجلة دلوقتي.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {urgent.map((u) => (
                <li key={u.id} className="banner banner-warn p-3 text-sm">
                  <span className="flex-1">{u.title}</span>
                </li>
              ))}
            </ul>
          )}
          {a.cloud && a.status === "signedIn" && <Link href="/farm" onClick={() => setOpen(false)} className="mt-2 block text-center text-sm font-semibold text-primary">إعدادات التنبيهات</Link>}
        </div>
      )}
    </div>
  );
}

function LoginButton() {
  const a = useAuth();
  if (a.status === "signedIn") return <Link href="/farm" className="flex h-9 items-center gap-1 rounded-lg border border-outline-variant px-3 text-sm font-semibold hover:bg-surface-mid"><Icon name="person" size={18} /> حسابي</Link>;
  return <Link href="/login" className="flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary hover:brightness-110"><Icon name="person" size={18} /> ادخل</Link>;
}

/** جوه التطبيق: زرار الحساب جنب الجرس */
function AccountIcon() {
  const a = useAuth();
  if (!a.cloud || a.status === "loading") return null;
  const inn = a.status === "signedIn";
  return (
    <Link href={inn ? "/farm" : "/login"} aria-label={inn ? "مزرعتي وحسابي" : "ادخل أو اعمل حساب"}
      className={`flex h-10 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold ${inn ? "border border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-mid" : "bg-primary text-on-primary hover:brightness-110"}`}>
      <Icon name="person" size={20} />
      {!inn && <span className="hidden sm:inline">ادخل</span>}
    </Link>
  );
}
