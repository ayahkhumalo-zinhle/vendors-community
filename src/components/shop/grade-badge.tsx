import type { ConditionGrade } from "@/types";

export const GRADE_INFO: Record<ConditionGrade, { label: string; blurb: string; className: string }> = {
  new: {
    label: "New",
    blurb: "Sealed, unused, full manufacturer packaging.",
    className: "bg-emerald-100 text-emerald-800",
  },
  excellent: {
    label: "Excellent",
    blurb: "Refurbished. Looks like new, no visible marks at arm's length.",
    className: "bg-blue-100 text-blue-800",
  },
  good: {
    label: "Good",
    blurb: "Refurbished. Light signs of use such as small scratches. Fully working.",
    className: "bg-amber-100 text-amber-800",
  },
  fair: {
    label: "Fair",
    blurb: "Refurbished. Visible wear on body or screen frame. Fully working, lowest price.",
    className: "bg-slate-200 text-slate-800",
  },
};

export function GradeBadge({ grade }: { grade: ConditionGrade }) {
  const info = GRADE_INFO[grade];
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${info.className}`}>
      {info.label}
    </span>
  );
}
