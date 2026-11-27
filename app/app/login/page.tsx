"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { localRounds } from "@/lib/store";
import { Icon } from "@/components/Icons";
import { Mark } from "@/components/Mark";

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6C12.3 13.6 17.6 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2z" />
      <path fill="#FBBC05" d="M10.4 28.8c-.5-1.4-.8-3-.8-4.8s.3-3.3.8-4.8l-7.8-6C1 16.4 0 20.1 0 24s1 7.6 2.6 10.8l7.8-6z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function LoginInner() {
  const a = useAuth();
  const router = useRouter();
  const join = useSearchParams().get("join") === "1";
  const next = join ? "/start?join=1" : "/start";
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { if (a.status === "signedIn") router.replace(next); }, [a.status, router, next]);

  if (!a.cloud) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-semibold">الحسابات لسه مش شغالة</h1>
        <p className="text-on-surface-variant">تقدر تستخدم عنبر عادي، ودورتك بتتحفظ على الموبايل ده.</p>
        <Link href="/" className="btn btn-primary w-full">كمّل</Link>
      </div>
    );
  }

  const google = async () => { setBusy(true); setErr(await a.signInGoogle(next)); setBusy(false); };
  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr("اكتب إيميل صح."); return; }
    setBusy(true); const e = await a.sendEmailCode(email, next); setBusy(false);
    setErr(e); if (!e) setSent(true);
  };
  const verify = async () => {
    setBusy(true); const e = await a.verifyEmailCode(email, code); setBusy(false);
    setErr(e);
  };

  return (
    <div className="mx-auto max-w-md space-y-6 pt-4">
      <div className="space-y-2 text-center">
        <div className="flex justify-center"><Mark size={56} /></div>
        <h1 className="text-[28px] font-semibold">{join ? "ادخل عشان تنضم للمزرعة" : "اعمل حسابك في عنبر"}</h1>
        <p className="text-on-surface-variant">{join ? "بعد ما تدخل هتكتب الكود اللي خدته من صاحب المزرعة." : "حسابك بيحفظ دورتك أونلاين. لو الموبايل ضاع أو اتغير، دورتك موجودة."}</p>
      </div>

      <div className="card space-y-4 p-5">
        <button className="btn btn-outlined w-full bg-white" onClick={google} disabled={busy}>
          <GoogleG /> ادخل بحساب جوجل
        </button>
        <div className="flex items-center gap-3 text-xs text-on-surface-variant"><span className="h-px flex-1 bg-outline-variant" />أو بالإيميل<span className="h-px flex-1 bg-outline-variant" /></div>

        {!sent ? (
          <>
            <div>
              <label className="label" htmlFor="em">الإيميل</label>
              <input id="em" type="email" dir="ltr" autoComplete="email" inputMode="email" className="field text-left" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" />
            </div>
            <button className="btn btn-primary w-full" onClick={send} disabled={busy || !email.trim()}>
              <Icon name="mail" size={20} /> ابعتلي كود
            </button>
          </>
        ) : (
          <>
            <p className="text-sm">بعتنالك إيميل على <b dir="ltr">{email}</b>. افتحه من نفس الموبايل ودوس على الرابط اللي فيه، أو لو فيه كود من 6 أرقام اكتبه هنا. لو مش لاقيه بص في الـ Spam.</p>
            <div>
              <label className="label" htmlFor="cd">الكود</label>
              <input id="cd" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={8} className="field num text-center text-2xl tracking-[0.4em]" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </div>
            <button className="btn btn-primary w-full" onClick={verify} disabled={busy || code.length < 6}>ادخل</button>
            <button className="btn btn-text w-full" onClick={() => { setSent(false); setCode(""); }}>غيّر الإيميل أو ابعت تاني</button>
          </>
        )}
        {err && <p className="banner banner-error" role="alert">{err}</p>}
      </div>
      {!join && (
        <button className="btn btn-text w-full" onClick={() => { a.continueAsGuest(); router.replace(localRounds().length ? "/" : "/round?new=1"); }}>
          كمّل من غير تسجيل (البيانات على الموبايل ده بس)
        </button>
      )}
      <p className="text-center text-xs text-on-surface-variant">مش هنبعتلك إعلانات، ومش هنشارك بياناتك مع حد. <Link href="/privacy" className="underline">الخصوصية</Link> · <Link href="/terms" className="underline">الشروط</Link></p>
    </div>
  );
}

export default function Login() {
  return <Suspense fallback={<div className="h-[60vh]" aria-busy="true" />}><LoginInner /></Suspense>;
}
