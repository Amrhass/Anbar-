// سلالات التسمين المنتشرة في مصر.
// speed: سرعة النمو مقارنة بالفراخ البيضاء الحديثة (1 = روس/كب). بتستخدم لتقدير الوزن والعلف المستهدف ومراحل العلف.

export type BreedType = "white" | "colored" | "local" | "layer-brown" | "layer-white" | "layer-local";
export type RoundKind = "broiler" | "layer";

export interface BreedInfo {
  id: string;
  name: string;
  type: BreedType;
  speed: number;
  marketDay: number;
  cycle: string;
  pros: string;
  cons: string;
  program: string; // برنامج التحصين المقترح افتراضياً
  /** للبياض: نقارن بمعيار Hy-Line البني كامل، أو بالإنتاج بس، أو مفيش معيار */
  std?: "brown" | "eggs-only" | "none";
}

export const BREED_TYPE_LABEL: Record<BreedType, string> = {
  white: "أبيض",
  colored: "أحمر",
  local: "محلي مطوّر",
  "layer-brown": "بياض بني",
  "layer-white": "بياض أبيض",
  "layer-local": "بياض محلي",
};

export const kindOf = (breed?: string): RoundKind => (breedInfo(breed).type.startsWith("layer") ? "layer" : "broiler");
export const isLayer = (breed?: string) => kindOf(breed) === "layer";

export const BREEDS: BreedInfo[] = [
  {
    id: "cobb", name: "كب (Cobb 500 / 700)", type: "white", speed: 1, marketDay: 35, cycle: "35–45 يوم",
    pros: "نمو سريع وكفاءة عالية في تحويل العلف",
    cons: "حساسة لأي خلل في التهوية أو الحرارة أو جودة العلف",
    program: "basic",
  },
  {
    id: "ross", name: "روس (Ross 308 / 708)", type: "white", speed: 1, marketDay: 35, cycle: "35–45 يوم",
    pros: "تحمّل جيد نسبياً للحرارة، ومناسبة للعنابر المفتوحة لو الإدارة كويسة",
    cons: "محتاجة ظبط دقيق للإضاءة والتهوية والعلف",
    program: "basic",
  },
  {
    id: "hubbard", name: "هبرد (Hubbard)", type: "white", speed: 0.97, marketDay: 36, cycle: "35–45 يوم",
    pros: "كتكوت حجمه كويس، وبيبدأ يريّش وينمو بسرعة",
    cons: "تحمّلها للحر أقل من بعض السلالات التانية",
    program: "basic",
  },
  {
    id: "avian48", name: "أفيان (Avian 48)", type: "white", speed: 0.97, marketDay: 36, cycle: "35–45 يوم",
    pros: "مناعة قوية، ومناسبة لحرارة تحضين معتدلة",
    cons: "محتاجة ظبط كويس لجو العنبر من جوه",
    program: "basic",
  },
  {
    id: "sasso", name: "ساسو (Sasso)", type: "colored", speed: 0.6, marketDay: 57, cycle: "حوالي 55–60 يوم لوزن 2 كجم",
    pros: "مقاومة أحسن للأمراض التنفسية، وطعم لحمها مطلوب",
    cons: "دورة أطول ونمو أبطأ من الأبيض",
    program: "long",
  },
  {
    id: "tanta1", name: "طنطا 1 (Tanta 1)", type: "local", speed: 0.72, marketDay: 47, cycle: "حوالي 44–50 يوم لوزن 2 كجم",
    pros: "سلالة مصرية من محطة الجميزة، بتتحمل الظروف المحلية والعنابر المفتوحة، وتحويلها حوالي 1.9 كجم علف لكل كجم لحم",
    cons: "التحويل الغذائي أقل شوية من السلالات الأجنبية عالية الكفاءة",
    program: "long",
  },
  {
    id: "other", name: "سلالة تانية", type: "white", speed: 1, marketDay: 35, cycle: "حسب السلالة",
    pros: "", cons: "",
    program: "basic",
  },
  // ===== البياض =====
  {
    id: "hyline-brown", name: "هاي لاين براون (Hy-Line Brown)", type: "layer-brown", speed: 1, marketDay: 560, cycle: "تربية 17 أسبوع، وإنتاج لحد 80–90 أسبوع",
    pros: "ذروة إنتاج حوالي 95–96% عند أسبوع 26، و50% إنتاج حوالي يوم 144 من الفقس (حسب معيار الشركة)",
    cons: "عشان توصل للذروة لازم وزن الجسم في التربية يمشي على المعيار، وبرنامج الإضاءة يتنفذ بالظبط",
    program: "layer", std: "brown",
  },
  {
    id: "lohmann-brown", name: "لوهمان براون (Lohmann Brown)", type: "layer-brown", speed: 1, marketDay: 560, cycle: "تربية 17–18 أسبوع، وإنتاج لحد 80 أسبوع تقريباً",
    pros: "هجين بني تجاري منتشر، إنتاجه عالي وبيضه كبير",
    cons: "نفس متطلبات الهجن البني: وزن تربية مظبوط، وإضاءة، وعلف بكالسيوم كفاية في الإنتاج",
    program: "layer", std: "brown",
  },
  {
    id: "isa-brown", name: "إيزا براون (ISA Brown)", type: "layer-brown", speed: 1, marketDay: 560, cycle: "تربية 17–18 أسبوع، وإنتاج لحد 80 أسبوع تقريباً",
    pros: "هجين بني تجاري، هادي نسبياً وإنتاجه عالي",
    cons: "محتاج إدارة كويسة للحر في الصيف عشان الإنتاج ووزن البيض ما يقلوش",
    program: "layer", std: "brown",
  },
  {
    id: "bovans-brown", name: "بوفانز براون (Bovans Brown)", type: "layer-brown", speed: 1, marketDay: 560, cycle: "تربية 17–18 أسبوع، وإنتاج لحد 80 أسبوع تقريباً",
    pros: "هجين بني تجاري معروف في السوق",
    cons: "زي باقي الهجن: التربية هي اللي بتحدد الإنتاج بعدين",
    program: "layer", std: "brown",
  },
  {
    id: "white-layer", name: "بياض أبيض (Hy-Line W / Lohmann LSL / Dekalb White)", type: "layer-white", speed: 1, marketDay: 560, cycle: "تربية 17 أسبوع، وإنتاج لحد 80 أسبوع تقريباً",
    pros: "جسمها أخف فبتاكل أقل، وإنتاجها عالي",
    cons: "أعصبية من البني وبتتوتر أسرع من الزحمة والصوت. بنقارن الإنتاج بس، مش الوزن والعلف",
    program: "layer", std: "eggs-only",
  },
  {
    id: "montazah", name: "المنتزة الذهبي (سلالة مصرية)", type: "layer-local", speed: 1, marketDay: 560, cycle: "النضج متأخر عن الهجن التجارية",
    pros: "سلالة مصرية من معهد بحوث الإنتاج الحيواني (دقي 4 × رود آيلاند)، متأقلمة على الظروف المحلية",
    cons: "إنتاجها أقل من الهجن التجارية، ومفيش معيار رسمي منشور نقارن بيه، فبنقارن أداءك بنفسك",
    program: "layer", std: "none",
  },
  {
    id: "fayoumi", name: "الفيومي", type: "layer-local", speed: 1, marketDay: 560, cycle: "النضج متأخر (حوالي 200 يوم)",
    pros: "قوية قدام الحر والأمراض، ومناسبة للتربية الريفية",
    cons: "بيضها صغير وإنتاجها قليل، ومفيش معيار نقارن بيه",
    program: "layer", std: "none",
  },
];

export function breedInfo(id: string | undefined): BreedInfo {
  return BREEDS.find((b) => b.id === id) ?? BREEDS[0];
}
