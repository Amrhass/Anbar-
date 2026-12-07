"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { roundDay, type DailyLog } from "@/lib/broiler";
import { isLayer } from "@/lib/breeds";
import { Icon, type IconName } from "./Icons";
import { useLogGuard, IssueList } from "./LogChecks";
import { afterLogSaved, alertWhatsAppText, type AlertEvent } from "@/lib/notify-client";
import { markLogSaved } from "@/lib/firstlog";
import Link from "next/link";

const toNum = (s: string) => {
  const v = Number(s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace("٫", "."));
  return s.trim() && isFinite(v) ? v : undefined;
};

/** زرار + عائم: سجّل النهارده بسرعة من أي حتة */
export function QuickAdd() {
  const path = usePathname();
  const router = useRouter();
  const { rounds, upsert } = useRounds();
  const [open, setOpen] = useState(false);
  const [deaths, setDeaths] = useState("");
  const [feed, setFeed] = useState("");
  const [weight, setWeight] = useState("");
  const [eggs, setEggs] = useState("");
  const [saved, setSaved] = useState(false);
  const { round: r } = useCurrentRound(rounds);
  const day = r ? roundDay(r.startDate) : 0;
  const log = r?.logs.find((l) => l.day === day);
  const [extra, setExtra] = useState("");
  const guard = useLogGuard(r ?? ({ logs: [], chicks: 0 } as any), day);

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("anbar:quick", on);
    // لينك الإشعار اليومي: /round?quick=1 يفتح التسجيل على طول
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.get("quick") === "1") {
        setOpen(true);
        u.searchParams.delete("quick");
        window.history.replaceState({}, "", u.pathname + (u.search ? u.search : "") + u.hash);
      }
    } catch {}
    return () => window.removeEventListener("anbar:quick", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    setDeaths(log ? String(log.deaths) : ""); setFeed(log?.feedKg != null ? String(log.feedKg) : ""); setWeight(log?.avgWeightG != null ? String(log.avgWeightG) : ""); setEggs(log?.eggs != null ? String(log.eggs) : "");
    setSaved(false); setExtra(""); guard.clear();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r || day < 1 || r.endedOn) return <AlertSheet />;
  const showFab = path.startsWith("/round"); // في النهارده فيه زرار سجّل جوه الصفحة

  const save = (force = false) => {
    const d = (toNum(deaths) ?? 0) + (toNum(extra) ?? 0);
    const laying = isLayer(r.breed) && day >= 112;
    const vals = { deaths: d, feedKg: toNum(feed), avgWeightG: toNum(weight), eggs: laying ? toNum(eggs) : log?.eggs };
    guard.attempt(vals, () => {
      const next: DailyLog = { ...(log ?? { day, deaths: 0 }), day, deaths: d };
      if (vals.feedKg != null) next.feedKg = vals.feedKg; else delete next.feedKg;
      if (vals.avgWeightG != null) next.avgWeightG = vals.avgWeightG; else delete next.avgWeightG;
      if (vals.eggs != null) next.eggs = vals.eggs; else delete next.eggs;
      const nr = { ...r, logs: [...r.logs.filter((l) => l.day !== day), next].sort((a, b) => a.day - b.day) };
      upsert(nr);
      setSaved(true);
      markLogSaved();
      setTimeout(() => setOpen(false), 600);
      afterLogSaved(nr, day);
    }, force);
  };
  const fix = (field: string, value: number) => {
    if (field === "feedKg") setFeed(String(value));
    if (field === "avgWeightG") setWeight(String(value));
    if (field === "eggs") setEggs(String(value));
    guard.clear();
  };
  const go = (tab: string) => {
    setOpen(false);
    router.push(`/round?tab=${tab}`);
    window.dispatchEvent(new CustomEvent("anbar:tab", { detail: tab }));
  };
  const links: { tab: string; label: string; icon: IconName }[] = [
    { tab: "money", label: "مصروف أو بيع", icon: "payments" },
    { tab: "stock", label: "شحنة علف", icon: "inventory_2" },
    { tab: "meds", label: "علاج", icon: "medication" },
  ];

  return (
    <>
      <AlertSheet />
      {showFab && <button onClick={() => setOpen(true)} aria-label="سجّل بسرعة"
        className="no-print fixed bottom-[96px] left-4 z-30 flex h-14 items-center gap-2 rounded-2xl bg-primary-container px-4 font-semibold text-on-primary-container shadow-lg transition-transform active:scale-95 md:bottom-8 md:left-8">
        <Icon name="add" /> سجّل
      </button>}
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 md:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="سجّل بسرعة" onClick={(e) => e.stopPropagation()}
            className="rise w-full max-w-md space-y-4 rounded-t-2xl bg-surface p-5 pb-8 md:rounded-3xl" style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}>
            <div className="mx-auto h-1 w-10 rounded-full bg-outline-variant md:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{r.name} · يوم {day.toLocaleString("ar-EG-u-nu-latn")}</h2>
              <button className="btn-text p-2" aria-label="اقفل" onClick={() => setOpen(false)}><Icon name="close" /></button>
            </div>
            {log && (
              <div className="rounded-2xl bg-surface-low p-3 text-sm">
                <p>فيه تسجيل للنهارده. الأرقام اللي تحت <b>هتتبدّل</b> باللي هتكتبه.</p>
                <label className="mt-2 flex items-center gap-2">
                  <span className="shrink-0">نافق جديد من ساعتها:</span>
                  <input inputMode="numeric" className="field num h-10 py-1" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="هيتزوّد" aria-label="نافق جديد يتزود على اللي فات" />
                </label>
              </div>
            )}
            {isLayer(r.breed) && day >= 112 && (
              <div><label className="label" htmlFor="qe">البيض النهارده (بيضة)</label><input id="qe" inputMode="numeric" className="field num" value={eggs} onChange={(e) => setEggs(e.target.value)} placeholder="الطبق = 30" /></div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div><label className="label" htmlFor="qd">{log ? "النافق الكلي" : "نافق"}</label><input id="qd" autoFocus inputMode="numeric" className="field num" value={deaths} onChange={(e) => setDeaths(e.target.value)} /></div>
              <div><label className="label" htmlFor="qf">علف كجم</label><input id="qf" inputMode="decimal" className="field num" value={feed} onChange={(e) => setFeed(e.target.value)} /></div>
              <div><label className="label" htmlFor="qw">وزن جم</label><input id="qw" inputMode="numeric" className="field num" value={weight} onChange={(e) => setWeight(e.target.value)} /></div>
            </div>
            {guard.issues && <IssueList issues={guard.issues} onFix={fix} onConfirm={() => save(true)} />}
            <button className="btn btn-primary w-full" onClick={() => save()}>{saved ? <><Icon name="check" /> اتسجل</> : log ? "حدّث تسجيل النهارده" : "سجّل النهارده"}</button>
            <div className="grid grid-cols-3 gap-2">
              {links.map((l) => (
                <button key={l.tab} className="flex flex-col items-center gap-1 rounded-2xl bg-surface-low p-3 text-sm hover:bg-surface-mid" onClick={() => go(l.tab)}>
                  <Icon name={l.icon} /> {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** لما التسجيل يطلع فيه خطر: افحص، ابعت، كلّم دكتور */
function AlertSheet() {
  const [e, setE] = useState<AlertEvent | null>(null);
  useEffect(() => {
    const on = (ev: Event) => setTimeout(() => setE((ev as CustomEvent<AlertEvent>).detail), 700);
    window.addEventListener("anbar:alert", on);
    return () => window.removeEventListener("anbar:alert", on);
  }, []);
  if (!e) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center" onClick={() => setE(null)}>
      <div role="alertdialog" aria-modal="true" aria-label="تنبيه" onClick={(x) => x.stopPropagation()}
        className="rise w-full max-w-md space-y-4 rounded-t-2xl bg-surface p-5 md:rounded-3xl" style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-2 text-error"><Icon name="warning" /><h2 className="text-lg font-semibold">انتبه: {e.round.name} يوم {e.day.toLocaleString("ar-EG-u-nu-latn")}</h2></div>
        <ul className="space-y-2">{e.lines.map((l) => <li key={l} className="rounded-2xl bg-error-container p-3 text-sm text-on-error-container">{l}</li>)}</ul>
        <div className="grid gap-2">
          <Link href={`/diagnose?day=${e.day}`} className="btn btn-primary" onClick={() => setE(null)}><Icon name="stethoscope" /> افحص الأعراض دلوقتي</Link>
          <a className="btn btn-wa" href={`https://wa.me/?text=${encodeURIComponent(alertWhatsAppText(e))}`} target="_blank" rel="noreferrer"><Icon name="share" /> ابعت التنبيه على واتساب</a>
          <Link href="/vet" className="btn btn-ghost" onClick={() => setE(null)}><Icon name="support_agent" /> كلّم دكتور</Link>
          <button className="btn btn-text" onClick={() => setE(null)}>بعدين</button>
        </div>
      </div>
    </div>
  );
}
