// خطة النهارده: من أرقام الدورة + معيار السلالة + التحصين + المخزن + الطقس.
import { type Round, roundDay, alertsFor, feedPhase, dailyFeedPerBirdG, targetWeightG, targetTempRange, computeStats, ar } from "./broiler.ts";
import { feedStock, medStatus, forecastDay } from "./round-extra.ts";
import { isLayer } from "./breeds.ts";
import { vaccineStepsForDay } from "./support.ts";
import { layerLightHours, weekOf } from "./layers.ts";

export interface Weather { tMax: number; tMin: number; humidity: number; tMaxTomorrow?: number; place?: string }
export type Level = "urgent" | "today" | "tip";
export interface PlanItem {
  id: string;
  level: Level;
  icon: string;
  title: string;
  detail?: string;
  action?: { href: string; label: string };
  /** نص المهمة لو اتضافت لمهام اليوم */
  task?: string;
}

const f = (x: number, d = 0) => ar(x.toFixed(d));

export function buildPlan(r: Round, opts: { now?: Date; weather?: Weather | null } = {}): PlanItem[] {
  const now = opts.now ?? new Date();
  const today = roundDay(r.startDate, now);
  const items: PlanItem[] = [];
  if (r.endedOn) return items;
  if (today < 1) {
    items.push({ id: "pre-arrival", level: "today", icon: "thermostat", title: "جهّز العنبر قبل الكتاكيت", detail: "سخّن العنبر قبلها بيوم، والفرشة جافة، والمية والعلف جاهزين.", task: "سخّن العنبر وجهّز المية والعلف قبل وصول الكتاكيت" });
    return items;
  }
  const day = today;
  const log = r.logs.find((l) => l.day === day);
  const yesterday = r.logs.find((l) => l.day === day - 1);
  const s = computeStats(r);

  // 1. التنبيهات من آخر تسجيل
  const last = [...r.logs].sort((a, b) => b.day - a.day)[0];
  if (last && last.day >= day - 1) {
    for (const [i, a] of alertsFor(r, last.day).entries()) {
      items.push({ id: `alert-${last.day}-${i}`, level: a.level === "danger" ? "urgent" : "today", icon: "warning", title: a.text, action: a.diagnose ? { href: `/diagnose?day=${last.day}`, label: "افحص الأعراض" } : undefined });
    }
  }

  // حرارة العنبر المسجلة النهارده (أو امبارح)
  const tLog = [log, yesterday].find((l) => l?.tempC != null);
  if (tLog) {
    const [lo, hi] = targetTempRange(day, r.breed);
    const t = tLog.tempC!;
    if (t > hi + 1) items.push({ id: `barn-hot-${tLog.day}`, level: t > hi + 4 ? "urgent" : "today", icon: "thermostat", title: `الحرارة جوه العنبر ${f(t)}°`, detail: `المطلوب ليوم ${f(day)} حوالي ${f(lo)}–${f(hi)}°. افتح التهوية أو شغّل مروحة وتابع بعد ساعة.`, task: "زوّد التهوية وقيس الحرارة تاني بعد ساعة" });
    else if (t < lo - 1) items.push({ id: `barn-cold-${tLog.day}`, level: t < lo - 4 ? "urgent" : "today", icon: "thermostat", title: `العنبر بارد: ${f(t)}°`, detail: `المطلوب ليوم ${f(day)} حوالي ${f(lo)}–${f(hi)}°. شغّل التدفئة واقفل الهوا اللي داخل من تحت، وشوف الطيور متجمعة ولا لأ.`, task: "ظبط التدفئة وقيس الحرارة تاني بعد ساعة" });
  }

  // 2. التسجيل
  if (!yesterday && day > Math.max(1, r.startAgeDay ?? 1) && !r.logs.some((l) => l.day >= day - 1)) {
    items.push({ id: "log-missing", level: "today", icon: "edit", title: "ما سجّلتش امبارح", detail: "سجّل النافق والعلف بتوع امبارح والنهارده عشان التنبيهات تشتغل صح.", action: { href: "/round", label: "سجّل" } });
  }

  // 3. التحصين
  for (const v of r.vaccines) {
    if (v.day === day && !r.doneVaccines.includes(v.id))
      items.push({ id: `vax-${v.id}`, level: "urgent", icon: "vaccines", title: `تحصين النهارده: ${v.name}`, detail: v.method + (v.note ? ` · ${v.note}` : ""), task: `تحصين ${v.name} (${v.method})` });
    if (v.day === day + 1)
      items.push({ id: `vaxprep-${v.id}`, level: "today", icon: "vaccines", title: `بكرة تحصين ${v.name}`, detail: /حقن/.test(v.method) ? "جهّز اللقاح والسرنجات والعمالة." : "جهّز اللقاح في التلاجة والعمالة. خطوات التجهيز تحت.", task: `جهّز لقاح ${v.name} لبكرة` });
    if (v.day < day && v.day >= day - 3 && !r.doneVaccines.includes(v.id))
      items.push({ id: `vaxlate-${v.id}`, level: "urgent", icon: "vaccines", title: `تحصين ${v.name} (يوم ${f(v.day)}) لسه ما اتعلّمش إنه اتعمل`, detail: "لو اتعمل علّم عليه من دورتي، ولو ما اتعملش كلّم الدكتور تعمله إمتى.", action: { href: "/round?tab=vax", label: "التحصين" } });
  }

  // 4. الطقس
  const w = opts.weather;
  if (w) {
    const hot = Math.max(w.tMax, w.tMaxTomorrow ?? -99);
    if (hot >= 32 && day >= 18) {
      items.push({ id: "heat", level: "urgent", icon: "thermostat", title: `حر ${f(hot)}° ${w.tMax >= 32 ? "النهارده" : "بكرة"}${w.place ? ` في ${w.place}` : ""}: خطة الحر`, detail: "شغّل التهوية كلها من بدري، ارفع العلف من 11 الصبح لحد العصر، المية متاحة وباردة، وما تزحمش الطيور. المنشطات والأملاح باستشارة الدكتور.", task: "خطة الحر: تهوية كاملة، رفع العلف وقت الضهر، مية باردة" });
    } else if (hot >= 30 && day >= 14) {
      items.push({ id: "warm", level: "today", icon: "thermostat", title: `الجو دافي (${f(hot)}°)`, detail: "زوّد التهوية وقت الضهر واتأكد إن المية مش سخنة." });
    }
    if (w.tMin <= 12 && day <= 14) items.push({ id: "cold", level: "urgent", icon: "thermostat", title: `برد بالليل (${f(w.tMin)}°)`, detail: `الكتاكيت محتاجة ${day <= 7 ? "30-33°" : "28°"} عند مستواها. جهّز التدفئة قبل المغرب وسد الهوا اللي بيدخل من تحت.`, task: "جهّز التدفئة قبل المغرب" });
    if (w.humidity >= 80 && w.tMax >= 25) items.push({ id: "humid", level: "tip", icon: "water_drop", title: `رطوبة عالية (${f(w.humidity)}%)`, detail: "الفرشة هتتبل أسرع. قلّب الفرشة وغيّر المبلول تحت المساقي." });
  }

  // 5. العلف والمخزن
  const st = feedStock(r);
  if (st.inKg > 0 && st.daysLeft != null && st.daysLeft <= 3)
    items.push({ id: "stock", level: "urgent", icon: "inventory_2", title: `العلف هيخلص خلال ${f(st.daysLeft)} يوم`, detail: `فاضل حوالي ${f(Math.max(0, st.bags), 0)} شكارة. اطلب شحنة النهارده.`, action: { href: "/round?tab=stock", label: "المخزن" }, task: "اطلب شحنة علف" });
  const phaseTomorrow = feedPhase(day + 1, r.breed).name;
  if (phaseTomorrow !== feedPhase(day, r.breed).name)
    items.push({ id: `phase-${phaseTomorrow}`, level: "today", icon: "grass", title: `من بكرة علف ${phaseTomorrow}`, detail: "اخلط القديم بالجديد على 2-3 أيام.", task: `ابدأ تحويل لعلف ${phaseTomorrow}` });
  const ref = log ?? yesterday;
  if (ref?.feedKg && s.alive > 0) {
    const per = (ref.feedKg * 1000) / s.alive, std = dailyFeedPerBirdG(ref.day, r.breed);
    if (per < std * 0.85) items.push({ id: "feedlow", level: "today", icon: "grass", title: `الطيور بتاكل أقل من المعتاد بـ ${f((1 - per / std) * 100)}%`, detail: "شوف المية والحرارة والعلافات. لو مفيش سبب واضح، ده ممكن يكون أول علامة مرض." });
  }

  // 6. الوزن
  const lastW = [...r.logs].filter((l) => l.avgWeightG).sort((a, b) => b.day - a.day)[0];
  if (day >= 7 && (!lastW || day - lastW.day >= 7))
    items.push({ id: `weigh-${day}`, level: "today", icon: "monitor_weight", title: "وزّن عينة النهارده", detail: "50 طائر على الأقل من أماكن مختلفة في العنبر، وسجّل المتوسط.", task: "وزّن عينة 50 طائر" });
  else if (lastW && lastW.avgWeightG! < targetWeightG(lastW.day, r.breed) * 0.9)
    items.push({ id: "weightlow", level: "tip", icon: "monitor_weight", title: `الوزن أقل من معيار السلالة بـ ${f((1 - lastW.avgWeightG! / targetWeightG(lastW.day, r.breed)) * 100)}%`, detail: "راجع جودة العلف، وعدد العلافات، والكثافة، والحرارة.", action: { href: "/round?tab=perf", label: "الأداء" } });

  // 7. العلاج
  const ms = medStatus(r, day);
  for (const m of ms.active) items.push({ id: `med-${m.id}-${day}`, level: "today", icon: "medication", title: `${m.name}: يوم ${f(day - m.startDay + 1)} من ${f(m.days)}`, task: `اديهم ${m.name}` });
  for (const c of ms.conflicts) items.push({ id: `wd-${c.med.id}`, level: "urgent", icon: "medication", title: `ما تبيعش قبل يوم ${f(c.clearDay)}`, detail: `فترة سحب ${c.med.name} بتعدّي يوم البيع.` });

  // 8. البيع
  const fc = forecastDay(r);
  const saleIn = Math.min(r.marketDay, fc?.day ?? 999) - day;
  if (isLayer(r.breed)) {
    const nextH = layerLightHours(day + 1);
    if (nextH !== layerLightHours(day)) items.push({ id: `light-${day + 1}`, level: "today", icon: "light_mode", title: `من بكرة الإضاءة ${f(nextH)} ساعة`, detail: weekOf(day) < 16 ? "في التربية بنقلّل النور تدريجياً لحد 12 ساعة." : "قرب البياض بنزوّد نص ساعة كل أسبوع لحد 16 ساعة. ما تقللش النور أبداً وهي بتبيض.", task: `ظبط الإضاءة على ${f(nextH)} ساعة` });
    if (saleIn >= 0 && saleIn <= 14) items.push({ id: "layer-end", level: "today", icon: "sell", title: `الدورة بتخلص بعد ${f(saleIn)} يوم`, detail: "اتفق على بيع الفراخ (الأمهات) من دلوقتي، وجهّز العنبر للدفعة الجاية.", action: { href: "/prices", label: "أسعار النهارده" } });
  } else if (saleIn >= 0 && saleIn <= 3)
    items.push({ id: "sale", level: "today", icon: "sell", title: saleIn === 0 ? "النهارده ميعاد البيع" : `البيع بعد ${f(saleIn)} يوم`, detail: "اتفق مع التاجر على السعر من دلوقتي، وارفع العلف قبل التحميل بـ 8-10 ساعات.", action: { href: "/prices", label: "أسعار النهارده" } });

  // 9. الدعم: حوالين التحصين، والحر، وأول الأيام، وبعد المضاد
  vaccineStepsForDay(r, day).filter(({ step }) => step.offset !== 0).forEach(({ vaccine, step }, i) => {
    items.push({ id: `sup-v-${vaccine.id}-${i}`, level: "today", icon: step.kind === "support" ? "science" : "vaccines", title: step.text, detail: `${step.offset < 0 ? "لتحصين بكرة" : "بعد تحصين امبارح"}: ${vaccine.name}`, task: step.text });
  });
  if (day <= 3) items.push({ id: "sup-brood", level: "tip", icon: "science", title: "أملاح وفيتامينات في مية أول 3 أيام", detail: "بتساعد الكتكوت بعد النقل. الجرعة من نشرة المنتج.", action: { href: "/guides/support", label: "دليل المقويات" } });
  if (items.some((x) => x.id === "heat" || x.id.startsWith("barn-hot")))
    items.push({ id: "sup-heat", level: "today", icon: "science", title: "في الحر: أملاح وفيتامين C في المية", detail: "حسب نشرة المنتج، ومية جديدة كل يوم. ما تزودش الأملاح عشان الفرشة ما تتبلش.", task: "أملاح وفيتامين C في المية" });
  for (const m of r.meds ?? []) {
    const end = m.startDay + m.days - 1;
    if (day > end && day <= end + 3 && (m.antibiotic || /مضاد|سين|مايسين|سيكلين|فلوكس|سلفا|كولستين|أموكس|دوكسي|إنروفلوكساسين/i.test(m.name + " " + (m.reason ?? ""))))
      items.push({ id: `sup-pro-${m.id}`, level: "tip", icon: "science", title: `بعد ${m.name}: بروبيوتيك 3–5 أيام`, detail: "بيرجّع البكتيريا النافعة في الأمعاء. مش مع المضاد، بعده.", action: { href: "/guides/support", label: "دليل المقويات" } });
  }
  if (isLayer(r.breed) && weekOf(day) === 18 && day % 7 === 0)
    items.push({ id: "sup-ca", level: "today", icon: "science", title: "البيض قرّب: علف قبل البياض وكالسيوم خشن", detail: "كالسيوم عالي بس لما البيض يبدأ. قبلها بيضر الكلى.", action: { href: "/guides/support", label: "دليل المقويات" } });

  const rank: Record<Level, number> = { urgent: 0, today: 1, tip: 2 };
  return items.sort((a, b) => rank[a.level] - rank[b.level]);
}
