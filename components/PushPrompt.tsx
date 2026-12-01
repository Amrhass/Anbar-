"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { enablePush, pushConfigured, pushState, pushSupported } from "@/lib/notify-client";

const DONE_KEY = "anbar.pushPrompt.done";
const EVT = "anbar:rounds";

/** مرة واحدة بس: بعد أول دورة اتضافت، اشرح فايدة الإشعارات واطلب الإذن */
export function PushPrompt() {
  const { status, current } = useAuth();
  const farm = status === "signedIn" && current ? current.farm.id : null;
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!farm || !pushSupported() || !pushConfigured()) { setShow(false); return; }
    let dead = false;
    const check = async () => {
      try {
        if (localStorage.getItem(DONE_KEY)) return;
        if (Notification.permission !== "default") return;
        const cached = JSON.parse(localStorage.getItem(`anbar.cache.${farm}`) || "[]");
        if (!Array.isArray(cached) || cached.length < 1) return;
        if ((await pushState()) !== "off") return;
        if (!dead) setShow(true);
      } catch {}
    };
    check();
    window.addEventListener(EVT, check);
    return () => { dead = true; window.removeEventListener(EVT, check); };
  }, [farm]);

  if (!show) return null;
  const close = () => { try { localStorage.setItem(DONE_KEY, "1"); } catch {} setShow(false); };
  const allow = async () => {
    setBusy(true);
    const err = await enablePush();
    setBusy(false);
    if (err) { setMsg(err); try { localStorage.setItem(DONE_KEY, "1"); } catch {} return; }
    close();
  };

  return (
    <div role="dialog" aria-label="تفعيل الإشعارات" dir="rtl" className="no-print fixed inset-x-3 bottom-[88px] z-40 mx-auto max-w-md rounded-2xl border border-outline-variant bg-surface p-4 shadow-lg md:bottom-8">
      <p className="font-semibold">فعّل الإشعارات 🔔</p>
      <p className="mt-1 text-sm">هننبهك بمواعيد التحصين وأي حاجة مهمة في دورتك، من غير ما تفتكر بنفسك.</p>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
      <div className="mt-3 flex gap-2">
        {!msg && <button className="btn btn-primary" disabled={busy} onClick={allow}>فعّل الإشعارات</button>}
        <button className="btn btn-ghost" onClick={close}>{msg ? "تمام" : "مش دلوقتي"}</button>
      </div>
    </div>
  );
}
