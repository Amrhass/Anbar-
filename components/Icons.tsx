import codepoints from "@/lib/icon-codepoints.json";

export type IconName = keyof typeof codepoints;

/** أيقونة Material Symbols Rounded. size بالبكسل */
export function Icon({ name, size = 24, fill, className = "" }: { name: IconName; size?: number; fill?: boolean; className?: string }) {
  return (
    <span aria-hidden className={`icon ${fill ? "icon-fill" : ""} ${className}`} style={{ fontSize: size, width: size, height: size }}>
      {String.fromCodePoint(codepoints[name])}
    </span>
  );
}

// أسماء قديمة مستخدمة في الصفحات
type P = { className?: string };
const sz = (c?: string) => (c?.match(/h-(\d+)/) ? Number(c.match(/h-(\d+)/)![1]) * 4 : 24);
const mk = (name: IconName) => function Named({ className }: P) { return <Icon name={name} size={sz(className)} className={className?.replace(/\b[hw]-\d+\b/g, "") ?? ""} />; };
export const IconHome = mk("home");
export const IconCalendar = mk("calendar_month");
export const IconStethoscope = mk("stethoscope");
export const IconCamera = mk("photo_camera");
export const IconChat = mk("chat");
export const IconAlert = mk("warning");
export const IconCheck = mk("check");
export const IconSyringe = mk("vaccines");
