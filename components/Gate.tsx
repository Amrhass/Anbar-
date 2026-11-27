"use client";
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

// صفحات محتاجة حساب (أو "كمّل من غير حساب")
const PRIVATE = ["/round"];

export function Gate({ children }: { children: ReactNode }) {
  const a = useAuth();
  const path = usePathname();
  const router = useRouter();
  const isPrivate = PRIVATE.some((p) => (p === "/" ? path === "/" : path.startsWith(p)));

  let to: string | null = null;
  if (a.cloud && a.status === "signedOut" && !a.guest && isPrivate) to = "/welcome";
  // المزرعة لازمة لصفحات الدورة بس، مش للمقالات والأدوات والأدمن
  else if (a.status === "signedIn" && a.farmsLoaded && !a.current && (isPrivate || path === "/")) to = "/start";

  useEffect(() => { if (to) router.replace(to); }, [to, router]);

  if (a.status === "loading" && isPrivate) return <div className="h-[60vh]" aria-busy="true" />;
  if (to) return <div className="h-[60vh]" aria-busy="true" />;
  return <>{children}</>;
}
