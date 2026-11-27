// حاسبات الدورة: كلها معادلات معروفة، من غير أرقام مستهدفة مخترعة
import { dailyFeedPerBirdG, type Breed } from "./broiler.ts";

/** معامل التحويل = العلف المستهلك ÷ الوزن اللي اتكسب */
export function fcr(feedKg: number, birds: number, avgWeightG: number, chickWeightG = 42): number | null {
  const gainKg = (birds * (avgWeightG - chickWeightG)) / 1000;
  if (!(feedKg > 0) || !(gainKg > 0)) return null;
  return feedKg / gainKg;
}

/** معامل الكفاءة الأوروبي (EPEF) = (نسبة الحي × الوزن بالكجم) ÷ (العمر × التحويل) × 100 */
export function epef(livabilityPct: number, avgWeightKg: number, ageDays: number, fcrValue: number): number | null {
  if (!(ageDays > 0) || !(fcrValue > 0)) return null;
  return ((livabilityPct * avgWeightKg) / (ageDays * fcrValue)) * 100;
}

export function mortality(placed: number, deaths: number) {
  if (!(placed > 0) || deaths < 0) return null;
  const pct = (deaths / placed) * 100;
  return { pct, alive: placed - deaths, livability: 100 - pct };
}

export interface ProfitInput {
  chicks: number;
  chickPrice: number; // جنيه للكتكوت
  feedKg: number;
  feedPricePerTon: number;
  otherCosts: number; // تحصينات وأدوية وغاز وفرشة وعمالة وإيجار
  birdsSold: number;
  avgWeightKg: number;
  pricePerKg: number;
}

export function profit(i: ProfitInput) {
  const chicksCost = i.chicks * i.chickPrice;
  const feedCost = (i.feedKg / 1000) * i.feedPricePerTon;
  const cost = chicksCost + feedCost + i.otherCosts;
  const kgSold = i.birdsSold * i.avgWeightKg;
  const revenue = kgSold * i.pricePerKg;
  const net = revenue - cost;
  return {
    chicksCost, feedCost, cost, revenue, net, kgSold,
    perBird: i.birdsSold > 0 ? net / i.birdsSold : 0,
    costPerKg: kgSold > 0 ? cost / kgSold : 0,
    breakEvenPrice: kgSold > 0 ? cost / kgSold : 0,
    feedShare: cost > 0 ? (feedCost / cost) * 100 : 0,
  };
}

/** العلف المتوقع من يوم لحد يوم، على حسب السلالة وعدد الطيور */
export function feedNeeded(birds: number, fromDay: number, toDay: number, breed?: Breed) {
  let grams = 0;
  for (let d = Math.max(1, fromDay); d <= toDay; d++) grams += dailyFeedPerBirdG(d, breed);
  const kg = (grams * birds) / 1000;
  return { kg, tons: kg / 1000, bags50: Math.ceil(kg / 50) };
}
