"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, type Member } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useRounds } from "@/lib/store";
import { Icon } from "@/components/Icons";
import { enablePush, disablePush, pushState, pushConfigured } from "@/lib/notify-client";

export default function FarmPage() {
  const a = useAuth();
  const router = useRouter();
  const { sync } = useRounds();
  const [members, setMembers] = useState<Member[]>([]);
  const [copied, setCopied] = useState(false);
  const [myName, setMyName] = useState("");
  const f = a.current?.farm;

  const load = useCallback(async () => {
    if (!supabase || !f) return;
    const { data } = await supabase.from("members").select("user_id, role, can_money, name, phone, alerts").eq("farm_id", f.id);
    setMembers((data ?? []) as Member[]);
  }, [f]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setMyName(a.current?.name ?? ""); }, [a.current?.name]);

  if (!a.cloud || a.status !== "signedIn") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="text-[28px] font-semibold">مزرعتي</h1>
        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2 font-semibold"><Icon name="cloud_off" /> دورتك محفوظة على الموبايل ده بس</div>
          <p className="text-on-surface-variant">اعمل حساب عشان دورتك تتحفظ أونلاين، وتفتحها من أي موبايل، وتضيف عمالك.</p>
          {a.cloud ? <Link href="/login" className="btn btn-primary w-full">اعمل حساب</Link> : <p className="text-sm text-on-surface-variant">الحسابات هتشتغل قريب.</p>}
        </div>
      </div>
    );
  }
  if (!f) return <div className="h-[40vh]" aria-busy="true" />;

  const share = `انضم لمزرعة "${f.name}" على عنبر:\n1. افتح ${location.origin}/login?join=1\n2. ادخل بحسابك\n3. اكتب الكود: ${f.invite_code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(f.invite_code); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
  const newCode = async () => { if (!supabase) return; await supabase.rpc("new_invite_code", { f: f.id }); await a.refresh(); };
  const setMoney = async (m: Member, v: boolean) => {
    if (!supabase) return;
    setMembers((x) => x.map((y) => (y.user_id === m.user_id ? { ...y, can_money: v } : y)));
    await supabase.from("members").update({ can_money: v }).eq("farm_id", f.id).eq("user_id", m.user_id);
  };
  const kick = async (m: Member) => {
    if (!supabase || !confirm(`تشيل ${m.name || "العامل ده"} من المزرعة؟`)) return;
    await supabase.from("members").delete().eq("farm_id", f.id).eq("user_id", m.user_id);
    load();
  };
  const saveName = async () => { if (!supabase) return; await supabase.rpc("set_my_name", { f: f.id, member_name: myName }); await a.refresh(); load(); };
  const leave = async () => {
    if (!supabase || !a.userId || !confirm("تخرج من المزرعة دي؟ مش هتشوف دوراتها تاني إلا لو انضميت بالكود.")) return;
    await supabase.from("members").delete().eq("farm_id", f.id).eq("user_id", a.userId);
    await a.refresh();
    router.replace("/start");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold">{f.name}</h1>
        <p className="text-on-surface-variant">{[f.area, f.gov].filter(Boolean).join("، ")}{a.isOwner ? " · انت صاحب المزرعة" : " · انت عامل في المزرعة"}</p>
        <p className="mt-1 flex items-center gap-1 text-sm text-on-surface-variant">
          <Icon name={sync === "offline" ? "cloud_off" : sync === "saving" ? "sync" : "cloud_done"} size={18} />
          {sync === "offline" ? "النت مقطوع. التسجيلات محفوظة على الموبايل وهتترفع لما يرجع." : sync === "saving" ? "بنحفظ…" : "كل حاجة محفوظة أونلاين"}
        </p>
      </div>

      {a.memberships.length > 1 && (
        <section className="card space-y-2 p-4">
          <h2 className="font-semibold">مزارعك</h2>
          <div className="flex flex-wrap gap-2">
            {a.memberships.map((m) => <button key={m.farm.id} className="chip" aria-pressed={m.farm.id === f.id} onClick={() => a.switchFarm(m.farm.id)}>{m.farm.name}</button>)}
          </div>
        </section>
      )}

      {a.isOwner && (
        <section className="card space-y-3 p-4">
          <h2 className="flex items-center gap-2 font-semibold"><Icon name="key" /> كود المزرعة</h2>
          <p className="text-sm text-on-surface-variant">العامل يدخل بحسابه ويكتب الكود ده، فيقدر يسجل في الدورات.</p>
          <div className="flex items-center gap-2">
            <div className="num flex-1 rounded-2xl bg-surface-high p-3 text-center text-3xl font-bold tracking-[0.3em]" dir="ltr">{f.invite_code}</div>
            <button className="btn btn-ghost" onClick={copy} aria-label="انسخ"><Icon name={copied ? "check" : "content_copy"} /></button>
          </div>
          <a className="btn btn-wa w-full" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer"><Icon name="share" /> ابعت الكود على واتساب</a>
          <button className="btn btn-text w-full text-sm" onClick={newCode}>اعمل كود جديد (القديم يبطل)</button>
        </section>
      )}

      <section className="card overflow-hidden">
        <h2 className="flex items-center gap-2 p-4 pb-2 font-semibold"><Icon name="group" /> الناس في المزرعة</h2>
        <ul>
          {members.map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-center gap-3 border-t border-outline-variant px-4 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container"><Icon name="person" size={20} /></span>
              <div className="flex-1">
                <div className="font-bold">{m.name || "من غير اسم"}{m.user_id === a.userId ? " (انت)" : ""}</div>
                <div className="text-xs text-on-surface-variant">{m.role === "owner" ? "صاحب المزرعة" : m.can_money ? "عامل · بيشوف الحسابات" : "عامل"}</div>
              </div>
              {a.isOwner && m.role !== "owner" && (
                <>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5 accent-primary" checked={m.can_money} onChange={(e) => setMoney(m, e.target.checked)} /> يشوف الحسابات
                  </label>
                  <button className="btn-text p-2 text-error" aria-label="شيله" onClick={() => kick(m)}><Icon name="delete" size={20} /></button>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <Alerts farmId={f.id} me={members.find((m) => m.user_id === a.userId) as any} onSaved={load} />

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">حسابك</h2>
        <p className="text-sm text-on-surface-variant" dir="ltr">{a.email}</p>
        <div className="flex gap-2">
          <input className="field flex-1" value={myName} onChange={(e) => setMyName(e.target.value)} aria-label="اسمك" placeholder="اسمك" />
          <button className="btn btn-ghost" onClick={saveName}>احفظ</button>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button className="btn btn-outlined" onClick={async () => { await a.signOut(); router.replace("/welcome"); }}><Icon name="logout" size={20} /> اخرج</button>
          {!a.isOwner && <button className="btn btn-text text-error" onClick={leave}>اخرج من المزرعة</button>}
          <Link href="/start?new=1" className="btn btn-text">مزرعة تانية</Link>
        </div>
      </section>
    </div>
  );
}

function Alerts({ farmId, me, onSaved }: { farmId: string; me?: { phone?: string | null; alerts?: boolean }; onSaved: () => void }) {
  const [push, setPush] = useState<"unsupported" | "off" | "on" | "blocked" | "loading">("loading");
  const [phone, setPhone] = useState("");
  const [on, setOn] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { pushState().then(setPush); }, []);
  useEffect(() => { setPhone(me?.phone ?? ""); setOn(me?.alerts !== false); }, [me?.phone, me?.alerts]);
  const togglePush = async () => {
    setMsg(null);
    if (push === "on") { await disablePush(); setPush("off"); return; }
    const e = await enablePush();
    setMsg(e);
    setPush(await pushState());
  };
  const save = async () => {
    if (!supabase) return;
    const { error } = await supabase.rpc("set_my_alerts", { f: farmId, member_phone: phone, on_off: on });
    setMsg(error ? "ما اتحفظش. جرب تاني." : "اتحفظ.");
    onSaved();
  };
  return (
    <section className="card space-y-3 p-4">
      <h2 className="flex items-center gap-2 font-semibold"><Icon name="warning" /> التنبيهات</h2>
      <p className="text-sm text-on-surface-variant">لما حد في المزرعة يسجّل نفوق عالي هيوصلك تنبيه، وكل يوم المغرب تفكير لو حاجة ما اتسجلتش أو فيه تحصين بكرة.</p>
      <label className="flex items-center gap-3">
        <input type="checkbox" className="h-5 w-5 accent-primary" checked={on} onChange={(e) => setOn(e.target.checked)} /> عايز تنبيهات من المزرعة دي
      </label>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-3">
        <span className="text-sm">
          <b className="block">إشعارات على الموبايل ده</b>
          <span className="text-on-surface-variant">{push === "on" ? "شغالة" : push === "blocked" ? "مقفولة من المتصفح" : push === "unsupported" ? "المتصفح ده ما بيدعمهاش" : !pushConfigured() ? "لسه مش متفعّلة في الموقع" : "مقفولة"}</span>
        </span>
        {push !== "unsupported" && pushConfigured() && <button className={`btn ${push === "on" ? "btn-ghost" : "btn-primary"} px-4`} onClick={togglePush} disabled={push === "loading" || push === "blocked"}>{push === "on" ? "اقفلها" : "شغّلها"}</button>}
      </div>
      <div>
        <label className="label" htmlFor="ph">رقم واتساب للتنبيهات</label>
        <div className="flex gap-2">
          <input id="ph" dir="ltr" inputMode="tel" className="field num flex-1" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01012345678" />
          <button className="btn btn-ghost" onClick={save}>احفظ</button>
        </div>
        <p className="mt-1 text-xs text-on-surface-variant">الرسايل على واتساب بتشتغل لما ربط واتساب يتفعّل في الموقع.</p>
      </div>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </section>
  );
}
