"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { waLink, VET_WHATSAPP } from "@/lib/config";
import { GOVS, vetsFor } from "@/lib/vets";
import { Icon } from "@/components/Icons";
import { loadCase, useRounds } from "@/lib/store";
import { useCurrentRound } from "@/lib/current";
import { ar, computeStats, roundDay } from "@/lib/broiler";

export default function VetPage() {
  const { rounds, ready } = useRounds();
  const [name, setName] = useState("");
  const [gov, setGov] = useState("");
  const [area, setArea] = useState("");
  const [problem, setProblem] = useState("");
  const [lastCase, setLastCase] = useState<string | null>(null);
  const [useCase, setUseCase] = useState(true);
  const [useRound, setUseRound] = useState(true);
  const [vetId, setVetId] = useState("team");
  const matches = vetsFor(gov, area);
  const vet = matches.find((m) => m.vet.id === vetId)?.vet;
  const phone = vet?.phone ?? VET_WHATSAPP;

  useEffect(() => {
    const c = loadCase();
    if (c && Date.now() - c.at < 2 * 86400000) setLastCase(c.summary);
  }, []);

  const { round: cur } = useCurrentRound(rounds);
  const round = ready ? cur : undefined;
  const roundLine = useMemo(() => {
    if (!round) return "";
    const s = computeStats(round);
    const d = roundDay(round.startDate);
    const recent = [...round.logs].sort((a, b) => b.day - a.day).slice(0, 3).map((l) => `يوم ${l.day}: ${l.deaths} نافق`).join("، ");
    return ar(`الدورة: ${round.chicks} كتكوت، العمر ${d} يوم، الحي ${s.alive}، النفوق الكلي ${s.mortalityPct.toFixed(1)}%${recent ? `\nآخر أيام: ${recent}` : ""}`);
  }, [round]);

  const message = [
    `السلام عليكم يا ${vet ? vet.name : "دكتور"}، عندي استشارة من عنبر`,
    name && `الاسم: ${name}`,
    gov && `المكان: ${gov}${area.trim() ? `، ${area.trim()}` : ""}`,
    useRound && roundLine,
    useCase && lastCase,
    problem && `المشكلة: ${problem}`,
  ].filter(Boolean).join("\n");

  const ok = problem.trim().length > 0 || (useCase && lastCase);

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight text-on-surface">كلّم دكتور بيطري</h1>
        <p className="mt-1 text-on-surface-variant">اكتب المشكلة وهنجهّز رسالة واتساب فيها كل التفاصيل اللي الدكتور محتاجها. بعد ما تبعتها، ابعت صور أو فيديو في نفس المحادثة.</p>
      </div>

      <form className="card space-y-4 p-4" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label className="label" htmlFor="name">اسمك</label>
          <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="gov">المحافظة</label>
            <select id="gov" className="field" value={gov} onChange={(e) => { setGov(e.target.value); setVetId("team"); }}>
              <option value="">اختار</option>
              {GOVS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="area">المركز أو القرية</label>
            <input id="area" className="field" value={area} onChange={(e) => setArea(e.target.value)} placeholder="مثلاً: بلبيس" />
          </div>
        </div>

        <fieldset className="space-y-2">
          <legend className="label">هتبعت لمين؟</legend>
          {matches.map(({ vet: v, nearby }) => (
            <label key={v.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${vetId === v.id ? "border-primary bg-primary-container/40" : "border-outline-variant bg-surface"}`}>
              <input type="radio" name="vet" className="mt-1 h-5 w-5 accent-primary" checked={vetId === v.id} onChange={() => setVetId(v.id)} />
              <span className="flex-1">
                <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                  {v.name} <Icon name="check_circle" size={18} fill className="text-primary" />
                  {nearby && area.trim() && <span className="rounded-full bg-primary-container px-2 py-0.5 text-xs font-medium text-on-primary-container">في منطقتك</span>}
                </span>
                <span className="block text-sm text-on-surface-variant">{v.specialty} · خبرة {v.years} سنة{v.fieldVisits ? " · بيعمل زيارات" : ""}</span>
                <span className="block text-sm text-on-surface-variant">{v.hours}{v.fee ? ` · ${v.fee}` : ""}</span>
              </span>
            </label>
          ))}
          <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${vetId === "team" ? "border-primary bg-primary-container/40" : "border-outline-variant bg-surface"}`}>
            <input type="radio" name="vet" className="mt-1 h-5 w-5 accent-primary" checked={vetId === "team"} onChange={() => setVetId("team")} />
            <span className="flex-1">
              <span className="block font-semibold">فريق عنبر</span>
              <span className="block text-sm text-on-surface-variant">
                {gov && matches.length === 0 ? `لسه مفيش دكتور مسجّل في ${gov}. ابعت لنا وإحنا نوصّلك بأقرب دكتور.` : "بنوصّلك بالدكتور المناسب لحالتك."}
              </span>
            </span>
          </label>
        </fieldset>

        {roundLine && (
          <label className="flex items-start gap-3 rounded-xl bg-surface p-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-primary" checked={useRound} onChange={(e) => setUseRound(e.target.checked)} />
            <span><span className="block font-bold">ضيف بيانات دورتك</span><span className="block whitespace-pre-line text-sm text-on-surface-variant">{roundLine}</span></span>
          </label>
        )}
        {lastCase && (
          <label className="flex items-start gap-3 rounded-xl bg-surface p-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-primary" checked={useCase} onChange={(e) => setUseCase(e.target.checked)} />
            <span><span className="block font-bold">ضيف آخر فحص عملته</span><span className="block whitespace-pre-line text-sm text-on-surface-variant">{lastCase}</span></span>
          </label>
        )}

        <div>
          <label className="label" htmlFor="problem">المشكلة</label>
          <textarea id="problem" rows={4} className="field" value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="إيه اللي شايفه؟ من إمتى؟ إديت أدوية أو لقاحات الأيام اللي فاتت؟" />
        </div>
        {ok ? (
          <a className="btn btn-wa w-full" href={waLink(message, phone)} target="_blank" rel="noopener noreferrer">افتح واتساب وابعت</a>
        ) : (
          <button type="button" className="btn btn-wa w-full" disabled>اكتب المشكلة الأول</button>
        )}
      </form>

      <details className="card p-4">
        <summary className="cursor-pointer font-bold">شوف الرسالة اللي هتتبعت</summary>
        <pre className="mt-3 whitespace-pre-wrap font-sans text-sm text-on-surface-variant">{message}</pre>
      </details>

      <p className="text-sm text-on-surface-variant">في حالة نفوق عالي ومفاجئ أو اشتباه أنفلونزا طيور، ما تستناش الرد: اعزل العنبر وكلّم الطب البيطري في مديريتك.</p>

      <Link href="/join" className="flex items-center gap-4 rounded-3xl bg-surface-low p-4 hover:bg-surface-mid">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-tertiary-container text-on-tertiary-container"><Icon name="stethoscope" /></span>
        <span className="flex-1">
          <span className="block font-semibold">إنت دكتور بيطري؟</span>
          <span className="block text-sm text-on-surface-variant">انضم لعنبر واستقبل حالات من مربيين في منطقتك</span>
        </span>
        <Icon name="chevron_left" />
      </Link>
    </div>
  );
}
