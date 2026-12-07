"use client";

// علامة إن المستخدم سجّل يوم في دورته (مسجل أو ضيف).
// بتستخدمها شاشة "احفظ دورتك" عشان تظهر بعد أول تسجيل بس، من غير ما تلمس حفظ التسجيل نفسه.
export const LOG_SAVED_KEY = "anbar.logSaved.v1";

export function markLogSaved() {
  try {
    localStorage.setItem(LOG_SAVED_KEY, "1");
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent("anbar:log-saved"));
  } catch {}
}
