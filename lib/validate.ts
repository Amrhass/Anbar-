// فحص التسجيل اليومي قبل ما يتحفظ: الأرقام المستحيلة تترفض، والغريبة تتأكد.
import { type Round, dailyFeedPerBirdG, targetWeightG, ar } from "./broiler.ts";

export interface LogInput { deaths?: number; feedKg?: number; avgWeightG?: number; waterL?: number; tempC?: number; eggs?: number }
export interface Issue { level: "block" | "confirm"; field: keyof LogInput; text: string; fix?: { value: number; label: string } }

const f = (x: number, d = 0) => ar(x.toFixed(d));

export function aliveAtStartOf(r: Round, day: number): number {
  return Math.max(0, r.chicks - r.logs.filter((l) => l.day < day).reduce((s, l) => s + (l.deaths || 0), 0));
}

export function validateLog(r: Round, day: number, v: LogInput): Issue[] {
  const out: Issue[] = [];
  const alive = aliveAtStartOf(r, day);

  if (v.deaths != null) {
    if (v.deaths < 0 || !Number.isInteger(v.deaths)) out.push({ level: "block", field: "deaths", text: "النافق لازم يبقى رقم صحيح من غير كسور." });
    else if (v.deaths > alive) out.push({ level: "block", field: "deaths", text: `النافق (${f(v.deaths)}) أكتر من الطيور الحية (${f(alive)}).` });
    else if (alive > 0 && v.deaths / alive > 0.02) out.push({ level: "confirm", field: "deaths", text: `${f(v.deaths)} نافق يعني ${f((v.deaths / alive) * 100, 1)}% من القطيع في يوم. لو الرقم صح ده خطر، كلّم دكتور فوراً.` });
  }

  if (v.feedKg != null) {
    const std = dailyFeedPerBirdG(day, r.breed);
    const per = alive > 0 ? (v.feedKg * 1000) / alive : 0;
    if (v.feedKg < 0) out.push({ level: "block", field: "feedKg", text: "العلف ما ينفعش يبقى بالسالب." });
    else if (v.feedKg === 0) out.push({ level: "confirm", field: "feedKg", text: "العلف صفر؟ لو الطيور ما أكلتش خالص ده خطر. لو مش عارف الرقم سيب الخانة فاضية." });
    else if (std > 0 && per > std * 2.5) {
      out.push({ level: "confirm", field: "feedKg", text: `ده ${f(per)} جم للطائر، والمعتاد في اليوم ده حوالي ${f(std)} جم.` });
    } else if (std > 0 && per < std * 0.4) {
      const asBags = v.feedKg * 50;
      const perBags = alive > 0 ? (asBags * 1000) / alive : 0;
      out.push({
        level: "confirm", field: "feedKg",
        text: `ده ${f(per)} جم بس للطائر، والمعتاد حوالي ${f(std)} جم.`,
        fix: perBags > std * 0.5 && perBags < std * 1.8 ? { value: asBags, label: `قصدك ${f(v.feedKg)} شكارة؟ يبقى ${f(asBags)} كجم` } : undefined,
      });
    }
  }

  if (v.avgWeightG != null) {
    const std = targetWeightG(day, r.breed);
    const prev = [...r.logs].filter((l) => l.day < day && l.avgWeightG).sort((a, b) => b.day - a.day)[0];
    if (v.avgWeightG <= 0) out.push({ level: "block", field: "avgWeightG", text: "الوزن لازم يبقى أكبر من صفر." });
    else if (v.avgWeightG < 10) out.push({ level: "confirm", field: "avgWeightG", text: "الوزن بالجرام مش بالكيلو.", fix: { value: Math.round(v.avgWeightG * 1000), label: `قصدك ${f(v.avgWeightG * 1000)} جم؟` } });
    else if (v.avgWeightG > std * 1.6 || v.avgWeightG < std * 0.4) out.push({ level: "confirm", field: "avgWeightG", text: `الوزن ${f(v.avgWeightG)} جم بعيد جداً عن المعتاد في اليوم ده (حوالي ${f(std)} جم).` });
    else if (prev && v.avgWeightG < prev.avgWeightG! * 0.95) out.push({ level: "confirm", field: "avgWeightG", text: `الوزن أقل من آخر وزنة (${f(prev.avgWeightG!)} جم يوم ${f(prev.day)}). الطيور خسّت ولا العينة صغيرة؟` });
  }

  if (v.waterL != null) {
    if (v.waterL < 0) out.push({ level: "block", field: "waterL", text: "المية ما ينفعش تبقى بالسالب." });
    else if (v.waterL === 0) out.push({ level: "confirm", field: "waterL", text: "المية صفر؟ لو مش عارف الرقم سيب الخانة فاضية." });
  }
  if (v.eggs != null) {
    if (v.eggs < 0 || !Number.isInteger(v.eggs)) out.push({ level: "block", field: "eggs", text: "عدد البيض لازم يبقى رقم صحيح." });
    else if (v.eggs > alive * 1.02) out.push({
      level: "confirm", field: "eggs", text: `${f(v.eggs)} بيضة أكتر من عدد الفراخ (${f(alive)}). الفرخة بتبيض بيضة في اليوم بالكتير.`,
    });
    else if (day >= 150 && alive > 0 && v.eggs > 0 && v.eggs * 30 <= alive * 1.02 && v.eggs < alive * 0.05) out.push({ level: "confirm", field: "eggs", text: `${f(v.eggs)} بيضة بس؟ لو كاتب أطباق يبقى ${f(v.eggs * 30)} بيضة.`, fix: { value: v.eggs * 30, label: `قصدك ${f(v.eggs)} طبق؟ يبقى ${f(v.eggs * 30)} بيضة` } });
  }
  if (v.tempC != null) {
    if (v.tempC < 0 || v.tempC > 50) out.push({ level: "block", field: "tempC", text: "الحرارة دي مش منطقية جوه عنبر. اكتبها بالدرجة المئوية." });
    else if (v.tempC > 40 || v.tempC < 12) out.push({ level: "confirm", field: "tempC", text: `${f(v.tempC)}° جوه العنبر؟ لو الرقم صح ده خطر على الطيور.` });
  }
  return out;
}
