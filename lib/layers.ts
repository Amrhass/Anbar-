// الدجاج البياض: معايير Hy-Line Brown (International Standards) — منتصف المدى في كل أسبوع.
// المصدر: hyline.com/filesimages/Hy-Line-Products/Hy-Line-Product-PDFs/Brown/BRN STD ENG.pdf
// التربية: وزن الجسم (جم) والعلف (جم/طائر/يوم) للأسابيع 1-17.
const REAR: [number, number, number][] = [
  [1, 71, 16.5], [2, 123, 18.5], [3, 192, 22], [4, 274, 27], [5, 367, 32], [6, 469, 38.5], [7, 577, 44.5], [8, 687, 50],
  [9, 794, 55], [10, 896, 59], [11, 991, 63], [12, 1076, 65.5], [13, 1152, 68], [14, 1220, 70.5], [15, 1282, 72.5], [16, 1340, 75.5], [17, 1396, 79.5],
];
// الإنتاج: [أسبوع، إنتاج يومي %، وزن البيضة جم، علف جم/طائر/يوم، وزن الجسم جم]
const PROD: [number, number, number, number, number][] = [
  [18, 6.9, 44.2, 83.5, 1452], [19, 24.6, 46.6, 89, 1509], [20, 53.8, 49.1, 94.5, 1568], [21, 77.8, 50.7, 99.5, 1627],
  [22, 89.1, 52.2, 104.5, 1685], [23, 93, 53.5, 108, 1740], [24, 94.7, 54.8, 110.5, 1789], [25, 95.8, 55.9, 112, 1830],
  [26, 96.1, 56.9, 113, 1862], [28, 96, 58.6, 114, 1900], [30, 95.8, 59.8, 114, 1918], [32, 95.6, 60.8, 114, 1931],
  [36, 95.1, 61.8, 114, 1958], [40, 94.6, 62.1, 114, 1976], [44, 93.9, 62.2, 114, 1986], [48, 93.3, 62.4, 114, 1992],
  [52, 92.4, 62.5, 114, 1996], [56, 91.4, 62.6, 114, 2000], [60, 90.3, 62.8, 114, 2003], [64, 88.8, 62.9, 114, 2006],
  [68, 87.5, 63, 114, 2009], [72, 86, 63.2, 114, 2011], [76, 84.5, 63.3, 114, 2014], [80, 82.9, 63.5, 114, 2016],
  [85, 80.9, 63.6, 114, 2018], [90, 78.7, 63.8, 114, 2020],
];

export const weekOf = (day: number) => Math.max(1, Math.ceil(day / 7));

function interp(table: number[][], week: number, col: number): number {
  if (week <= table[0][0]) return table[0][col];
  for (let i = 1; i < table.length; i++) {
    const [w1] = table[i - 1], [w2] = table[i];
    if (week <= w2) {
      const t = (week - w1) / (w2 - w1);
      return table[i - 1][col] + t * (table[i][col] - table[i - 1][col]);
    }
  }
  return table[table.length - 1][col];
}

/** المعيار في يوم معيّن من عمر الطيور */
export function layerStd(day: number) {
  const w = day / 7;
  if (w <= 17) return { phase: "rear" as const, week: weekOf(day), bodyG: Math.round(interp(REAR, w, 1)), feedG: Math.round(interp(REAR, w, 2)), henDay: 0, eggG: 0 };
  return { phase: "lay" as const, week: weekOf(day), henDay: +interp(PROD, w, 1).toFixed(1), eggG: +interp(PROD, w, 2).toFixed(1), feedG: Math.round(interp(PROD, w, 3)), bodyG: Math.round(interp(PROD, w, 4)) };
}

/** برنامج الإضاءة (ساعات نور في اليوم) — Hy-Line للعنابر المقفولة */
export function layerLightHours(day: number): number {
  const w = weekOf(day);
  const steps: Record<number, number> = { 1: 22, 2: 20, 3: 18, 4: 16, 5: 14, 16: 13, 17: 13.5, 18: 14, 19: 14.5, 20: 15, 21: 15.5 };
  if (steps[w] != null) return steps[w];
  if (w >= 6 && w <= 15) return 12;
  return 16;
}

/** حرارة الحضانة عند الأرض (تربية أرضية) — Hy-Line */
export function layerTempRange(day: number): [number, number] {
  if (day <= 3) return [35, 36];
  if (day <= 7) return [33, 35];
  if (day <= 14) return [31, 33];
  if (day <= 21) return [29, 31];
  if (day <= 28) return [26, 27];
  if (day <= 35) return [23, 25];
  return [21, 24];
}

/** مراحل العلف بالأسماء المعروفة في السوق */
export function layerFeedPhase(day: number): { name: string; protein: string } {
  const w = weekOf(day);
  if (w <= 6) return { name: "بادي بياض", protein: "بروتين 19–20%" };
  if (w <= 12) return { name: "نامي بياض", protein: "بروتين 17–18%" };
  if (w <= 16) return { name: "علف تربية (بدّاري)", protein: "بروتين 15–16%" };
  if (w <= 18) return { name: "علف قبل البياض", protein: "بروتين 16–17% وكالسيوم 2–2.5%" };
  if (w <= 45) return { name: "بياض 1", protein: "بروتين 17–18% وكالسيوم 4–4.2%" };
  return { name: "بياض 2", protein: "بروتين 16% وكالسيوم 4.2–4.5%" };
}

export interface EggStats { henDay?: number; std?: number; eggsToday?: number; trays?: number; perHen: number; feedPerEgg?: number; totalEggs: number }
