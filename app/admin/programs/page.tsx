"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminGate } from "@/components/AdminGate";
import { Icon } from "@/components/Icons";
import { PROGRAMS } from "@/lib/programs";
import { listCustom, saveCustom, deleteCustom, type CustomRow } from "@/lib/programs-client";
import { stepsFor } from "@/lib/support";

const METHODS = ["مياه شرب", "رش", "تقطير في العين", "حقن تحت الجلد", "حقن في العضل", "حقن تحت الجلد في المفرخ", "وخز في غشاء الجناح"];
const newId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
type Item = { day: string; name: string; method: string; note: string };

function Inner() {
  const params = useSearchParams();
  const id = params.get("id");
  return id || params.get("new") === "1" ? <Editor id={id} /> : <List />;
}

export default function AdminPrograms() {
  return <AdminGate><Suspense fallback={<div className="h-[40vh]" aria-busy="true" />}><Inner /></Suspense></AdminGate>;
}

function List() {
  const [rows, setRows] = useState<CustomRow[] | null>(null);
  useEffect(() => { listCustom().then(setRows); }, []);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-on-surface-variant"><Icon name="arrow_forward" size={18} /> لوحة الأدمن</Link>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold">برامج التحصين</h1>
        <Link href="/admin/programs?new=1" className="btn btn-primary"><Icon name="add" size={20} /> برنامج جديد</Link>
      </div>
      <p className="text-sm text-on-surface-variant">البرامج الجاهزة ({PROGRAMS.length}) موجودة في الكود. هنا اللي انت بتضيفه، وبيظهر للمربيين جنبها.</p>
      {rows === null ? <div className="card h-24 animate-pulse bg-surface-mid" /> : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant p-8 text-center">
          <Icon name="vaccines" size={36} className="text-primary/40" />
          <p className="mt-2 font-semibold">لسه ما ضفتش برامج</p>
          <p className="text-sm text-on-surface-variant">ابدأ من برنامج جاهز وعدّل عليه.</p>
        </div>
      ) : (
        <ul className="card divide-y divide-outline-variant overflow-hidden">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/programs?id=${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-low">
                <span className="flex-1"><span className="block font-semibold">{r.name}</span><span className="text-xs text-on-surface-variant">{r.kind === "layer" ? "بياض" : "تسمين"} · {r.items.length} لقاح</span></span>
                <span className={`pill ${r.published ? "" : "bg-tertiary-container text-tertiary"}`}>{r.published ? "ظاهر" : "مسودة"}</span>
                <Icon name="chevron_left" className="text-on-surface-variant" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Editor({ id }: { id: string | null }) {
  const router = useRouter();
  const [row, setRow] = useState<CustomRow | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [isNew, setIsNew] = useState(!id);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) { setRow({ id: newId(), kind: "broiler", name: "", when: "", source: "", source_url: "", items: [], published: false }); setItems([{ day: "1", name: "", method: "رش", note: "" }]); return; }
    listCustom().then((all) => {
      const r = all.find((x) => x.id === id);
      if (!r) { setMsg({ ok: false, text: "البرنامج ده مش موجود." }); return; }
      setRow(r); setIsNew(false);
      setItems(r.items.map((v) => ({ day: String(v.day), name: v.name, method: v.method, note: v.note ?? "" })));
    });
  }, [id]);

  if (!row) return msg ? <p className="banner banner-error">{msg.text}</p> : <div className="h-[40vh]" aria-busy="true" />;
  const set = <K extends keyof CustomRow>(k: K, v: CustomRow[K]) => { setMsg(null); setRow({ ...row, [k]: v }); };
  const setItem = (i: number, k: keyof Item, v: string) => { setMsg(null); setItems(items.map((x, j) => (j === i ? { ...x, [k]: v } : x))); };
  const copyFrom = (pid: string) => {
    const p = PROGRAMS.find((x) => x.id === pid);
    if (!p) return;
    setRow({ ...row, kind: p.kind ?? "broiler", name: row.name || `${p.name} (معدّل)`, when: row.when || p.when, source: row.source || p.source, source_url: row.source_url || p.sourceUrl || "" });
    setItems(p.items.map((v) => ({ day: String(v.day), name: v.name, method: v.method, note: v.note ?? "" })));
  };
  const save = async (published: boolean) => {
    const clean = items.filter((x) => x.name.trim()).map((x) => ({ day: Math.round(Number(x.day)), name: x.name.trim(), method: x.method.trim() || "مياه شرب", ...(x.note.trim() ? { note: x.note.trim() } : {}) }));
    const max = row.kind === "layer" ? 600 : 70;
    const problems = [
      row.name.trim().length < 3 && "اكتب اسم البرنامج.",
      clean.length === 0 && "ضيف لقاح واحد على الأقل.",
      clean.some((x) => !(x.day >= 1 && x.day <= max)) && `أيام اللقاحات لازم تبقى من 1 لـ ${max}.`,
      row.source_url && !/^https?:\/\//.test(row.source_url) && "رابط المصدر لازم يبدأ بـ https://",
      published && row.source.trim().length < 5 && "اكتب المصدر قبل ما تنشر (بحث، شركة، أو خبرة ميدانية).",
    ].filter(Boolean) as string[];
    if (problems.length) { setMsg({ ok: false, text: problems.join(" ") }); return; }
    setBusy(true);
    const e = await saveCustom({ ...row, name: row.name.trim(), source_url: row.source_url?.trim() || null, items: clean.sort((a, b) => a.day - b.day), published }, isNew);
    setBusy(false);
    if (e) { setMsg({ ok: false, text: e }); return; }
    setRow({ ...row, published }); setIsNew(false);
    setMsg({ ok: true, text: published ? "البرنامج ظاهر للمربيين دلوقتي." : "اتحفظ مسودة. محدش شايفه غيرك." });
    if (!id) router.replace(`/admin/programs?id=${row.id}`);
  };
  const remove = async () => {
    if (isNew || !confirm("تمسح البرنامج ده؟ الدورات اللي اختارته هتفضل باللقاحات بتاعتها.")) return;
    if (await deleteCustom(row.id)) router.replace("/admin/programs");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/admin/programs" className="inline-flex items-center gap-1 text-sm text-on-surface-variant"><Icon name="arrow_forward" size={18} /> كل البرامج</Link>
      <section className="card space-y-4 p-4">
        <h1 className="text-xl font-bold">{isNew ? "برنامج جديد" : "تعديل برنامج"}</h1>
        {isNew && (
          <div>
            <label className="label" htmlFor="cp">ابدأ من برنامج جاهز (اختياري)</label>
            <select id="cp" className="field" value="" onChange={(e) => copyFrom(e.target.value)}>
              <option value="">من الصفر</option>
              {PROGRAMS.map((p) => <option key={p.id} value={p.id}>{p.kind === "layer" ? "بياض: " : "تسمين: "}{p.name}</option>)}
            </select>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" className="chip" aria-pressed={row.kind === "broiler"} onClick={() => set("kind", "broiler")}>تسمين</button>
          <button type="button" className="chip" aria-pressed={row.kind === "layer"} onClick={() => set("kind", "layer")}>بياض</button>
        </div>
        <div><label className="label" htmlFor="pn">اسم البرنامج</label><input id="pn" className="field" value={row.name} onChange={(e) => set("name", e.target.value)} placeholder="مثلاً: برنامج الصيف للفيوم" /></div>
        <div><label className="label" htmlFor="pw">يناسب مين؟</label><textarea id="pw" rows={2} className="field" value={row.when} onChange={(e) => set("when", e.target.value)} placeholder="المنطقة، السلالة، نوع التحدي" /></div>
        <div><label className="label" htmlFor="pso">المصدر</label><input id="pso" className="field" value={row.source} onChange={(e) => set("source", e.target.value)} placeholder="بحث، توصية شركة، أو خبرة ميدانية" /></div>
        <div><label className="label" htmlFor="psu">رابط المصدر (اختياري)</label><input id="psu" dir="ltr" className="field text-left" value={row.source_url ?? ""} onChange={(e) => set("source_url", e.target.value)} placeholder="https://" /></div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-bold">اللقاحات</h2>
        {items.map((it, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-outline-variant p-3">
            <div className="flex items-end gap-2">
              <div className="w-20"><label className="label" htmlFor={`d${i}`}>يوم</label><input id={`d${i}`} inputMode="numeric" className="field num" value={it.day} onChange={(e) => setItem(i, "day", e.target.value.replace(/\D/g, ""))} /></div>
              <div className="flex-1"><label className="label" htmlFor={`n${i}`}>اللقاح</label><input id={`n${i}`} className="field" value={it.name} onChange={(e) => setItem(i, "name", e.target.value)} placeholder="نيوكاسل لاسوتا (حي)" /></div>
              <button type="button" className="grid h-11 w-11 place-items-center rounded-lg border border-outline-variant text-error" aria-label="امسح اللقاح" onClick={() => setItems(items.filter((_, j) => j !== i))}><Icon name="delete" size={20} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select className="field" value={METHODS.includes(it.method) ? it.method : "_"} onChange={(e) => setItem(i, "method", e.target.value === "_" ? "" : e.target.value)} aria-label="الطريقة">
                {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                <option value="_">طريقة تانية…</option>
              </select>
              {!METHODS.includes(it.method) ? <input className="field" value={it.method} onChange={(e) => setItem(i, "method", e.target.value)} placeholder="اكتب الطريقة" aria-label="الطريقة" />
                : <input className="field" value={it.note} onChange={(e) => setItem(i, "note", e.target.value)} placeholder="ملاحظة (اختياري)" aria-label="ملاحظة" />}
            </div>
            {it.name.trim() && <p className="text-xs text-on-surface-variant">التجهيز: {stepsFor({ name: it.name, method: it.method }).length} خطوة هتظهر للمربي لوحدها</p>}
          </div>
        ))}
        <button type="button" className="btn btn-outlined w-full" onClick={() => setItems([...items, { day: String((Number(items[items.length - 1]?.day) || 0) + 7), name: "", method: "مياه شرب", note: "" }])}><Icon name="add" size={20} /> ضيف لقاح</button>
      </section>

      {msg && <p className={`banner ${msg.ok ? "banner-info" : "banner-error"}`} role="status">{msg.text}</p>}
      <div className="sticky bottom-4 z-10 flex flex-wrap gap-2 rounded-xl border border-outline-variant bg-surface p-2 shadow-lg">
        <button className="btn btn-primary flex-1" disabled={busy} onClick={() => save(true)}><Icon name="check_circle" size={20} /> {row.published ? "حدّث البرنامج" : "انشره للمربيين"}</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => save(false)}>{row.published ? "اخفيه" : "احفظ مسودة"}</button>
        {!isNew && <button className="btn btn-text text-error" onClick={remove} aria-label="امسح البرنامج"><Icon name="delete" size={20} /></button>}
      </div>
    </div>
  );
}
