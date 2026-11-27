"use client";
export const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));
export const n = (x: number, digits = 0) => x.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: digits });
export const egp = (x: number) => `${n(Math.round(x))} ج`;
export const toNum = (s: string) => {
  const v = Number(s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[,٬\s]/g, "").replace("٫", "."));
  return isFinite(v) ? v : NaN;
};
export const isoToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const shortDate = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });

export function Big({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "good" | "bad" }) {
  const c = tone === "good" ? "text-primary" : tone === "bad" ? "text-error" : "";
  return (
    <div className="rounded-2xl bg-surface-low p-4">
      <div className="text-sm text-on-surface-variant">{label}</div>
      <div className={`num text-2xl font-semibold ${c}`}>{value}</div>
      {sub && <div className="text-xs text-on-surface-variant">{sub}</div>}
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-outline-variant p-4 text-center text-sm text-on-surface-variant">{text}</p>;
}
