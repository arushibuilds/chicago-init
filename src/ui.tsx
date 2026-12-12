import type { ReactNode } from "react";
import type { SeatStatus } from "./store";

export function Card({ children, className = "", testId }: { children: ReactNode; className?: string; testId?: string }) {
  return (
    <div data-testid={testId} className={`rounded-xl border border-zinc-200 bg-white p-4 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">{children}</p>;
}

export function SectionTitle({ children, count, action }: { children: ReactNode; count?: number; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-baseline gap-2 text-lg font-semibold">
        {children}
        {count !== undefined && <span className="text-sm font-normal text-zinc-500">{count}</span>}
      </h2>
      {action}
    </div>
  );
}

const TONES: Record<SeatStatus["tone"], string> = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  gray: "bg-zinc-100 text-zinc-600",
};

export function SeatBadge({ status, open, max }: { status: SeatStatus; open: number | null; max: number | null }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${TONES[status.tone]}`}>
      {status.label}
      {status.tone !== "gray" && open !== null && max !== null && <span className="opacity-70">· {open}/{max}</span>}
    </span>
  );
}

export function Tag({ children, tone = "zinc" }: { children: ReactNode; tone?: "zinc" | "sky" | "red" | "emerald" }) {
  const cls = {
    zinc: "bg-zinc-100 text-zinc-700",
    sky: "bg-sky-100 text-sky-800",
    red: "bg-red-50 text-chi-red",
    emerald: "bg-emerald-50 text-emerald-700",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function SourceLink({ url, label = "Source" }: { url?: string; label?: string }) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="text-xs text-zinc-500 underline decoration-chi-sky hover:text-zinc-800">
      {label}
    </a>
  );
}

export const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-chi-sky focus:outline-none";
export const btnCls = "rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold hover:border-chi-sky hover:bg-sky-50";
export const primaryCls = "rounded-lg bg-chi-red px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50";
export const navyCls = "rounded-lg bg-chi-navy px-4 py-2 text-sm font-semibold text-white hover:bg-sky-950 disabled:opacity-50";
