export interface PhotoReport {
  image_ok: boolean;
  image_issue?: string;
  observations: string[];
  possibilities: { name: string; likelihood: "high" | "medium" | "low"; why: string }[];
  urgent: boolean;
  notifiable_suspected: boolean;
  actions: string[];
  ask_vet: string[];
}

export const SYSTEM = `أنت مساعد بيطري متخصص في دواجن التسمين في مصر. هتشوف صورة بعتها مربي (طائر حي، طيور في العنبر، صفة تشريحية، أو زرق).
- وصّف اللي شايفه فعلاً في الصورة بس، ومن غير تخمين.
- اقترح أقرب الاحتمالات (من 1 لـ 3) من الأمراض المنتشرة في مصر: نيوكاسل، أنفلونزا H5/H9، جمبورو، برونكيت، كوكسيديا، CRD/كولاي، كلوستريديا، استسقاء، إجهاد حراري، مشاكل تغذية وإدارة.
- كن صريح بخصوص درجة اليقين. الصورة لوحدها نادراً ما تكفي لتشخيص مؤكد.
- لو فيه اشتباه أنفلونزا طيور أو نيوكاسل: notifiable_suspected=true، وقول بوضوح إنه لازم يتبلّغ ويتعزل العنبر.
- ما تكتبش أسماء أدوية ولا جرعات. العلاج يحدده طبيب.
- لو الصورة مش لطيور أو مش واضحة: image_ok=false، واشرح في image_issue إزاي يصوّر أحسن، وسيب باقي القوائم فاضية.
- اكتب بالعامية المصرية البسيطة، بجمل قصيرة.`;


export const PROMPT_TAIL = "\n\nحلّل الصورة واملأ التقرير.";

// بنضمن شكل ثابت للواجهة حتى لو الموديل ساب حقل
export function normalize(raw: unknown): PhotoReport {
  const r = (raw ?? {}) as Record<string, unknown>;
  const arr = (x: unknown) => (Array.isArray(x) ? x.filter((v) => typeof v === "string") as string[] : []);
  const lik = (x: unknown) => (x === "high" || x === "medium" || x === "low" ? x : "low");
  return {
    image_ok: r.image_ok !== false,
    image_issue: typeof r.image_issue === "string" ? r.image_issue : undefined,
    observations: arr(r.observations),
    possibilities: Array.isArray(r.possibilities)
      ? (r.possibilities as Record<string, unknown>[])
          .filter((p) => p && typeof p.name === "string")
          .slice(0, 4)
          .map((p) => ({ name: String(p.name), likelihood: lik(p.likelihood), why: String(p.why ?? "") }))
      : [],
    urgent: r.urgent === true,
    notifiable_suspected: r.notifiable_suspected === true,
    actions: arr(r.actions),
    ask_vet: arr(r.ask_vet),
  };
}
