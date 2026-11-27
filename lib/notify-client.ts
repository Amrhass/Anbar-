"use client";
import { alertsFor, type Round } from "./broiler";
import { supabase } from "./supabase";

export interface AlertEvent { round: Round; day: number; lines: string[] }

/** بعد أي تسجيل: لو فيه خطر، بلّغ الشاشة، وبلّغ باقي المزرعة (السيرفر هو اللي يقرر) */
export function afterLogSaved(round: Round, day: number) {
  const lines = alertsFor(round, day).filter((a) => a.level === "danger").map((a) => a.text);
  if (!lines.length) return;
  try { window.dispatchEvent(new CustomEvent<AlertEvent>("anbar:alert", { detail: { round, day, lines } })); } catch {}
  if (!supabase) return;
  // استنى ثانيتين عشان الدورة تكون اترفعت
  setTimeout(async () => {
    const { data } = await supabase!.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ roundId: round.id, day }) }).catch(() => {});
  }, 2500);
}

export function alertWhatsAppText(e: AlertEvent): string {
  return [`⚠ ${e.round.name} · يوم ${e.day}`, ...e.lines, "", "من عنبر"].join("\n");
}

const b64ToBytes = (s: string) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const pushConfigured = () => !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export async function pushState(): Promise<"unsupported" | "off" | "on" | "blocked"> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    return sub ? "on" : "off";
  } catch {
    return "unsupported";
  }
}

/** شغّل الإشعارات على الموبايل ده */
export async function enablePush(): Promise<string | null> {
  if (!pushSupported()) return "الموبايل ده أو المتصفح ما بيدعمش الإشعارات. على الآيفون لازم تضيف عنبر للشاشة الرئيسية الأول.";
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key || !supabase) return "الإشعارات لسه مش متفعّلة في الموقع.";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return "ما سمحتش بالإشعارات. تقدر تسمح بيها من إعدادات المتصفح.";
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }));
  const j = sub.toJSON();
  const { error } = await supabase.from("push_subs").upsert({ endpoint: j.endpoint, keys: j.keys });
  return error ? "ما قدرناش نسجّل الموبايل. جرب تاني." : null;
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await supabase?.from("push_subs").delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe();
  }
}
