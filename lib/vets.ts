// دليل الأطباء البيطريين المعتمدين في عنبر.
// بعد ما الدكتور يقدّم من صفحة "انضم كطبيب" وتتأكد من قيده في النقابة، ضيفه هنا واعمل deploy.

export const GOVS = ["الشرقية", "الدقهلية", "القليوبية", "المنوفية", "الغربية", "كفر الشيخ", "البحيرة", "دمياط", "الإسماعيلية", "الجيزة", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان", "القاهرة", "الإسكندرية", "مطروح", "السويس", "بورسعيد", "شمال سيناء", "جنوب سيناء", "البحر الأحمر", "الوادي الجديد"];

export interface Vet {
  id: string;
  name: string;
  phone: string; // واتساب بالصيغة الدولية بدون + (2010xxxxxxxx)
  coverage: { gov: string; areas: string[] }[]; // المحافظات، وجوه كل محافظة المراكز أو المدن (فاضية = المحافظة كلها)
  specialty: string; // مثلاً: دواجن تسمين
  years: number;
  fieldVisits: boolean; // بيعمل زيارات للمزرعة؟
  hours: string; // مواعيد الرد
  fee?: string; // سعر الاستشارة لو حابب يكتبه
}

export const VETS: Vet[] = [
  // مثال (شيل // من قدام السطور عشان تفعّله):
  // { id: "v1", name: "د. ...", phone: "2010...", coverage: [{ gov: "الشرقية", areas: ["بلبيس", "الزقازيق"] }, { gov: "القليوبية", areas: [] }], specialty: "دواجن تسمين", years: 8, fieldVisits: true, hours: "9 الصبح – 9 بالليل" },
];

// بنقارن أسماء المناطق من غير همزات وتاء مربوطة ومسافات، عشان "بلبيس" و"مركز بلبيس" يتطابقوا
export function norm(s: string): string {
  return s.trim().replace(/^(مركز|مدينة|قرية)\s+/, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ");
}

export interface VetMatch { vet: Vet; nearby: boolean }

/** الدكاترة اللي بيغطوا المحافظة، واللي بيغطوا منطقة المربي بالظبط (أو المحافظة كلها) بيظهروا الأول */
export function vetsFor(gov: string, area = "", list: Vet[] = VETS): VetMatch[] {
  if (!gov) return [];
  const a = norm(area);
  return list
    .map((vet) => {
      const c = vet.coverage.find((x) => x.gov === gov);
      if (!c) return null;
      const nearby = c.areas.length === 0 || (!!a && c.areas.some((x) => norm(x) === a || (a.length >= 3 && norm(x).length >= 3 && (norm(x).includes(a) || a.includes(norm(x))))));
      return { vet, nearby };
    })
    .filter((m): m is VetMatch => m !== null)
    .sort((x, y) => Number(y.nearby) - Number(x.nearby));
}
