// الطقس من Open-Meteo (مجاني ومن غير مفتاح). إحداثيات عواصم المحافظات تقريبياً.
import type { Weather } from "./plan.ts";

export const GOV_COORDS: Record<string, [number, number]> = {
  "الشرقية": [30.59, 31.50], "الدقهلية": [31.04, 31.38], "القليوبية": [30.46, 31.18], "المنوفية": [30.55, 31.01],
  "الغربية": [30.79, 31.00], "كفر الشيخ": [31.11, 30.94], "البحيرة": [31.03, 30.47], "دمياط": [31.42, 31.81],
  "الإسماعيلية": [30.60, 32.27], "الجيزة": [30.01, 31.21], "الفيوم": [29.31, 30.84], "بني سويف": [29.07, 31.10],
  "المنيا": [28.11, 30.74], "أسيوط": [27.18, 31.18], "سوهاج": [26.56, 31.69], "قنا": [26.16, 32.73],
  "الأقصر": [25.69, 32.64], "أسوان": [24.09, 32.90], "القاهرة": [30.04, 31.24], "الإسكندرية": [31.20, 29.92],
  "مطروح": [31.35, 27.24], "السويس": [29.97, 32.53], "بورسعيد": [31.26, 32.30], "شمال سيناء": [31.13, 33.80],
  "جنوب سيناء": [28.24, 33.62], "البحر الأحمر": [27.26, 33.81], "الوادي الجديد": [25.44, 30.55],
};

export function weatherUrl(gov: string): string | null {
  const c = GOV_COORDS[gov];
  if (!c) return null;
  return `https://api.open-meteo.com/v1/forecast?latitude=${c[0]}&longitude=${c[1]}&daily=temperature_2m_max,temperature_2m_min&current=relative_humidity_2m,temperature_2m&timezone=Africa%2FCairo&forecast_days=2`;
}

export function parseWeather(j: any, gov: string): Weather | null {
  const mx = j?.daily?.temperature_2m_max, mn = j?.daily?.temperature_2m_min;
  if (!Array.isArray(mx) || typeof mx[0] !== "number" || !Array.isArray(mn)) return null;
  return {
    tMax: Math.round(mx[0]), tMin: Math.round(mn[0]),
    tMaxTomorrow: typeof mx[1] === "number" ? Math.round(mx[1]) : undefined,
    humidity: Math.round(j?.current?.relative_humidity_2m ?? 0),
    place: gov,
  };
}
