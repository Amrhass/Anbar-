"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  type Round, type VaccineItem, type DailyLog, type Breed,
  roundDay, dateForDay, todayISO, targetTemp, lighting, feedPhase, targetWeightG,
  dailyFeedPerBirdG, tasksForDay, computeStats, alertsFor, ar, ageLabel, eggSummary,
} from "@/lib/broiler";
import { useRounds } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { useCurrentRound } from "@/lib/current";
import { useLogGuard, IssueList } from "@/components/LogChecks";
import { afterLogSaved } from "@/lib/notify-client";
import { markLogSaved } from "@/lib/firstlog";
import { BREEDS, BREED_TYPE_LABEL, breedInfo, kindOf, isLayer, type RoundKind } from "@/lib/breeds";
import { type Program } from "@/lib/programs";
import { usePrograms, findProgram, vaccinesOf } from "@/lib/programs-client";
import { vaccinesIcs } from "@/lib/ics";
import { layerStd } from "@/lib/layers";
import { stepsFor } from "@/lib/support";
import { Icon, IconAlert, IconCheck, IconSyringe, type IconName } from "@/components/Icons";
import { Performance } from "@/components/round/Performance";
import { Money } from "@/components/round/Money";
import { Stock } from "@/components/round/Stock";
import { Meds } from "@/components/round/Meds";
import { Report } from "@/components/round/Report";

const TABS: { id: string; label: string; icon: IconName }[] = [
  { id: "day", label: "اليوم", icon: "today" },
  { id: "perf", label: "الأداء", icon: "show_chart" },
  { id: "money", label: "الحسابات", icon: "payments" },
  { id: "stock", label: "المخزن", icon: "inventory_2" },
  { id: "meds", label: "العلاج", icon: "medication" },
  { id: "vax", label: "التحصين", icon: "vaccines" },
  { id: "report", label: "التقرير", icon: "receipt_long" },
];

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));
const fmtDate = (d: Date) => d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });
const n = (x: number, digits = 0) => x.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: digits });

export default function RoundPage() {
  const { rounds, ready, upsert, remove } = useRounds();
  const { round: active, pick } = useCurrentRound(rounds);
  const setActiveId = pick;
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (/[?&]new=1/.test(window.location.href)) setCreating(true);
    const on = () => setCreating(true);
    window.addEventListener("anbar:newround", on);
    return () => window.removeEventListener("anbar:newround", on);
  }, []);

  if (!ready) return <p className="text-on-surface-variant">جاري التحميل…</p>;

  if (creating || !active) {
    return (
      <NewRound
        hasRounds={rounds.length > 0}
        last={rounds[rounds.length - 1]}
        onCancel={() => setCreating(false)}
        onCreate={(r) => { upsert(r); setActiveId(r.id); setCreating(false); }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <RoundView
        key={active.id}
        round={active}
        onChange={upsert}
        onNew={() => setCreating(true)}
        onDelete={() => { remove(active.id); const next = rounds.find((x) => x.id !== active.id); if (next) setActiveId(next.id); }}
      />
    </div>
  );
}

const KINDS: { id: RoundKind; title: string; icon: IconName; sub: string; points: string[] }[] = [
  {
    id: "broiler", title: "تسمين", icon: "egg", sub: "لحم · الدورة من 35 لـ 60 يوم",
    points: ["بتتابع الوزن ومعامل التحويل والنفوق يوم بيوم", "بتبيع فراخ حية بالكيلو آخر الدورة", "كب، روس، هبرد، أفيان، ساسو، طنطا 1"],
  },
  {
    id: "layer", title: "بياض", icon: "egg", sub: "بيض · تربية 17 أسبوع + إنتاج لحد 80 أسبوع",
    points: ["بتتابع نسبة الإنتاج ووزن الجسم والعلف لكل بيضة", "بتبيع البيض بالطبق، والفراخ في آخر الدورة", "هاي لاين، لوهمان، إيزا، بوفانز، الأبيض، المنتزة، الفيومي"],
  },
];


/** بداية سريعة: حقلين وزر واحد. القيم اللي بنعرفها بس هي اللي بتتعبى،
 *  وعدد الكتاكيت وتاريخ الوصول لازم المستخدم يكتبهم بنفسه. */
function QuickStart({ onCreate, onFull, last }: { onCreate: (r: Round) => void; onFull: () => void; last?: Round }) {
  const [chicks, setChicks] = useState(last ? String(last.chicks) : "");
  const [arrival, setArrival] = useState("");
  const [breed, setBreed] = useState<Breed>(last?.breed ?? "ross");
  const programs = usePrograms();
  const info = breedInfo(breed);
  const ok = Number(chicks) > 0 && !!arrival;
  const start = () => {
    if (!ok) return;
    const programId = info.program;
    const vax = vaccinesOf(findProgram(programs, programId) ?? programs[0]);
    onCreate({
      id: uid(),
      name: "دورة " + new Date(arrival + "T00:00:00").toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" }),
      startDate: arrival,
      chicks: Math.round(Number(chicks)),
      breed,
      marketDay: info.marketDay,
      programId,
      vaccines: vax,
      doneVaccines: [],
      doneTasks: {},
      logs: [],
    });
  };
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-[26px] font-bold leading-tight text-on-surface">ابدأ دورتك</h1>
        <p className="mt-1 text-on-surface-variant">حاجتين بس، والباقي عنبر بيظبطه لوحده.</p>
      </div>
      <div className="card space-y-4 p-4">
        <div>
          <label className="label" htmlFor="q-chicks">عدد الكتاكيت</label>
          <input id="q-chicks" inputMode="numeric" className="field num" placeholder="مثلاً 5000" value={chicks} onChange={(e) => setChicks(e.target.value.replace(/[^\d]/g, ""))} required />
        </div>
        <div>
          <label className="label" htmlFor="q-arrival">تاريخ وصول الطيور</label>
          <input id="q-arrival" type="date" className="field" value={arrival} onChange={(e) => setArrival(e.target.value)} required />
          <div className="mt-2 flex items-center gap-2">
            <button type="button" className="btn btn-ghost px-3 py-1 text-sm" onClick={() => setArrival(todayISO())}>الطيور وصلت النهارده</button>
            <span className="text-xs text-on-surface-variant">العمر بيحسب من التاريخ ده، فاتأكد منه.</span>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="q-breed">السلالة</label>
          <select id="q-breed" className="field" value={breed} onChange={(e) => setBreed(e.target.value as Breed)}>
            {BREEDS.filter((b) => kindOf(b.id) === "broiler").map((b) => (
              <option key={b.id} value={b.id}>{b.name} · {b.cycle}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-on-surface-variant">التسويق يوم {info.marketDay} وبرنامج التحصين الأساسي. تقدر تغيرهم بعدين من صفحة الدورة.</p>
        </div>
        <button type="button" className="btn btn-primary w-full" disabled={!ok} onClick={start}>ابدأ الدورة</button>
        <button type="button" className="btn btn-ghost w-full" onClick={onFull}>عايز تظبط كل حاجة بنفسك؟</button>
      </div>
    </div>
  );
}

function NewRound({ onCreate, onCancel, hasRounds, last }: { onCreate: (r: Round) => void; onCancel: () => void; hasRounds: boolean; last?: Round }) {
  const [quick, setQuick] = useState(true);
  const [kind, setKind] = useState<RoundKind>("broiler");
  const [name, setName] = useState("دورة " + new Date().toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" }));
  const [arrival, setArrival] = useState(todayISO());
  const [age, setAge] = useState("1"); // تسمين: أيام، بياض: أسابيع (0 = عمر يوم)
  const [chicks, setChicks] = useState("");
  const [breed, setBreed] = useState<Breed>("ross");
  const [end, setEnd] = useState("35"); // تسمين: يوم التسويق، بياض: أسبوع نهاية الدورة
  const [programId, setProgramId] = useState("basic");
  const programs = usePrograms();
  const layer = kind === "layer";
  const info = breedInfo(breed);
  const ageDays = layer ? Math.max(1, Math.round(Number(age) * 7) || 1) : Math.max(1, Math.round(Number(age)) || 1);
  const endDay = layer ? Math.round(Number(end) * 7) : Math.round(Number(end));
  const valid = Number(chicks) > 0 && arrival && endDay > ageDays && (layer ? Number(end) >= 40 : Number(end) >= 25);

  if (quick) return <QuickStart onCreate={onCreate} last={last} onFull={() => setQuick(false)} />;

  const pickKind = (k: RoundKind) => {
    setKind(k);
    const first = BREEDS.find((b) => kindOf(b.id) === k)!;
    pickBreed(first.id, k);
    setAge(k === "layer" ? "0" : "1");
  };
  const pickBreed = (id: string, k: RoundKind = kind) => {
    const b = breedInfo(id);
    setBreed(id);
    setEnd(k === "layer" ? "80" : String(b.marketDay));
    setProgramId(b.program);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-[26px] font-bold leading-tight text-on-surface">دورة جديدة</h1>
        <p className="mt-1 text-on-surface-variant">مرة واحدة بس، وبعدها كل يوم هتلاقي خطته جاهزة.</p>
      </div>
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          const start = new Date(arrival + "T00:00:00");
          start.setDate(start.getDate() - (ageDays - 1));
          const startDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
          const vax = vaccinesOf(findProgram(programs, programId) ?? programs[0]);
          onCreate({
            id: uid(), name: name.trim() || "دورتي", startDate, chicks: Math.round(Number(chicks)), breed,
            marketDay: endDay, programId, startAgeDay: ageDays > 1 ? ageDays : undefined,
            vaccines: vax, doneVaccines: vax.filter((v) => v.day < ageDays).map((v) => v.id), doneTasks: {}, logs: [],
          });
        }}
      >
        <fieldset className="space-y-3">
          <legend className="mb-2 text-lg font-bold">نوع الدورة</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {KINDS.map((k) => {
              const on = kind === k.id;
              return (
                <label key={k.id} className={`card cursor-pointer space-y-2 p-4 transition-colors ${on ? "border-primary bg-primary-container/40" : "hover:bg-surface-low"}`}>
                  <span className="flex items-center gap-3">
                    <input type="radio" name="kind" className="h-5 w-5 accent-primary" checked={on} onChange={() => pickKind(k.id)} />
                    <span className="flex-1">
                      <span className="block text-lg font-bold">{k.title}</span>
                      <span className="block text-sm text-on-surface-variant">{k.sub}</span>
                    </span>
                  </span>
                  <ul className="space-y-1 ps-8 text-sm text-on-surface-variant">
                    {k.points.map((p) => <li key={p} className="flex gap-1.5"><Icon name="check" size={16} className="mt-1 shrink-0 text-primary" />{p}</li>)}
                  </ul>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="card grid gap-4 p-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">اسم الدورة أو العنبر</label>
            <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="start">تاريخ وصول الطيور</label>
            <input id="start" type="date" className="field" value={arrival} onChange={(e) => setArrival(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="chicks">{layer ? "عدد الطيور" : "عدد الكتاكيت"}</label>
            <input id="chicks" inputMode="numeric" className="field num" placeholder="مثلاً 5000" value={chicks} onChange={(e) => setChicks(e.target.value.replace(/[^\d]/g, ""))} required />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="age">{layer ? "عمرها لما وصلت (بالأسابيع)" : "عمرها لما وصلت (بالأيام)"}</label>
            <div className="unit-field max-w-48">
              <input id="age" inputMode="numeric" className="field num" value={age} onChange={(e) => setAge(e.target.value.replace(/[^\d]/g, ""))} />
              <span>{layer ? "أسبوع" : "يوم"}</span>
            </div>
            <p className="mt-1 text-xs text-on-surface-variant">
              {layer ? "0 يعني كتاكيت عمر يوم. لو جبت بدّاري جاهزة (مثلاً 16 أسبوع) اكتب عمرها." : "1 يعني كتاكيت عمر يوم. لو الدورة شغالة من قبل كده اكتب عمرها النهارده، وابدأ من النهارده."}
              {" "}التحصينات اللي قبل العمر ده هتتعلّم إنها اتعملت.
            </p>
          </div>
        </div>

        <fieldset className="space-y-3">
          <legend className="mb-2 text-lg font-bold">السلالة</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {BREEDS.filter((b) => kindOf(b.id) === kind).map((b) => (
              <label key={b.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${breed === b.id ? "border-primary bg-primary-container/40" : "border-outline-variant bg-surface hover:bg-surface-low"}`}>
                <input type="radio" name="breed" className="h-5 w-5 accent-primary" checked={breed === b.id} onChange={() => pickBreed(b.id)} />
                <span className="flex-1">
                  <span className="block font-semibold">{b.name}</span>
                  <span className="block text-sm text-on-surface-variant">{BREED_TYPE_LABEL[b.type]} · {b.cycle}</span>
                </span>
              </label>
            ))}
          </div>
          {info.pros && (
            <div className="rounded-xl border border-outline-variant bg-surface p-4 text-sm leading-relaxed">
              <p><span className="font-semibold text-primary">مميزاتها: </span>{info.pros}</p>
              <p className="mt-1"><span className="font-semibold text-error">تاخد بالك من: </span>{info.cons}</p>
              {layer && (
                <p className="mt-2 text-on-surface-variant">
                  {info.std === "brown" ? "هنقارن الإنتاج ووزن الجسم والعلف بمعيار Hy-Line Brown." : info.std === "eggs-only" ? "هنقارن نسبة الإنتاج بس بالمعيار البني (منحنى الإنتاج متقارب)." : "مفيش معيار منشور للسلالة دي، فهنوريك أرقامك وتغيّرها من يوم ليوم."}
                </p>
              )}
            </div>
          )}
          <div className="max-w-56">
            <label className="label" htmlFor="market">{layer ? "الدورة هتخلص عند أسبوع كام؟" : "هتسوّق يوم كام؟"}</label>
            <div className="unit-field">
              <input id="market" inputMode="numeric" className="field num" value={end} onChange={(e) => setEnd(e.target.value.replace(/[^\d]/g, ""))} />
              <span>{layer ? "أسبوع" : "يوم"}</span>
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-1 text-lg font-bold">برنامج التحصين</legend>
          <p className="text-sm text-on-surface-variant">اختار البرنامج اللي دكتورك ماشي عليه، أو الأقرب له، وتقدر تعدّل أي لقاح بعدين.</p>
          <ProgramPicker value={programId} onChange={setProgramId} kind={kind} programs={programs} />
        </fieldset>

        <div className="flex gap-3">
          <button type="submit" className="btn btn-primary flex-1" disabled={!valid}>ابدأ الدورة</button>
          <button type="button" className="btn btn-ghost" onClick={() => setQuick(true)}>رجوع للبداية السريعة</button>
          {hasRounds && <button type="button" className="btn btn-ghost" onClick={onCancel}>إلغاء</button>}
        </div>
      </form>
    </div>
  );
}

function ProgramPicker({ value, onChange, kind = "broiler", programs }: { value: string; onChange: (id: string) => void; kind?: RoundKind; programs: Program[] }) {
  return (
    <div className="space-y-2">
      {programs.filter((p) => (p.kind ?? "broiler") === kind).map((p) => {
        const on = value === p.id;
        return (
          <div key={p.id} className={`rounded-2xl border transition-colors ${on ? "border-primary bg-primary-container/40" : "border-outline-variant bg-surface"}`}>
            <label className="flex cursor-pointer items-start gap-3 p-4">
              <input type="radio" name="program" className="mt-1 h-5 w-5 accent-primary" checked={on} onChange={() => onChange(p.id)} />
              <span className="flex-1">
                <span className="block font-semibold">{p.name}{p.custom && <span className="pill ms-2 align-middle text-xs">من فريق عنبر</span>}</span>
                <span className="block text-sm text-on-surface-variant">{p.when}</span>
              </span>
              <span className="num shrink-0 rounded-full bg-surface-high px-2.5 py-0.5 text-xs text-on-surface-variant">{p.items.length} لقاح</span>
            </label>
            {on && (
              <div className="border-t border-outline-variant/60 px-4 pb-4 pt-3">
                <ol className="space-y-1.5 text-sm">
                  {p.items.map((v, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="num w-16 shrink-0 font-semibold text-primary">{kind === "layer" && v.day > 14 ? `أسبوع ${Math.ceil(v.day / 7)}` : `يوم ${v.day}`}</span>
                      <span>{v.name} <span className="text-on-surface-variant">· {v.method}</span></span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs text-on-surface-variant">
                  المصدر: {p.sourceUrl ? <a className="underline" href={p.sourceUrl} target="_blank" rel="noopener noreferrer">{p.source}</a> : p.source}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function RoundView({ round, onChange, onNew, onDelete }: { round: Round; onChange: (r: Round) => void; onNew: () => void; onDelete: () => void }) {
  const today = roundDay(round.startDate);
  const maxDay = round.marketDay + 7;
  const [day, setDay] = useState(Math.min(Math.max(today, 1), maxDay));
  const [tab, setTab] = useState("day");
  const { canMoney, isOwner, cloud, status } = useAuth();
  const tabs = TABS.filter((t) => canMoney || t.id !== "money");
  useEffect(() => {
    const m = window.location.href.match(/[?&]tab=(\w+)/);
    if (m && TABS.some((t) => t.id === m[1])) setTab(m[1]);
    const on = (e: Event) => setTab((e as CustomEvent<string>).detail);
    window.addEventListener("anbar:tab", on);
    return () => window.removeEventListener("anbar:tab", on);
  }, []);
  const stats = useMemo(() => computeStats(round), [round]);
  const notStarted = today < 1;
  const aliveAtDay = round.chicks - round.logs.filter((l) => l.day < day).reduce((s, l) => s + l.deaths, 0);

  const phase = feedPhase(day, round.breed);
  const feedKg = (aliveAtDay * dailyFeedPerBirdG(day, round.breed)) / 1000;
  const dueVaccines = round.vaccines.filter((v) => v.day === day);
  const upcoming = round.vaccines.filter((v) => v.day > day && v.day <= day + 3).sort((a, b) => a.day - b.day);
  const tasks = [...tasksForDay(day, round.vaccines, round.breed), ...(round.extraTasks?.[day] ?? [])];
  const doneTasks = round.doneTasks[day] ?? [];

  const toggleTask = (id: string) => {
    const cur = new Set(doneTasks);
    cur.has(id) ? cur.delete(id) : cur.add(id);
    onChange({ ...round, doneTasks: { ...round.doneTasks, [day]: [...cur] } });
  };
  const toggleVaccine = (id: string) => {
    const cur = new Set(round.doneVaccines);
    cur.has(id) ? cur.delete(id) : cur.add(id);
    onChange({ ...round, doneVaccines: [...cur] });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight text-on-surface">{round.name}</h1>
          <p className="text-on-surface-variant">
            {notStarted ? `الطيور هتوصل بعد ${n(1 - today)} يوم` : isLayer(round.breed)
              ? `${breedInfo(round.breed).name.split(" (")[0]} · النهارده ${ageLabel(today, round.breed)} (يوم ${n(today)}) من ${n(Math.round(round.marketDay / 7))} أسبوع`
              : today > round.marketDay ? `الدورة عدّت يوم التسويق (يوم ${n(round.marketDay)})` : `النهارده يوم ${n(today)} من ${n(round.marketDay)}`}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={onNew}>+ دورة جديدة</button>
          <RoundActions round={round} onChange={onChange} onDelete={(!cloud || status !== "signedIn" || isOwner) ? onDelete : undefined} />
        </div>
      </div>

      {round.endedOn && (
        <div className={`banner ${round.endReason === "cancelled" ? "banner-warn" : "banner-info"} items-center`}>
          <Icon name={round.endReason === "cancelled" ? "close" : "check_circle"} />
          <span className="flex-1">
            <b className="block text-on-surface">{round.endReason === "cancelled" ? "الدورة اتلغت" : "الدورة خلصت"} يوم {new Date(round.endedOn + "T00:00:00").toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" })}</b>
            <span className="text-sm text-on-surface-variant">{round.endNote || "الأرقام كلها محفوظة. شوف التقرير."}</span>
          </span>
          <button className="btn btn-ghost px-3" onClick={() => onChange({ ...round, endedOn: undefined, endReason: undefined, endNote: undefined })}>رجّعها</button>
        </div>
      )}

      {tab === "day" && <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="الطيور الحية" value={n(stats.alive)} />
        <Stat label="النفوق الكلي" value={`${n(stats.mortalityPct, 2)}%`} sub={`${n(stats.totalDeaths)} طائر`} warn={stats.mortalityPct > 5} />
        <Stat label="العلف المستهلك" value={`${n(stats.totalFeedKg)} كجم`} />
        {isLayer(round.breed) ? (() => {
          const e = eggSummary(round, today);
          return <Stat label="نسبة الإنتاج" value={e.henDay != null ? `${n(e.henDay, 1)}%` : "—"} sub={e.henDay != null ? (e.std ? `المعيار ${n(e.std, 0)}%` : `${n(e.eggsToday ?? 0)} بيضة`) : "سجّل البيض عشان يتحسب"} warn={e.henDay != null && e.std != null && e.henDay < e.std - 10} />;
        })() : (
          <Stat label="معامل التحويل" value={stats.fcr ? n(stats.fcr, 2) : "—"} sub={stats.lastWeightDay ? `حسب وزن يوم ${n(stats.lastWeightDay)}` : "سجّل وزن عشان يتحسب"} />
        )}
      </div>}

      <div className="no-print -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0" role="tablist" aria-label="أقسام الدورة">
        <div className="flex w-max gap-2">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${tab === t.id ? "bg-primary text-on-primary" : "bg-surface-mid text-on-surface-variant hover:bg-surface-high"}`}>
              <Icon name={t.icon} size={18} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "perf" && <Performance round={round} onChange={onChange} />}
      {tab === "money" && canMoney && <Money round={round} onChange={onChange} />}
      {tab === "stock" && <Stock round={round} onChange={onChange} />}
      {tab === "meds" && <Meds round={round} onChange={onChange} />}
      {tab === "vax" && <Schedule round={round} onChange={onChange} />}
      {tab === "report" && <><Report round={round} showMoney={canMoney} /><History round={round} onPick={(d) => { setDay(d); setTab("day"); }} /></>}

      {tab === "day" && <>
      {/* اختيار اليوم */}
      <div className="card flex items-center justify-between gap-2 p-2">
        <button className="btn btn-ghost px-4" onClick={() => setDay((d) => Math.max(1, d - 1))} disabled={day <= 1} aria-label="اليوم اللي فات"><Icon name="chevron_right" /></button>
        <div className="text-center">
          <div className="text-lg font-semibold">يوم {n(day)} {day === today && <span className="text-sm font-bold text-primary">(النهارده)</span>}</div>
          <div className="text-sm text-on-surface-variant">{fmtDate(dateForDay(round.startDate, day))}</div>
        </div>
        <button className="btn btn-ghost px-4" onClick={() => setDay((d) => Math.min(maxDay, d + 1))} disabled={day >= maxDay} aria-label="اليوم الجاي"><Icon name="chevron_left" /></button>
      </div>
      {day !== today && today >= 1 && today <= maxDay && (
        <button className="text-sm font-bold text-primary underline" onClick={() => setDay(today)}>ارجع للنهارده</button>
      )}

      {(dueVaccines.length > 0 || upcoming.length > 0) && (
        <section className="card space-y-3 bg-tertiary-container p-4">
          <h2 className="flex items-center gap-2 font-semibold text-on-tertiary-container"><IconSyringe className="h-5 w-5" /> التحصين</h2>
          {dueVaccines.map((v) => (
            <label key={v.id} className="flex cursor-pointer items-start gap-3 rounded-xl bg-white p-3">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-primary" checked={round.doneVaccines.includes(v.id)} onChange={() => toggleVaccine(v.id)} />
              <span>
                <span className="block font-bold">النهارده: {v.name}</span>
                <span className="block text-sm text-on-surface-variant">{v.method}{v.note ? ` · ${v.note}` : ""}</span>
              </span>
            </label>
          ))}
          {upcoming.map((v) => (
            <p key={v.id} className="text-sm text-on-tertiary-container">يوم {n(v.day)} (بعد {n(v.day - day)} يوم): {v.name}</p>
          ))}
        </section>
      )}

      <section className="card grid gap-5 p-5 sm:grid-cols-2 md:grid-cols-3">
        <Info icon="thermostat" label="الحرارة عند الطيور" value={targetTemp(day, round.breed)} />
        <Info icon="light_mode" label="الإضاءة" value={lighting(day, round.breed)} />
        <Info icon="grass" label="العلف" value={`${phase.name} · ${phase.protein}`} />
        {targetWeightG(day, round.breed) > 0 && <Info icon="monitor_weight" label="الوزن المستهدف تقريباً" value={`${n(targetWeightG(day, round.breed))} جم`} />}
        {isLayer(round.breed) && breedInfo(round.breed).std !== "none" && day >= 126 && (() => {
          const st = layerStd(day);
          return <Info icon="egg" label="الإنتاج المتوقع في العمر ده" value={`${n(st.henDay, 0)}%`} sub={`حوالي ${n(Math.round((aliveAtDay * st.henDay) / 100))} بيضة · وزن البيضة ${n(st.eggG, 0)} جم`} />;
        })()}
        {feedKg > 0 && <Info icon="grass" label="العلف المتوقع النهارده" value={`≈ ${n(feedKg)} كجم`} sub={`${n(dailyFeedPerBirdG(day, round.breed))} جم للطائر`} />}
        {feedKg > 0 && <Info icon="water_drop" label="المية المتوقعة" value={`≈ ${n(feedKg * 1.8)} لتر`} sub="حوالي 1.8 ضعف العلف، وبتزيد في الحر" />}
      </section>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">مهام يوم {n(day)}</h2>
        <ul className="space-y-2">
          {tasks.map((t) => {
            const done = doneTasks.includes(t.id);
            return (
              <li key={t.id}>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl p-2 ${done ? "text-outline line-through" : ""}`}>
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-primary" checked={done} onChange={() => toggleTask(t.id)} />
                  <span>{t.text}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <DayLog round={round} day={day} onChange={onChange} />
      </>}
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="card p-3">
      <div className="text-sm text-on-surface-variant">{label}</div>
      <div className={`num text-xl font-semibold ${warn ? "text-error" : "text-on-surface"}`}>{value}</div>
      {sub && <div className="text-xs text-on-surface-variant">{sub}</div>}
    </div>
  );
}

function Info({ icon, label, value, sub }: { icon: IconName; label: string; value: string; sub?: string }) {
  return (
    <div className="flex gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-container text-on-primary-container"><Icon name={icon} size={20} /></span>
      <div>
      <div className="text-sm text-on-surface-variant">{label}</div>
      <div className="num font-bold">{value}</div>
      {sub && <div className="text-xs text-on-surface-variant">{sub}</div>}
      </div>
    </div>
  );
}

function DayLog({ round, day, onChange }: { round: Round; day: number; onChange: (r: Round) => void }) {
  const existing = round.logs.find((l) => l.day === day);
  const [deaths, setDeaths] = useState(existing ? String(existing.deaths) : "");
  const [feed, setFeed] = useState(existing?.feedKg?.toString() ?? "");
  const [water, setWater] = useState(existing?.waterL?.toString() ?? "");
  const [weight, setWeight] = useState(existing?.avgWeightG?.toString() ?? "");
  const [eggs, setEggs] = useState(existing?.eggs?.toString() ?? "");
  const laying = isLayer(round.breed) && day >= 112;
  const [note, setNote] = useState(existing?.note ?? "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const e = round.logs.find((l) => l.day === day);
    setDeaths(e ? String(e.deaths) : "");
    setFeed(e?.feedKg?.toString() ?? "");
    setWater(e?.waterL?.toString() ?? "");
    setWeight(e?.avgWeightG?.toString() ?? "");
    setEggs(e?.eggs?.toString() ?? "");
    setNote(e?.note ?? "");
    setSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const alerts = existing ? alertsFor(round, day) : [];
  const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
  const hasExtra = !!(existing?.feedKg || existing?.waterL || existing?.avgWeightG || existing?.note);

  const guard = useLogGuard(round, day);
  const [lastDeaths, setLastDeaths] = useState("");
  const save = (deathsValue: string, force = false) => {
    setLastDeaths(deathsValue);
    const vals = { deaths: deathsValue.trim() === "" ? 0 : Number(deathsValue), feedKg: num(feed), waterL: num(water), avgWeightG: num(weight), eggs: num(eggs) };
    guard.attempt(vals, () => {
      const log: DailyLog = { day, deaths: vals.deaths, feedKg: vals.feedKg, waterL: vals.waterL, avgWeightG: vals.avgWeightG, eggs: vals.eggs, note: note.trim() || undefined };
      const next = { ...round, logs: [...round.logs.filter((l) => l.day !== day), log].sort((a, b) => a.day - b.day) };
      onChange(next);
      afterLogSaved(next, day);
      setDeaths(String(log.deaths));
      setSaved(true);
      markLogSaved();
    }, force);
  };
  const fix = (field: string, value: number) => {
    if (field === "feedKg") setFeed(String(value));
    if (field === "avgWeightG") setWeight(String(value));
    if (field === "eggs") setEggs(String(value));
    guard.clear();
  };

  const summary = existing
    ? ar([
        `${round.name} · يوم ${day}`,
        `النافق: ${existing.deaths}`,
        existing.feedKg != null ? `العلف: ${existing.feedKg} كجم` : "",
        existing.waterL != null ? `المية: ${existing.waterL} لتر` : "",
        existing.avgWeightG != null ? `متوسط الوزن: ${existing.avgWeightG} جم` : "",
        existing.note ? `ملاحظات: ${existing.note}` : "",
        `الحي: ${computeStats(round).alive} · النفوق الكلي ${computeStats(round).mortalityPct.toFixed(2)}%`,
      ].filter(Boolean).join("\n"))
    : "";

  return (
    <section className="card p-4">
      <h2 className="font-semibold">سجل يوم {n(day)}</h2>
      <p className="mb-3 text-sm text-on-surface-variant">النافق بس هو المهم. الباقي لو فاضي.</p>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(deaths); }}>
        {laying && <NumField id="eggs" label="البيض النهارده (بيضة)" value={eggs} set={setEggs} placeholder="الطبق = 30" />}
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <NumField id="deaths" label="النافق النهارده (طائر)" value={deaths} set={setDeaths} />
          </div>
          <button type="button" className="btn btn-ghost shrink-0" onClick={() => save("0")}>مفيش نافق</button>
        </div>
        <details className="rounded-2xl bg-surface p-3" open={hasExtra}>
          <summary className="cursor-pointer text-sm font-medium text-on-surface-variant">العلف والمية والوزن (اختياري)</summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <NumField id="feed" label="العلف (كجم)" value={feed} set={setFeed} decimal />
            <NumField id="water" label="المية (لتر)" value={water} set={setWater} decimal />
            <NumField id="weight" label="متوسط الوزن (جم)" value={weight} set={setWeight} placeholder="لو وزنت" />
            <div>
              <label className="label" htmlFor="note">ملاحظات</label>
              <input id="note" className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="خرفشة بسيطة" />
            </div>
          </div>
        </details>
        {guard.issues && <IssueList issues={guard.issues} onFix={fix} onConfirm={() => save(lastDeaths, true)} />}
        <button className="btn btn-primary w-full" type="submit">{existing ? "حدّث السجل" : "احفظ"}</button>
        {saved && <p role="status" className="flex items-center gap-2 text-sm font-bold text-primary"><IconCheck className="h-4 w-4" /> اتحفظ</p>}
      </form>

      {alerts.length > 0 && (
        <div className="mt-4 space-y-2" role="alert">
          {alerts.map((a, i) => (
            <div key={i} className={`flex items-start gap-2 rounded-xl p-3 ${a.level === "danger" ? "bg-error-container text-on-error-container" : "bg-tertiary-container text-on-tertiary-container"}`}>
              <IconAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{a.text}</span>
            </div>
          ))}
          {alerts.some((a) => a.diagnose) && (
            <Link href={`/diagnose?day=${day}`} className="btn btn-primary w-full">افحص الأعراض دلوقتي</Link>
          )}
        </div>
      )}

      {existing && (
        <a className="btn btn-text mt-2 w-full" href={`https://wa.me/?text=${encodeURIComponent(summary)}`} target="_blank" rel="noopener noreferrer">
          <Icon name="chat" size={20} /> ابعت ملخص اليوم على واتساب
        </a>
      )}
    </section>
  );
}

function NumField({ id, label, value, set, decimal, placeholder }: { id: string; label: string; value: string; set: (s: string) => void; decimal?: boolean; placeholder?: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input
        id={id} inputMode={decimal ? "decimal" : "numeric"} className="field num" value={value} placeholder={placeholder}
        onChange={(e) => set(e.target.value.replace(decimal ? /[^\d.]/g : /[^\d]/g, ""))}
      />
    </div>
  );
}

function Schedule({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  const [editing, setEditing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [pick, setPick] = useState(round.programId ?? "basic");
  const [draft, setDraft] = useState<VaccineItem[]>(round.vaccines);
  const sorted = [...round.vaccines].sort((a, b) => a.day - b.day);
  const programs = usePrograms();

  if (switching) {
    return (
      <section className="card space-y-4 p-4">
        <h2 className="font-semibold">اختار برنامج تاني</h2>
        <ProgramPicker value={pick} onChange={setPick} kind={kindOf(round.breed)} programs={programs} />
        <p className="text-sm text-on-surface-variant">البرنامج الجديد هيحل محل اللقاحات الحالية، وعلامات &quot;اتعمل&quot; هتتشال.</p>
        <div className="flex gap-3">
          <button className="btn btn-primary flex-1" onClick={() => { onChange({ ...round, programId: pick, vaccines: vaccinesOf(findProgram(programs, pick) ?? programs[0]), doneVaccines: [] }); setSwitching(false); }}>استخدم البرنامج ده</button>
          <button className="btn btn-ghost" onClick={() => setSwitching(false)}>إلغاء</button>
        </div>
      </section>
    );
  }

  return (
    <section className="card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">برنامج التحصين</h2>
          <p className="text-sm text-on-surface-variant">{findProgram(programs, round.programId)?.name ?? "برنامج معدّل"}</p>
        </div>
        {!editing && (
          <div className="flex gap-1">
            <button className="btn btn-text" onClick={() => { setPick(round.programId ?? "basic"); setSwitching(true); }}>غيّر البرنامج</button>
            <button className="btn btn-text" onClick={() => { setDraft(round.vaccines.map((v) => ({ ...v }))); setEditing(true); }}><Icon name="edit" size={18} /> عدّل</button>
          </div>
        )}
      </div>
      {!editing ? (
        <>
          <ul className="divide-y divide-outline-variant">
            {sorted.map((v) => (
              <li key={v.id} className="flex items-start gap-3 py-2">
                <span className="num w-14 shrink-0 rounded-lg bg-primary-container py-1 text-center text-sm font-bold text-primary">يوم {n(v.day)}</span>
                <span className="flex-1">
                  <span className="block font-bold">{v.name}</span>
                  <span className="block text-sm text-on-surface-variant">{v.method}</span>
                  {!round.doneVaccines.includes(v.id) && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-sm font-semibold text-primary">التجهيز والدعم</summary>
                      <ul className="mt-1 space-y-1 text-sm">
                        {stepsFor(v).sort((a, b) => a.offset - b.offset).map((st, k) => (
                          <li key={k} className="flex gap-2">
                            <span className="num w-16 shrink-0 text-xs font-semibold text-on-surface-variant">{st.offset === 0 ? "يومها" : st.offset < 0 ? `قبلها بـ ${-st.offset}` : `بعدها بـ ${st.offset}`}</span>
                            <span>{st.text}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </span>
                {round.doneVaccines.includes(v.id) && <IconCheck className="h-5 w-5 text-primary" />}
              </li>
            ))}
          </ul>
          <button
            className="btn btn-outlined mt-4 w-full"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([vaccinesIcs(round)], { type: "text/calendar;charset=utf-8" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = "anbar-vaccines.ics";
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            <Icon name="calendar_month" size={20} /> ضيف التحصينات لنتيجة الموبايل
          </button>
          <p className="mt-2 text-sm text-on-surface-variant">الموبايل هيفكّرك الساعة 8 بالليل قبل كل تحصين. والبرنامج الصح لعنبرك بيحدده الدكتور، فعدّله زي ما قالك.</p>
        </>
      ) : (
        <div className="space-y-3">
          {draft.map((v, i) => (
            <div key={v.id} className="grid grid-cols-[4.5rem_1fr_auto] items-end gap-2 rounded-xl bg-surface p-2">
              <div>
                <label className="text-xs text-on-surface-variant" htmlFor={`d-${v.id}`}>اليوم</label>
                <input id={`d-${v.id}`} inputMode="numeric" className="field num" value={v.day}
                  onChange={(e) => { const c = [...draft]; c[i] = { ...v, day: Number(e.target.value.replace(/\D/g, "")) || 0 }; setDraft(c); }} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-on-surface-variant" htmlFor={`n-${v.id}`}>اللقاح وطريقة التحصين</label>
                <input id={`n-${v.id}`} className="field" value={v.name} onChange={(e) => { const c = [...draft]; c[i] = { ...v, name: e.target.value }; setDraft(c); }} />
                <input aria-label="الطريقة" className="field" value={v.method} onChange={(e) => { const c = [...draft]; c[i] = { ...v, method: e.target.value }; setDraft(c); }} />
              </div>
              <button className="btn btn-ghost px-3 text-error" aria-label={`احذف ${v.name}`} onClick={() => setDraft(draft.filter((x) => x.id !== v.id))}>✕</button>
            </div>
          ))}
          <button className="btn btn-ghost w-full" onClick={() => setDraft([...draft, { id: uid(), day: 1, name: "", method: "مياه شرب" }])}>+ أضف لقاح</button>
          <div className="flex gap-3">
            <button className="btn btn-primary flex-1" onClick={() => { onChange({ ...round, vaccines: draft.filter((v) => v.name.trim() && v.day > 0) }); setEditing(false); }}>احفظ</button>
            <button className="btn btn-ghost" onClick={() => setEditing(false)}>إلغاء</button>
          </div>
        </div>
      )}
    </section>
  );
}

function History({ round, onPick }: { round: Round; onPick: (d: number) => void }) {
  if (round.logs.length === 0) return null;
  const logs = [...round.logs].sort((a, b) => b.day - a.day);
  return (
    <section className="card overflow-hidden">
      <h2 className="p-4 pb-2 font-semibold">السجلات</h2>
      <div className="overflow-x-auto">
        <table className="num w-full text-sm">
          <thead className="bg-surface-high text-on-surface-variant">
            <tr>
              <th className="p-2 text-start">اليوم</th><th className="p-2 text-start">نافق</th><th className="p-2 text-start">علف كجم</th><th className="p-2 text-start">مية لتر</th><th className="p-2 text-start">وزن جم</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => {
              const flagged = alertsFor(round, l.day).length > 0;
              return (
                <tr key={l.day} className={`cursor-pointer border-t border-outline-variant hover:bg-surface-mid ${flagged ? "bg-tertiary-container" : ""}`} onClick={() => { onPick(l.day); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                  <td className="p-2 font-bold">{n(l.day)} {flagged && "⚠"}</td>
                  <td className="p-2">{n(l.deaths)}</td>
                  <td className="p-2">{l.feedKg != null ? n(l.feedKg, 1) : "—"}</td>
                  <td className="p-2">{l.waterL != null ? n(l.waterL, 1) : "—"}</td>
                  <td className="p-2">{l.avgWeightG != null ? n(l.avgWeightG) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RoundActions({ round, onChange, onDelete }: { round: Round; onChange: (r: Round) => void; onDelete?: () => void }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | "end" | "delete">("menu");
  const [reason, setReason] = useState<"sold" | "cancelled">("sold");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [typed, setTyped] = useState("");
  const close = () => { setOpen(false); setMode("menu"); setTyped(""); };
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  const item = "flex w-full items-center gap-3 rounded-xl border border-outline-variant p-3 text-start hover:bg-surface-low";
  return (
    <>
      <button className="btn btn-ghost px-3" onClick={() => setOpen(true)} aria-label="خيارات الدورة"><Icon name="edit" size={20} /> خيارات</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={close}>
          <div role="dialog" aria-modal="true" aria-label="خيارات الدورة" onClick={(e) => e.stopPropagation()}
            className="rise w-full max-w-md space-y-4 rounded-t-2xl bg-surface p-5 md:rounded-3xl" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{mode === "end" ? "إنهاء الدورة" : mode === "delete" ? "مسح الدورة" : round.name}</h2>
              <button className="grid h-10 w-10 place-items-center rounded-lg hover:bg-surface-mid" aria-label="اقفل" onClick={close}><Icon name="close" /></button>
            </div>

            {mode === "menu" && (
              <div className="space-y-2">
                {!round.endedOn && (
                  <>
                    <button className={item} onClick={() => { setReason("sold"); setMode("end"); }}>
                      <span className="chip-icon chip-icon-green"><Icon name="check_circle" size={22} /></span>
                      <span><b className="block">خلّص الدورة</b><span className="text-sm text-on-surface-variant">اتباعت أو خلصت. الأرقام بتفضل في التقرير.</span></span>
                    </button>
                    <button className={item} onClick={() => { setReason("cancelled"); setMode("end"); }}>
                      <span className="chip-icon"><Icon name="close" size={22} /></span>
                      <span><b className="block">ألغِ الدورة</b><span className="text-sm text-on-surface-variant">وقفتها بدري (مرض، ظروف). الأرقام بتفضل محفوظة.</span></span>
                    </button>
                  </>
                )}
                {round.endedOn && (
                  <button className={item} onClick={() => { onChange({ ...round, endedOn: undefined, endReason: undefined, endNote: undefined }); close(); }}>
                    <span className="chip-icon chip-icon-green"><Icon name="history" size={22} /></span>
                    <span><b className="block">رجّع الدورة شغالة</b><span className="text-sm text-on-surface-variant">لو خلّصتها بالغلط.</span></span>
                  </button>
                )}
                {onDelete ? (
                  <button className={`${item} border-error/30`} onClick={() => setMode("delete")}>
                    <span className="chip-icon chip-icon-red bg-error-container"><Icon name="delete" size={22} /></span>
                    <span><b className="block text-error">امسح الدورة نهائياً</b><span className="text-sm text-on-surface-variant">الدورة وكل سجلاتها وحساباتها. مش هتقدر ترجّعها.</span></span>
                  </button>
                ) : <p className="text-sm text-on-surface-variant">المسح لصاحب المزرعة بس.</p>}
              </div>
            )}

            {mode === "end" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button className="chip" aria-pressed={reason === "sold"} onClick={() => setReason("sold")}>خلصت واتباعت</button>
                  <button className="chip" aria-pressed={reason === "cancelled"} onClick={() => setReason("cancelled")}>اتلغت</button>
                </div>
                <div><label className="label" htmlFor="ed">التاريخ</label><input id="ed" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                <div><label className="label" htmlFor="en">ملاحظة (اختياري)</label><input id="en" className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder={reason === "sold" ? "مثلاً: اتباعت لتاجر بـ 63 ج" : "مثلاً: نيوكاسل، اتعدمت"} /></div>
                <p className="text-sm text-on-surface-variant">التنبيهات والخطة اليومية هيوقفوا للدورة دي، وتقدر ترجّعها في أي وقت.</p>
                <div className="flex gap-2">
                  <button className="btn btn-primary flex-1" onClick={() => { onChange({ ...round, endedOn: date, endReason: reason, endNote: note.trim() || undefined }); close(); }}>{reason === "sold" ? "خلّص الدورة" : "ألغِ الدورة"}</button>
                  <button className="btn btn-ghost" onClick={() => setMode("menu")}>رجوع</button>
                </div>
              </div>
            )}

            {mode === "delete" && onDelete && (
              <div className="space-y-3">
                <p className="banner banner-error">هتتمسح &quot;{round.name}&quot; وكل السجلات والحسابات والعلاج بتاعها، ومش هتقدر ترجّعها. لو عايز تحتفظ بالأرقام استخدم &quot;خلّص الدورة&quot; بدل المسح.</p>
                <div>
                  <label className="label" htmlFor="dt">اكتب كلمة <b>امسح</b> عشان تأكد</label>
                  <input id="dt" className="field" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-danger flex-1" disabled={typed.trim() !== "امسح"} onClick={() => { close(); onDelete(); }}>امسحها نهائياً</button>
                  <button className="btn btn-ghost" onClick={() => setMode("menu")}>رجوع</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
                              }
