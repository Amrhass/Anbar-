"use client";
import Link from "next/link";
import { AdminGate } from "@/components/AdminGate";
import { Icon, type IconName } from "@/components/Icons";

const ITEMS: { href: string; t: string; d: string; icon: IconName }[] = [
  { href: "/admin/blog", t: "المقالات", d: "اكتب ملخصات الأبحاث وانشرها.", icon: "menu_book" },
  { href: "/admin/programs", t: "برامج التحصين", d: "ضيف برنامج يظهر لكل المربيين يختاروا منه.", icon: "vaccines" },
  { href: "/admin/announce", t: "إشعار للمشتركين", d: "ابعت إعلان لكل اللي مفعّلين الإشعارات.", icon: "notifications" },
];

export default function Admin() {
  return (
    <AdminGate>
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-[26px] font-bold">لوحة الأدمن</h1>
        <ul className="card divide-y divide-outline-variant overflow-hidden">
          {ITEMS.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-low">
                <span className="chip-icon chip-icon-green"><Icon name={i.icon} size={22} /></span>
                <span className="flex-1"><span className="block font-semibold">{i.t}</span><span className="block text-sm text-on-surface-variant">{i.d}</span></span>
                <Icon name="chevron_left" className="text-on-surface-variant" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AdminGate>
  );
}
