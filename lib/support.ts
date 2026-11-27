// الدعم حوالين التحصين والمقويات — بالمادة الفعالة، والجرعة دايماً من نشرة المنتج.
// المضادات الحيوية مش هنا: بروشتة الدكتور بس.
import type { Round, VaccineItem } from "./broiler.ts";

export type Method = "hatchery" | "water" | "spray" | "injection" | "eyedrop" | "wing";

export function methodOf(v: Pick<VaccineItem, "method" | "name">): Method {
  const m = v.method;
  if (/مفرخ/.test(m) && /حقن/.test(m)) return "hatchery";
  if (/مياه|مية/.test(m)) return "water";
  if (/رش/.test(m)) return "spray";
  if (/تقطير|العين/.test(m)) return "eyedrop";
  if (/وخز|جناح/.test(m)) return "wing";
  return "injection";
}
const isLive = (v: Pick<VaccineItem, "name" | "method">) => /حي|لاسوتا|كلون|جمبورو|برونكيت|جدري|AE|الرعاش/.test(v.name) && !/ميت|زيتي/.test(v.name);

export interface Step { offset: number; text: string; kind: "prep" | "do" | "after" | "support" }

/** خطوات حوالين لقاح واحد: offset بالأيام من يوم التحصين */
export function stepsFor(v: Pick<VaccineItem, "name" | "method">): Step[] {
  const m = methodOf(v);
  const live = isLive(v);
  const s: Step[] = [];
  if (m === "hatchery") return [{ offset: 0, kind: "do", text: "اطلب شهادة المفرخ مكتوب فيها اسم اللقاح ورقم التشغيلة" }];
  if (live && (m === "water" || m === "spray")) s.push({ offset: -1, kind: "prep", text: "وقّف الكلور وأي مطهر في المية من قبلها بـ 24–48 ساعة" });
  s.push({ offset: -1, kind: "support", text: "فيتامينات (AD3E أو مالتي فيتامين) وأملاح في المية يوم قبل ويوم بعد، بس مش في مية اللقاح نفسها" });
  if (m === "water") {
    s.push({ offset: 0, kind: "prep", text: "عطّش الطيور ساعة لساعتين قبل اللقاح (أقل في الحر)" });
    s.push({ offset: 0, kind: "do", text: "حط لبن مجفف خالي الدسم 2–2.5 جم/لتر أو مثبت لقاح في المية قبل اللقاح بـ 20 دقيقة" });
    s.push({ offset: 0, kind: "do", text: "كمية المية قد اللي الطيور بتشربه في ساعتين، واللقاح يخلص في ساعتين" });
  }
  if (m === "spray") s.push({ offset: 0, kind: "do", text: "مية مقطرة أو من غير كلور، رشاش مخصوص للقاح، وقّف المراوح ووطّي النور وقت الرش" });
  if (m === "eyedrop") s.push({ offset: 0, kind: "do", text: "نقطة واحدة في العين، واستنى لحد ما تتشرب قبل ما تسيب الطائر" });
  if (m === "wing") s.push({ offset: 8, kind: "after", text: "افحص عينة: لازم الحباية تظهر مكان الوخز. لو ما ظهرتش في أغلبهم كلّم الدكتور" });
  if (m === "injection") {
    s.push({ offset: 0, kind: "do", text: "طلّع اللقاح الميت من التلاجة قبلها لحد ما يوصل لحرارة الغرفة، ورجّه كويس" });
    s.push({ offset: 0, kind: "do", text: "غيّر الإبرة كل 500–1000 طائر، وعدّ الطيور اللي اتحقنت" });
    s.push({ offset: 1, kind: "after", text: "طبيعي خمول وأكل أقل يوم بعد الحقن. لو استمر أكتر من يومين كلّم الدكتور" });
  }
  if (live && (m === "water" || m === "spray")) s.push({ offset: 1, kind: "after", text: "رجّع الكلور بعد التحصين بـ 24 ساعة" });
  if (live) s.push({ offset: 0, kind: "prep", text: "اللقاح الحي في التلاجة (2–8°) لحد لحظة الاستخدام، وما يتعرضش للشمس" });
  return s;
}

/** خطوات النهارده من كل اللقاحات (امبارح وبكرة والنهارده) */
export function vaccineStepsForDay(r: Round, day: number): { vaccine: VaccineItem; step: Step }[] {
  const out: { vaccine: VaccineItem; step: Step }[] = [];
  for (const v of r.vaccines) {
    if (r.doneVaccines.includes(v.id) && v.day < day) continue;
    for (const st of stepsFor(v)) if (v.day + st.offset === day) out.push({ vaccine: v, step: st });
  }
  return out;
}

/** دليل المقويات بالمادة الفعالة */
export interface Supplement { id: string; name: string; active: string; when: string[]; how: string; careful: string }
export const SUPPLEMENTS: Supplement[] = [
  { id: "vit", name: "فيتامينات", active: "AD3E، مالتي فيتامين (مجموعة B)، فيتامين E مع سيلينيوم", when: ["يوم قبل ويوم بعد التحصين", "بعد النقل أو أي إجهاد", "أول أيام الكتاكيت"], how: "في مية الشرب حسب نشرة المنتج، لمدة 2–3 أيام", careful: "ما تحطهاش في مية اللقاح الحي نفسها. الزيادة مش أحسن." },
  { id: "vitc", name: "فيتامين C", active: "حمض الأسكوربيك", when: ["الحر الشديد", "التحصين في الصيف"], how: "في المية وقت الحر حسب النشرة، والأحسن الصبح بدري", careful: "بيتكسّر في المية بسرعة، فاعمل مية جديدة كل يوم." },
  { id: "salts", name: "أملاح (إلكتروليت)", active: "بيكربونات الصوديوم، كلوريد البوتاسيوم، سكريات بسيطة", when: ["الحر الشديد", "أول 3 أيام للكتاكيت بعد النقل", "بعد الإسهال"], how: "في المية حسب النشرة", careful: "الزيادة بتبلّ الفرشة وبتزود الشرب. ما تكمّلش أكتر من المدة المكتوبة." },
  { id: "pro", name: "بروبيوتيك (بكتيريا نافعة)", active: "لاكتوباسيلس، باسيلس، بيفيدوبكتيريا", when: ["بعد ما كورس المضاد الحيوي يخلص", "بعد التحصين ضد الجمبورو", "الأيام الأولى"], how: "3–5 أيام في المية أو العلف حسب النشرة", careful: "مش مع المضاد الحيوي في نفس الوقت: المضاد بيموّتها." },
  { id: "acid", name: "محمضات المية", active: "أحماض عضوية (فورميك، بروبيونيك، لاكتيك)", when: ["المية جودتها ضعيفة", "مشاكل الأمعاء المتكررة"], how: "في المية حسب النشرة", careful: "وقّفها قبل اللقاح الحي في المية بيوم وبعده بيوم." },
  { id: "ca", name: "كالسيوم للبياض", active: "كربونات كالسيوم خشنة (صدف أو حجر جيري)، فيتامين D3", when: ["البياض من أول الإنتاج", "قشرة البيض خفيفة"], how: "جزء من الكالسيوم خشن في العلف أو قدام الفراخ العصر", careful: "ما تديش كالسيوم عالي للبدّاري قبل البيض: بيضر الكلى." },
  { id: "milk", name: "مثبت اللقاح", active: "لبن مجفف خالي الدسم أو مثبت تجاري", when: ["أي لقاح حي في المية"], how: "2–2.5 جم لبن لكل لتر قبل اللقاح بـ 20 دقيقة", careful: "لبن خالي الدسم بس، ومية من غير كلور." },
];

/** قواعد المضادات الحيوية: بتظهر في العلاج والدليل */
export const ANTIBIOTIC_RULES = [
  "المضاد الحيوي بروشتة الدكتور بس، بعد ما يعرف المرض. مش وقاية ومش «احتياطي».",
  "كمّل الكورس للآخر بنفس الجرعة، حتى لو الطيور اتحسنت.",
  "اكتب فترة السحب: ما تبيعش فراخ ولا بيض قبل ما تخلص.",
  "ما تخلطش أكتر من مضاد في المية من غير ما الدكتور يقول.",
  "ما تديش مضاد أو مطهر قبل اللقاح الحي أو بعده بيومين إلا لو الدكتور قال.",
];
