// ملف نتيجة (.ics) بمواعيد التحصين، عشان الموبايل يفكّر المربي من غير إشعارات من عندنا
import { dateForDay, type Round } from "./broiler.ts";

const pad = (x: number) => String(x).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export function vaccinesIcs(r: Round, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const events = [...r.vaccines]
    .sort((a, b) => a.day - b.day)
    .map((v) => {
      const start = dateForDay(r.startDate, v.day);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return [
        "BEGIN:VEVENT",
        `UID:${r.id}-${v.id}@anbar`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${ymd(start)}`,
        `DTEND;VALUE=DATE:${ymd(end)}`,
        `SUMMARY:${esc(`تحصين: ${v.name}`)}`,
        `DESCRIPTION:${esc(`${r.name}، يوم ${v.day}. ${v.method}${v.note ? `. ${v.note}` : ""}`)}`,
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "TRIGGER:-PT4H",
        `DESCRIPTION:${esc(`بكرة تحصين: ${v.name}`)}`,
        "END:VALARM",
        "END:VEVENT",
      ].join("\r\n");
    });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Anbar//AR", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR", ""].join("\r\n");
}
