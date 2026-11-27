"use client";
import { useState } from "react";
import { usePrograms } from "@/lib/programs-client";
import { ToolPage } from "@/components/Tool";

const n = (x: number) => x.toLocaleString("ar-EG-u-nu-latn");

export default function VaccinesGuide() {
  const programs = usePrograms();
  const [kind, setKind] = useState<"broiler" | "layer">("broiler");
  return (
    <ToolPage kicker="دليل" title="برامج التحصين" intro="البرامج اللي في عنبر، كل برنامج يناسب مين، ومصدره."
      problem={{ t: "مفيش برنامج واحد يمشي في كل حتة", d: ["البرنامج الصح بيعتمد على منطقتك، ومناعة الأمهات، والأمراض اللي ظهرت حواليك. استخدم البرامج دي نقطة بداية وراجعها مع الدكتور."] }}
      faq={[
        { q: "أختار برنامج إزاي؟", a: "لو منطقتك فيها نيوكاسل أو أنفلونزا كتير خد البرنامج عالي التحدي. لو السلالة بطيئة خد البرنامج الطويل. ولو مش متأكد ابدأ بالأساسي واسأل دكتور." },
        { q: "أقدر أعدل البرنامج؟", a: "أيوه. من دورتي ← التحصين تقدر تغير البرنامج أو تعدل أي تحصينة، وتضيفهم لنتيجة الموبايل." },
      ]}
      related={[{ href: "/guides/support", label: "المقويات والتجهيز لكل لقاح" }, { href: "/round", label: "دورتي ← التحصين" }, { href: "/vet", label: "كلّم دكتور" }, { href: "/guides/diseases", label: "الأمراض الشائعة" }]}
    >
      <div className="flex gap-2">
        <button className="chip" aria-pressed={kind === "broiler"} onClick={() => setKind("broiler")}>تسمين</button>
        <button className="chip" aria-pressed={kind === "layer"} onClick={() => setKind("layer")}>بياض</button>
      </div>
      <div className="space-y-3">
        {programs.filter((p) => (p.kind ?? "broiler") === kind).map((p) => (
          <details key={p.id} className="card-outlined group bg-white p-4">
            <summary className="cursor-pointer list-none">
              <h2 className="text-lg font-semibold">{p.name}</h2>
              <p className="text-sm text-on-surface-variant">{p.when}</p>
            </summary>
            <ol className="mt-3 space-y-2">
              {p.items.map((v, i) => (
                <li key={i} className="flex gap-3 rounded-xl bg-surface-low p-3 text-sm">
                  <span className="num w-16 shrink-0 font-bold text-primary">{kind === "layer" && v.day > 14 ? `أسبوع ${Math.ceil(v.day / 7)}` : `يوم ${n(v.day)}`}</span>
                  <span><b>{v.name}</b><span className="block text-on-surface-variant">{v.method}{v.note ? ` · ${v.note}` : ""}</span></span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-on-surface-variant">
              المصدر: {p.sourceUrl ? <a className="underline" href={p.sourceUrl} target="_blank" rel="noreferrer">{p.source}</a> : p.source}
            </p>
          </details>
        ))}
      </div>
    </ToolPage>
  );
}
