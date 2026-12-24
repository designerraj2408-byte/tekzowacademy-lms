import { Award, BookOpen, Briefcase, Hammer } from "lucide-react";

const STEPS = [
  { icon: BookOpen, label: "Learn", at: "top-[76%] left-[2%]" },
  { icon: Hammer, label: "Practice", at: "top-[50%] left-[46%]" },
  { icon: Award, label: "Build", at: "top-[25%] left-[8%]" },
  { icon: Briefcase, label: "Career ready", at: "top-0 left-[42%]" },
];

/** Winding road with the four stages of a learning path (decorative). */
export function RoadSteps() {
  return (
    <div className="relative h-56" aria-hidden="true">
      <svg viewBox="0 0 272 224" className="absolute inset-0 size-full" fill="none" strokeLinecap="round">
        <path d="M44 214 C 130 206 236 190 206 152 C 182 122 52 134 56 92 C 60 56 170 74 196 26" stroke="#04103F" strokeWidth="26" />
        <path d="M44 214 C 130 206 236 190 206 152 C 182 122 52 134 56 92 C 60 56 170 74 196 26" stroke="#fff" strokeWidth="2" strokeDasharray="9 11" />
      </svg>
      {STEPS.map((s) => (
        <span key={s.label} className={`absolute flex items-center gap-2 rounded-full bg-white py-1 pr-3.5 pl-1 text-xs font-bold text-brand-navy-deep shadow-elevated ${s.at}`}>
          <span className="bg-brand-gradient grid size-7 place-items-center rounded-full text-white"><s.icon className="size-3.5" /></span>
          {s.label}
        </span>
      ))}
    </div>
  );
}
