"use client";
import { useState } from "react";
import type { Round } from "@/lib/broiler";
import { validateLog, type Issue, type LogInput } from "@/lib/validate";
import { Icon } from "./Icons";

/** بيفحص الأرقام قبل الحفظ: المستحيل يترفض، والغريب يتأكد */
export function useLogGuard(round: Round, day: number) {
  const [issues, setIssues] = useState<Issue[] | null>(null);
  const attempt = (v: LogInput, save: () => void, force = false) => {
    const found = validateLog(round, day, v);
    const blocked = found.some((i) => i.level === "block");
    if (blocked || (!force && found.length)) { setIssues(found); return false; }
    setIssues(null);
    save();
    return true;
  };
  return { issues, attempt, clear: () => setIssues(null) };
}

export function IssueList({ issues, onFix, onConfirm }: { issues: Issue[]; onFix: (field: keyof LogInput, value: number) => void; onConfirm: () => void }) {
  const blocked = issues.some((i) => i.level === "block");
  return (
    <div className={`space-y-2 rounded-2xl p-3 ${blocked ? "bg-error-container text-on-error-container" : "bg-tertiary-container text-on-tertiary-container"}`} role="alert">
      {issues.map((i, k) => (
        <div key={k} className="flex items-start gap-2 text-sm">
          <Icon name={i.level === "block" ? "close" : "warning"} size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{i.text}</p>
            {i.fix && <button type="button" className="mt-1 font-bold underline" onClick={() => onFix(i.field, i.fix!.value)}>{i.fix.label}</button>}
          </div>
        </div>
      ))}
      {!blocked && <button type="button" className="btn btn-outlined w-full bg-white/60 text-sm" onClick={onConfirm}>الأرقام صح، سجّل</button>}
    </div>
  );
}
