"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icons";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/posts-client";

/** صفحات الأدمن: لازم حساب أدمن */
export function AdminGate({ children }: { children: ReactNode }) {
  const a = useAuth();
  const admin = useIsAdmin();
  const box = (title: string, text: string, action?: ReactNode) => (
    <div className="mx-auto max-w-md space-y-3 py-10 text-center">
      <Icon name="lock" size={36} className="text-on-surface-variant" />
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="text-on-surface-variant">{text}</p>
      {action}
    </div>
  );
  if (!a.cloud) return box("محتاجة الحسابات تشتغل", "شغّل Supabase الأول (الخطوات في الـ README)، وبعدين ارجع هنا.");
  if (admin === null) return <div className="h-[40vh]" aria-busy="true" />;
  if (!admin) return box("الصفحة دي للأدمن بس", a.status === "signedIn" ? "حسابك مش أدمن. صاحب الموقع يضيفك من Supabase." : "ادخل بحساب الأدمن الأول.", a.status !== "signedIn" ? <Link href="/login" className="btn btn-primary">ادخل</Link> : undefined);
  return <>{children}</>;
}
