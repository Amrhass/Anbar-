"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { GOVS } from "@/lib/vets";
import { localRounds, uploadRounds, clearLocalRounds } from "@/lib/store";
import { Icon } from "@/components/Icons";

function Steps({ at }: { at: number }) {
  const s = ["حسابك", "مزرعتك", "أول دورة"];
  return (
    <ol className="flex items-center gap-2" aria-label="الخطوات">
      {s.map((t, i) => (
        <li key={t} className="flex flex-1 items-center gap-2">
          <span className={`num flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${i < at ? "bg-primary text-on-primary" : i === at ? "bg-primary-container text-on-primary-container" : "bg-surface-high text-on-surface-variant"}`}>
            {i < at ? <Icon name="check" size={18} /> : (i + 1).toLocaleString("ar-EG-u-nu-latn")}
          </span>
          <span className={`text-sm ${i === at ? "font-semibold" : "text-on-surface-variant"}`}>{t}</span>
          {i < s.length - 1 && <span className="h-px flex-1 bg-outline-variant" />}
        </li>
      ))}
    </ol>
  );
}

function StartInner() {
  const a = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"create" | "join">(params.get("join") === "1" ? "join" : "create");
  const [done, setDone] = useState(params.get("new") !== "1");
  const [name, setName] = useState("");
  const [gov, setGov] = useState("");
  const [area, setArea] = useState("");
  const [myName, setMyName] = useState(a.displayName ?? "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [local, setLocal] = useState(0);
  const [moved, setMoved] = useState<"no" | "yes" | "fail">("no");

  const wantsJoin = params.get("join") === "1";
  useEffect(() => { if (a.cloud && a.status === "signedOut") router.replace(wantsJoin ? "/login?join=1" : "/login"); }, [a.cloud, a.status, router, wantsJoin]);
  useEffect(() => { setLocal(localRounds().length); }, []);
  useEffect(() => { if (a.displayName && !myName) setMyName(a.displayName); }, [a.displayName, myName]);

  // بعد ما المزرعة تتعمل: ارفع الدورات اللي على الموبايل
  useEffect(() => {
    if (!a.current || a.current.role !== "owner" || moved !== "no") return;
    const list = localRounds();
    if (!list.length) return;
    uploadRounds(a.current.farm.id, list).then((ok) => { if (ok) clearLocalRounds(); setMoved(ok ? "yes" : "fail"); });
  }, [a.current, moved]);

  if (a.status !== "signedIn" || !a.farmsLoaded) return <div className="h-[60vh]" aria-busy="true" />;

  if (a.current && done) {
    return (
      <div className="mx-auto max-w-md space-y-6 pt-2">
        <Steps at={2} />
        <div className="space-y-2">
          <h1 className="text-[28px] font-semibold">أهلاً في {a.current.farm.name}</h1>
          {a.current.role === "worker"
            ? <p className="text-on-surface-variant">انضميت للمزرعة. هتشوف الدورات اللي صاحب المزرعة عاملها وتسجل فيها.</p>
            : <p className="text-on-surface-variant">مزرعتك جاهزة. فاضل تسجل الدورة اللي في العنبر دلوقتي.</p>}
        </div>
        {moved === "yes" && <p className="banner banner-info"><Icon name="cloud_done" /> رفعنا الدورات اللي كانت على الموبايل ده ({local.toLocaleString("ar-EG-u-nu-latn")}) لحسابك.</p>}
        {moved === "fail" && <p className="banner banner-warn">ما قدرناش نرفع الدورات اللي على الموبايل. هتفضل عليه وهنحاول تاني.</p>}
        {a.current.role === "owner" && moved !== "yes" && (
          <Link href="/round" className="btn btn-primary w-full text-lg">سجّل أول دورة <Icon name="arrow_back" size={20} /></Link>
        )}
        <Link href="/" className={`btn w-full ${a.current.role === "owner" && moved !== "yes" ? "btn-text" : "btn-primary"}`}>روح للنهارده</Link>
        {a.current.role === "owner" && (
          <div className="card-outlined space-y-2 bg-white p-4">
            <div className="flex items-center gap-2 font-semibold"><Icon name="group" /> عندك عمال؟</div>
            <p className="text-sm text-on-surface-variant">ابعتلهم كود المزرعة <b className="num text-on-surface" dir="ltr">{a.current.farm.invite_code}</b> يدخلوا بيه من موبايلهم. تقدر تشوفه بعدين من صفحة المزرعة.</p>
          </div>
        )}
      </div>
    );
  }

  const create = async () => {
    if (!name.trim()) { setErr("اكتب اسم المزرعة."); return; }
    setBusy(true); const e = await a.createFarm({ name, gov, area, myName }); setErr(e); setBusy(false); if (!e) setDone(true);
  };
  const join = async () => {
    if (code.trim().length < 4) { setErr("اكتب الكود."); return; }
    setBusy(true); const e = await a.joinFarm(code, myName); setErr(e); setBusy(false); if (!e) setDone(true);
  };

  return (
    <div className="mx-auto max-w-md space-y-6 pt-2">
      {a.current ? <Link href="/farm" className="inline-flex items-center gap-1 text-sm text-on-surface-variant"><Icon name="arrow_forward" size={18} /> رجوع</Link> : <Steps at={1} />}
      <div className="space-y-1">
        <h1 className="text-[28px] font-semibold">{mode === "create" ? "سجّل مزرعتك" : "انضم لمزرعة"}</h1>
        <p className="text-on-surface-variant">{mode === "create" ? "المزرعة فيها دوراتك وحساباتك وعمالك." : "اكتب الكود اللي صاحب المزرعة بعتهولك."}</p>
      </div>
      <div className="flex gap-2">
        <button className="chip" aria-pressed={mode === "create"} onClick={() => { setMode("create"); setErr(null); }}>مزرعة جديدة</button>
        <button className="chip" aria-pressed={mode === "join"} onClick={() => { setMode("join"); setErr(null); }}>عندي كود</button>
      </div>
      <div className="card space-y-4 p-5">
        <div>
          <label className="label" htmlFor="mn">اسمك</label>
          <input id="mn" className="field" value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="عشان العمال يعرفوا مين سجّل" />
        </div>
        {mode === "create" ? (
          <>
            <div>
              <label className="label" htmlFor="fn">اسم المزرعة</label>
              <input id="fn" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: مزرعة الحاج محمد" />
            </div>
            <div>
              <label className="label" htmlFor="gv">المحافظة</label>
              <select id="gv" className="field" value={gov} onChange={(e) => setGov(e.target.value)}>
                <option value="">اختار</option>
                {GOVS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="ar">المركز أو القرية</label>
              <input id="ar" className="field" value={area} onChange={(e) => setArea(e.target.value)} />
            </div>
            <button className="btn btn-primary w-full" onClick={create} disabled={busy}>كمّل</button>
          </>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="cc">كود المزرعة</label>
              <input id="cc" dir="ltr" className="field num text-center text-2xl uppercase tracking-[0.3em]" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            </div>
            <button className="btn btn-primary w-full" onClick={join} disabled={busy}>انضم</button>
          </>
        )}
        {err && <p className="banner banner-error" role="alert">{err}</p>}
      </div>
      {local > 0 && mode === "create" && <p className="text-sm text-on-surface-variant">عندك {local.toLocaleString("ar-EG-u-nu-latn")} دورة على الموبايل ده، هنرفعها لمزرعتك لوحدها.</p>}
    </div>
  );
}

export default function Start() {
  return <Suspense fallback={<div className="h-[60vh]" aria-busy="true" />}><StartInner /></Suspense>;
}
