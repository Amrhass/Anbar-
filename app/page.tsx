"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/Icons";
import { Landing } from "@/components/Landing";
import { PricesStrip } from "@/components/Prices";
import { LatestPosts } from "@/components/blog/LatestPosts";
import { stepsFor } from "@/lib/support";
import { useLogGuard, IssueList } from "@/components/LogChecks";
import { useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { useAuth } from "@/lib/auth";
import { afterLogSaved } from "@/lib/notify-client";
import { buildPlan, type PlanItem, type Weather } from "@/lib/plan";
import { projectedWeightG, feedStock } from "@/lib/round-extra";
import { usePrograms, findProgram } from "@/lib/programs-client";
import { breedInfo } from "@/lib/breeds";
import { GOVS } from "@/lib/vets";
import {
  type Round, type DailyLog, roundDay, dateForDay, computeStats, targetTemp, lighting, feedPhase, dailyFeedPerBirdG, targetWeightG, ageLabel, eggSummary,
} from "@/lib/broiler";
import { isLayer } from "@/lib/breeds";
import { weekOf } from "@/lib/layers";

const n = (x: number, d = 0) => x.toLocaleString("en-US", { maximumFractionDigits: d });
const longDate = (d: Date) => d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });
const dayName = (d: Date) => d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "short" }).replace("ال", "");

export default function Home() {
  const { rounds, ready, upsert } = useRounds();
  const { round } = useCurrentRound(rounds);
  if (!ready) return <div className="h-[60vh]" aria-busy="true" />;
  if (!round) return <Landing />;
  return round.endedOn ? <Ended round={round} /> : <Today round={round} onChange={upsert} />;
}

/* ---------- الطقس حسب المحافظة ---------- */
function useWeather() {
  const a = useAuth();
  const [local, setLocal] = useState("");
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => { try { setLocal(localStorage.getItem("anbar.gov") ?? ""); } catch {} }, []);
  const gov = a.current?.farm.gov || local;
  useEffect(() => {
    if (!gov) return;
    let alive = true;
    fetch(`/api/weather?gov=${encodeURIComponent(gov)}`).then((r) => r.json()).then((j) => alive && setWeather(j?.weather ?? null)).catch(() => {});
    return () => { alive = false; };
  }, [gov]);
  return { gov, weather, setGov: (g: string) => { setLocal(g); try { localStorage.setItem("anbar.gov", g); } catch {} } };
}

/* ---------- شاشة النهارده ---------- */
function Today({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  const today = roundDay(round.startDate);
  const day = Math.max(1, today);
  const { gov, setGov, weather } = useWeather();
  const plan = buildPlan(round, { weather });
  // التحصين جوه الخطة (بزرار تم)، والتنبيهات فوق ككروت ملونة
  const isAlert = (p: PlanItem) => !p.id.startsWith("vax-") && (p.level === "urgent" || p.id.startsWith("alert-") || p.id.startsWith("barn-"));
  const alerts = plan.filter(isAlert);
  const rest = plan.filter((p) => !isAlert(p) && !p.id.startsWith("vax-"));
  const next = [...round.vaccines].filter((v) => v.day > day).sort((a, b) => a.day - b.day)[0];

  if (today < 1) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Title sub={`الكتاكيت جاية بعد ${n(1 - today)} يوم`} />
        {plan.map((p) => <PlanAlert key={p.id} item={p} />)}
        <Link href="/round" className="btn btn-primary w-full">راجع الدورة والتحصينات</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Title sub={isLayer(round.breed) ? `${longDate(new Date())} · ${ageLabel(today, round.breed)} من الدورة (يوم ${n(today)})` : `${longDate(new Date())} · يوم ${n(today)} من الدورة`} />
      <StreakCard round={round} />
      {alerts.map((p) => <PlanAlert key={p.id} item={p} />)}
      <PlanCard round={round} day={day} rest={rest} onChange={onChange} gov={gov} setGov={setGov} weather={weather} />
      <Stats round={round} day={day} />
      <LogCard round={round} day={today} onChange={onChange} />
      <SaveOnline />

      {next && (
        <section className="card flex items-center gap-3 p-4">
          <span className="chip-icon"><Icon name="vaccines" size={22} /></span>
          <span className="flex-1">
            <span className="block text-sm text-on-surface-variant">التحصين الجاي · يوم {n(next.day)} ({longDate(dateForDay(round.startDate, next.day))})</span>
            <span className="block font-semibold">{next.name}</span>
          </span>
          <span className="pill num shrink-0 bg-surface-mid text-on-surface-variant">بعد {n(next.day - day)} يوم</span>
        </section>
      )}
      <PricesStrip />
      <LatestPosts />
      <Link href="/resources" className="card flex items-center gap-3 p-4 hover:bg-surface-low">
        <span className="chip-icon"><Icon name="apps" size={22} /></span>
        <span className="flex-1"><span className="block font-semibold">الحاسبات والأدلة</span><span className="block text-sm text-on-surface-variant">التحويل، المكسب، العلف المطلوب، الأمراض</span></span>
        <Icon name="chevron_left" className="text-on-surface-variant" />
      </Link>
    </div>
  );
}

function Title({ sub }: { sub: string }) {
  return (
    <div className="pt-1">
      <h1 className="text-[26px] font-bold leading-tight">النهارده</h1>
      <p className="num text-on-surface-variant">{sub}</p>
    </div>
  );
}

/* آخر ٧ أيام */
function StreakCard({ round }: { round: Round }) {
  const today = roundDay(round.startDate);
  const first = Math.max(1, round.startAgeDay ?? 1);
  const days = Array.from({ length: 7 }, (_, i) => today - 6 + i).filter((d) => d >= first);
  const has = (d: number) => round.logs.some((l) => l.day === d);
  let streak = 0;
  for (let d = has(today) ? today : today - 1; d >= 1 && has(d); d--) streak++;
  return (
    <section className="card flex items-center gap-3 p-4" aria-label="تسجيلات آخر أسبوع">
      <ol className="flex flex-1 justify-between">
        {days.map((d) => {
          const ok = has(d);
          return (
            <li key={d} className="flex flex-col items-center gap-1">
              <span className={`grid h-7 w-7 place-items-center rounded-full ${ok ? "bg-primary text-on-primary" : "border-2 border-dashed border-outline-variant"}`}>
                {ok && <Icon name="check" size={16} />}
              </span>
              <span className={`text-xs ${d === today ? "font-semibold text-on-surface" : "text-on-surface-variant"}`}>{dayName(dateForDay(round.startDate, d))}</span>
            </li>
          );
        })}
      </ol>
      {streak > 1 && <p className="num shrink-0 whitespace-nowrap text-xs font-semibold text-on-surface-variant">{streak === 2 ? "يومين" : `${n(streak)} ${streak <= 10 ? "أيام" : "يوم"}`} ورا بعض</p>}
    </section>
  );
}

function PlanAlert({ item }: { item: PlanItem }) {
  const red = item.icon === "warning";
  return (
    <div className={`banner ${red ? "banner-error" : "banner-warn"}`} role="alert">
      <span className={`chip-icon ${red ? "chip-icon-red" : "chip-icon-amber"}`}><Icon name={item.icon as IconName} size={22} /></span>
      <div className="flex-1 space-y-1">
        <p className={`font-semibold ${red ? "text-error" : "text-tertiary"}`}>{item.title}</p>
        {item.detail && <p className="text-sm text-on-surface-variant">{item.detail}</p>}
        {item.action && <Link href={item.action.href} className="inline-block text-sm font-semibold underline">{item.action.label}</Link>}
      </div>
    </div>
  );
}

function PlanCard({ round, day, rest, onChange, gov, setGov, weather }: {
  round: Round; day: number; rest: PlanItem[]; onChange: (r: Round) => void; gov: string; setGov: (g: string) => void; weather: Weather | null;
}) {
  const vax = round.vaccines.filter((v) => v.day === day);
  const s = computeStats(round);
  const perBird = dailyFeedPerBirdG(day, round.breed);
  const phase = feedPhase(day, round.breed);
  const program = findProgram(usePrograms(), round.programId)?.name;
  const toggle = (id: string) => {
    const done = new Set(round.doneVaccines);
    done.has(id) ? done.delete(id) : done.add(id);
    onChange({ ...round, doneVaccines: [...done] });
  };
  const extra = round.extraTasks?.[day] ?? [];
  const added = (it: PlanItem) => extra.some((t) => t.id === `plan-${it.id}`);
  const addTask = (it: PlanItem) => {
    if (!it.task || added(it)) return;
    onChange({ ...round, extraTasks: { ...(round.extraTasks ?? {}), [day]: [...extra, { id: `plan-${it.id}`, text: it.task }] } });
  };

  return (
    <section className="card p-4" aria-labelledby="plan-h">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
        <h2 id="plan-h" className="text-lg font-bold">خطة النهارده</h2>
        {program && <span className="pill">من {program}</span>}
      </div>
      <ul className="divide-y divide-outline-variant">
        {vax.map((v) => {
          const done = round.doneVaccines.includes(v.id);
          return (
            <Row key={v.id} icon="vaccines" green title={`تحصين ${v.name}`} sub={v.method + (v.note ? ` · ${v.note}` : "")}
              extra={done ? undefined : stepsFor(v).filter((st) => st.offset === 0)}>
              <button onClick={() => toggle(v.id)} aria-pressed={done}
                className={`flex h-10 shrink-0 items-center gap-1 rounded-lg border px-3 text-sm font-semibold ${done ? "border-primary/30 bg-primary-container text-primary" : "border-outline-variant text-primary hover:bg-surface-mid"}`}>
                {done ? <><Icon name="check" size={18} /> تم</> : "علّم تم"}
              </button>
            </Row>
          );
        })}
        <Row icon="thermostat" title={`الحرارة المستهدفة ${targetTemp(day, round.breed)}`} sub={weather ? `برّه في ${weather.place}: ${n(weather.tMax)}° بالنهار و${n(weather.tMin)}° بالليل` : "ظبط الدفايات أو التهوية على المدى ده"}>
          {!gov && (
            <select className="h-9 shrink-0 rounded-lg border border-outline-variant bg-surface px-2 text-xs" value="" onChange={(e) => setGov(e.target.value)} aria-label="محافظتك عشان الطقس">
              <option value="">الطقس؟</option>
              {GOVS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          )}
        </Row>
        <Row icon="light_mode" title={`الإضاءة ${lighting(day, round.breed)}`} />
        <Row icon="grass" title={`العلف: ${phase.name}`} sub={perBird > 0 ? `حوالي ${n(perBird)} جم للطائر · ${n((s.alive * perBird) / 1000)} كجم للعنبر` : phase.protein} />
        {rest.map((it) => (
          <Row key={it.id} icon={it.icon as IconName} title={it.title} sub={it.detail}>
            {it.action ? <Link href={it.action.href} className="flex h-10 shrink-0 items-center rounded-lg border border-outline-variant px-3 text-sm font-semibold text-primary hover:bg-surface-mid">{it.action.label}</Link>
              : it.task ? (
                <button onClick={() => addTask(it)} disabled={added(it)} aria-label={added(it) ? "في مهامك" : "ضيفها لمهامي"}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-outline-variant text-primary hover:bg-surface-mid disabled:text-on-surface-variant">
                  <Icon name={added(it) ? "check" : "add"} size={20} />
                </button>
              ) : null}
          </Row>
        ))}
      </ul>
    </section>
  );
}

function Row({ icon, title, sub, green, extra, children }: { icon: IconName; title: string; sub?: string; green?: boolean; extra?: { text: string }[]; children?: React.ReactNode }) {
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <span className={`chip-icon ${green ? "chip-icon-green" : ""}`}><Icon name={icon} size={22} /></span>
        <span className="min-w-0 flex-1">
          <span className="num block font-semibold leading-snug">{title}</span>
          {sub && <span className="num block text-sm text-on-surface-variant">{sub}</span>}
        </span>
        {children}
      </div>
      {extra && extra.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-lg bg-surface-low p-3 ps-4 text-sm">
          {extra.map((e, i) => <li key={i} className="flex gap-2"><Icon name="check" size={16} className="mt-1 shrink-0 text-primary" />{e.text}</li>)}
        </ul>
      )}
    </li>
  );
}

/* أربع أرقام */
function Stats({ round, day }: { round: Round; day: number }) {
  const s = computeStats(round);
  const layer = isLayer(round.breed);
  const w = weekOf(day);
  const expected = layer ? (w <= 17 ? 2.5 : 2.5 + (w - 17) * 0.06) : Math.max(2, 1 + 0.12 * day);
  const eg = layer ? eggSummary(round, day) : null;
  const proj = projectedWeightG(round, day);
  const std = targetWeightG(day, round.breed);
  const st = feedStock(round);
  const breed = breedInfo(round.breed).name.split(" (")[0];
  return (
    <div className="grid grid-cols-2 gap-3">
      <Tile icon="egg" label="العدد الحالي" value={n(s.alive)} unit="طائر" sub={`من ${n(round.chicks)} ${layer ? "طائر" : "كتكوت"}`} />
      <Tile icon="trending_down" label="النفوق الكلي" value={n(s.totalDeaths)} unit={`(${n(s.mortalityPct, s.mortalityPct < 1 ? 2 : 1)}%)`}
        sub={s.mortalityPct > expected ? "أعلى من الطبيعي" : "في المعدل الطبيعي"} tone={s.mortalityPct > expected ? "bad" : "good"} />
      {eg && day >= 112 ? (
        <Tile icon="egg" label="الإنتاج" value={eg.henDay != null ? n(eg.henDay, 1) : "—"} unit={eg.henDay != null ? "%" : undefined}
          sub={eg.henDay == null ? "سجّل البيض عشان نحسب" : eg.std ? `المعيار في العمر ده ${n(eg.std, 0)}% · ${n(Math.floor((eg.eggsToday ?? 0) / 30))} طبق` : `${n(eg.eggsToday ?? 0)} بيضة · ${n(Math.floor((eg.eggsToday ?? 0) / 30))} طبق`}
          tone={eg.henDay != null && eg.std ? (eg.henDay >= eg.std - 5 ? "good" : eg.henDay >= eg.std - 10 ? "warn" : "bad") : undefined} />
      ) : std > 0 || !layer ? <Tile icon="monitor_weight" label={proj ? "الوزن المتوقع" : "الوزن المستهدف"} value={n(proj ?? std)} unit="جم"
        sub={proj ? `معيار ${breed}: ${n(std)} جم` : "اوزن عينة عشان نحسب وزنك"} tone={proj ? (proj >= std * 0.95 ? "good" : "warn") : undefined} />
      : <Tile icon="monitor_weight" label="آخر وزن" value={s.lastWeightG ? n(s.lastWeightG) : "—"} unit={s.lastWeightG ? "جم" : undefined} sub={s.lastWeightG ? `يوم ${n(s.lastWeightDay!)}` : "اوزن عينة كل أسبوع في التربية"} />}
      {st.inKg > 0 ? (
        <Tile icon="inventory_2" label="العلف المتبقي" value={n(Math.max(0, Math.floor(st.bags)))} unit="شكارة"
          sub={st.daysLeft != null ? `يكفي حوالي ${n(st.daysLeft)} أيام` : "سجّل العلف اليومي"} tone={st.daysLeft != null && st.daysLeft <= 3 ? "bad" : undefined} />
      ) : (
        <Link href="/round?tab=stock" className="card flex flex-col gap-2 p-4 hover:bg-surface-low">
          <span className="flex items-center gap-2 text-sm text-on-surface-variant"><span className="chip-icon h-8 w-8"><Icon name="inventory_2" size={18} /></span> العلف المتبقي</span>
          <span className="text-sm font-semibold text-primary">سجّل شحنة علف عشان نحسب الباقي</span>
        </Link>
      )}
    </div>
  );
}

function Tile({ icon, label, value, unit, sub, tone }: { icon: IconName; label: string; value: string; unit?: string; sub?: string; tone?: "good" | "warn" | "bad" }) {
  const c = tone === "good" ? "text-primary" : tone === "bad" ? "text-error" : tone === "warn" ? "text-tertiary" : "text-on-surface-variant";
  return (
    <div className="card flex flex-col gap-1.5 p-4">
      <span className="flex items-center gap-2 text-sm text-on-surface-variant">
        <span className="chip-icon h-8 w-8 chip-icon-green"><Icon name={icon} size={18} /></span>
        {label}
      </span>
      <span className="num flex items-baseline gap-1.5"><b className="text-[28px] font-bold leading-none">{value}</b>{unit && <span className="text-sm text-on-surface-variant">{unit}</span>}</span>
      {sub && <span className={`num text-xs font-medium ${c}`}>{sub}</span>}
    </div>
  );
}

/* سجّل النهارده في دقيقة */
const toNum = (s: string) => {
  const v = Number(s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace("٫", ".").trim());
  return s.trim() !== "" && isFinite(v) ? v : undefined;
};

function LogCard({ round, day, onChange }: { round: Round; day: number; onChange: (r: Round) => void }) {
  const a = useAuth();
  const log = round.logs.find((l) => l.day === day);
  const [v, setV] = useState({ deaths: "", feed: "", water: "", temp: "", eggs: "" });
  const laying = isLayer(round.breed) && day >= 112;
  const [saved, setSaved] = useState(false);
  const guard = useLogGuard(round, day);
  useEffect(() => {
    setV({ deaths: log ? String(log.deaths) : "", feed: log?.feedKg?.toString() ?? "", water: log?.waterL?.toString() ?? "", temp: log?.tempC?.toString() ?? "", eggs: log?.eggs?.toString() ?? "" });
  }, [round.id, day]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => { setV({ ...v, [k]: e.target.value }); setSaved(false); };
  const save = (force = false) => {
    const vals = { deaths: toNum(v.deaths) ?? 0, feedKg: toNum(v.feed), waterL: toNum(v.water), tempC: toNum(v.temp), eggs: laying ? toNum(v.eggs) : log?.eggs };
    guard.attempt(vals, () => {
      const next: DailyLog = { ...(log ?? { day, deaths: 0 }), day, deaths: vals.deaths };
      for (const k of ["feedKg", "waterL", "tempC", "eggs"] as const) { if (vals[k] != null) next[k] = vals[k]; else delete next[k]; }
      const nr = { ...round, logs: [...round.logs.filter((l) => l.day !== day), next].sort((x, y) => x.day - y.day) };
      onChange(nr);
      afterLogSaved(nr, day);
      setSaved(true);
    }, force);
  };
  const fix = (field: string, value: number) => {
    if (field === "feedKg") setV({ ...v, feed: String(value) });
    if (field === "eggs") setV({ ...v, eggs: String(value) });
    guard.clear();
  };
  const F = ({ id, label, unit, k, dec }: { id: string; label: string; unit: string; k: keyof typeof v; dec?: boolean }) => (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="unit-field">
        <input id={id} inputMode={dec ? "decimal" : "numeric"} className="field num" placeholder="0" value={v[k]} onChange={set(k)} />
        <span>{unit}</span>
      </div>
    </div>
  );

  return (
    <section className="card space-y-4 p-4" aria-labelledby="log-h" id="log">
      <h2 id="log-h" className="text-lg font-bold">{log ? "بيانات النهارده" : "سجّل النهارده في دقيقة"}</h2>
      {saved && !guard.issues ? (
        <div className="banner banner-info items-center">
          <Icon name="check_circle" className="text-primary" />
          <span className="flex-1"><b className="block text-on-surface">اتسجّل. كده خلصت النهارده</b><span className="text-sm text-on-surface-variant">لو حصل نافق تاني عدّل الرقم.</span></span>
        </div>
      ) : null}
      {laying && (
        <div>
          {F({ id: "t-eggs", label: "البيض", unit: "بيضة", k: "eggs" })}
          {toNum(v.eggs) ? <p className="num mt-1 text-xs text-on-surface-variant">= {n(Math.floor(toNum(v.eggs)! / 30))} طبق و{n(toNum(v.eggs)! % 30)} بيضة</p> : null}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {F({ id: "t-deaths", label: "النافق", unit: "طائر", k: "deaths" })}
        {F({ id: "t-feed", label: "العلف", unit: "كجم", k: "feed", dec: true })}
        {F({ id: "t-water", label: "المياه", unit: "لتر", k: "water", dec: true })}
        {F({ id: "t-temp", label: "الحرارة", unit: "درجة", k: "temp", dec: true })}
      </div>
      {guard.issues && <IssueList issues={guard.issues} onFix={fix} onConfirm={() => save(true)} />}
      <button className="btn btn-primary w-full" onClick={() => save()}>
        <Icon name="check_circle" size={20} /> {log ? "حدّث بيانات النهارده" : "سجّل بيانات النهارده"}
      </button>
      <p className="flex items-center justify-center gap-1.5 text-sm text-on-surface-variant">
        <Icon name={a.current ? "cloud_done" : "smartphone"} size={18} />
        {a.current ? `محفوظة في حساب ${a.current.farm.name}` : "بياناتك بتتحفظ على موبايلك بس"}
      </p>
    </section>
  );
}

/* للي شغال من غير حساب: اقتراح هادي يسجّل، ويتقفل */
function SaveOnline() {
  const a = useAuth();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { try { setHidden(localStorage.getItem("anbar.hideSave") === "1"); } catch { setHidden(false); } }, []);
  if (!a.cloud || a.status !== "signedOut" || hidden) return null;
  return (
    <section className="card flex items-start gap-3 p-4">
      <span className="chip-icon"><Icon name="smartphone" size={22} /></span>
      <span className="flex-1 space-y-2">
        <span className="block font-semibold">دورتك محفوظة على الموبايل ده بس</span>
        <span className="block text-sm text-on-surface-variant">اعمل حساب عشان ما تضيعش لو الموبايل اتغير، وتضيف عمالك. دورتك هتتنقل معاك.</span>
        <span className="flex flex-wrap gap-2">
          <Link href="/login" className="btn btn-primary">اعمل حساب</Link>
          <button className="btn btn-text" onClick={() => { setHidden(true); try { localStorage.setItem("anbar.hideSave", "1"); } catch {} }}>مش دلوقتي</button>
        </span>
      </span>
    </section>
  );
}

/* الدورة خلصت: ملخص، وابدأ دورة جديدة */
function Ended({ round }: { round: Round }) {
  const s = computeStats(round);
  const layer = isLayer(round.breed);
  const eg = layer ? eggSummary(round) : null;
  const cancelled = round.endReason === "cancelled";
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="pt-1">
        <h1 className="text-[26px] font-bold leading-tight">{round.name}</h1>
        <p className="text-on-surface-variant">{cancelled ? "الدورة دي اتلغت" : "الدورة دي خلصت"} يوم {new Date(round.endedOn + "T00:00:00").toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" })}</p>
        {round.endNote && <p className="mt-1 text-sm">{round.endNote}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Tile icon="egg" label="الحي في الآخر" value={n(s.alive)} unit="طائر" sub={`من ${n(round.chicks)}`} />
        <Tile icon="trending_down" label="النفوق" value={`${n(s.mortalityPct, 1)}%`} sub={`${n(s.totalDeaths)} طائر`} />
        {eg ? <Tile icon="egg" label="البيض الكلي" value={n(eg.totalEggs)} unit="بيضة" sub={`${n(Math.floor(eg.totalEggs / 30))} طبق`} />
          : <Tile icon="monitor_weight" label="معامل التحويل" value={s.fcr ? n(s.fcr, 2) : "—"} sub={s.lastWeightG ? `آخر وزن ${n(s.lastWeightG)} جم` : undefined} />}
        <Tile icon="grass" label="العلف الكلي" value={n(s.totalFeedKg)} unit="كجم" />
      </div>
      <Link href="/round?new=1" className="btn btn-primary w-full" onClick={() => window.dispatchEvent(new Event("anbar:newround"))}><Icon name="add" size={20} /> ابدأ دورة جديدة</Link>
      <Link href="/round?tab=report" className="btn btn-ghost w-full">شوف التقرير الكامل</Link>
      <LatestPosts />
    </div>
  );
}
