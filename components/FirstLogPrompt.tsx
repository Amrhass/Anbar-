"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Icon } from "./Icons";

const DONE = "anbar.savePrompt.done";

/**
 * بعد أول تسجيل يومي للضيف: لحظة الحساب.
 * التسجيل نفسه بيتم الأول وبشكل مستقل (البيانات محفوظة على الموبايل)،
 * والشاشة دي مجرد عرض، ومتقدرش تمنع الحفظ أو تطلب إذن إشعارات.
 */
export function FirstLogPrompt() {
  const a = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => {
      if (!a.cloud || a.status === "signedIn") return;
      try {
        if (localStorage.getItem(DONE)) return;
      } catch {}
      setOpen(true);
    };
    window.addEventListener("anbar:log-saved", on);
    return () => window.removeEventListener("anbar:log-saved", on);
  }, [a.cloud, a.status]);

  const close = () => {
    try {
      localStorage.setItem(DONE, "1");
    } catch {}
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" role="dialog" aria-modal="true" aria-labelledby="save-title" onClick={close}>
      <div
        className="rise w-full max-w-md space-y-4 rounded-t-2xl bg-surface p-5 md:rounded-3xl"
        style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <Icon name="cloud_off" className="mt-0.5 shrink-0 text-primary" />
          <div className="flex-1">
            <h2 id="save-title" className="text-lg font-bold">سجّلت أول يوم ✓</h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              الدورة دي محفوظة على الموبايل ده بس. لو مسحت بيانات المتصفح أو غيّرت الموبايل، الأرقام تروح.
            </p>
          </div>
          <button onClick={close} aria-label="إغلاق" className="btn btn-text p-1">
            <Icon name="close" size={20} />
          </button>
        </div>

        <ul className="space-y-2 rounded-xl border border-outline-variant bg-surface p-3 text-sm">
          <li className="flex gap-2"><Icon name="check_circle" size={18} className="mt-0.5 shrink-0 text-primary" />دورتك تتحفظ أونلاين وتفتحها من أي موبايل</li>
          <li className="flex gap-2"><Icon name="check_circle" size={18} className="mt-0.5 shrink-0 text-primary" />تنبيه على الموبايل لما النفوق يزيد، ولما يحين التحصين</li>
        </ul>

        <div className="space-y-2">
          <Link href="/login" className="btn btn-primary w-full">احفظ دورتك بحساب</Link>
          <button onClick={close} className="btn btn-ghost w-full">مش دلوقتي</button>
        </div>
        <p className="text-center text-xs text-on-surface-variant">مجاني · بجوجل أو بالإيميل · دورتك اللي على الموبايل بتتنقل معاك</p>
      </div>
    </div>
  );
}
