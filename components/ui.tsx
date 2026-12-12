import Link from "next/link";
import { logout } from "@/app/actions";
import type { SeatStatus } from "@/lib/feed";
import type { User } from "@/lib/types";

export function Header({ user }: { user: User | null }) {
  return (
    <header className="bg-chi-navy text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-chi-red text-2xl leading-none" aria-hidden>
            ✶
          </span>
          <span className="text-lg font-bold tracking-tight">Chi-init</span>
          <span className="hidden text-sm text-chi-sky sm:inline">where Chicago goes to get LOCAL</span>
        </Link>
        {user && (
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="hover:text-chi-sky">Around me</Link>
            {user.role === "owner" && <Link href="/portal" className="hover:text-chi-sky">Partner portal</Link>}
            {(user.role === "host" || user.role === "owner") && <Link href="/host" className="hover:text-chi-sky">Host an event</Link>}
            <span className="hidden text-white/60 md:inline">{user.name}</span>
            <form action={logout}>
              <button className="rounded border border-white/30 px-2 py-1 hover:bg-white/10">Log out</button>
            </form>
          </nav>
        )}
      </div>
      <div className="flex h-1">
        <div className="flex-1 bg-chi-sky" />
        <div className="flex-1 bg-white" />
        <div className="flex-1 bg-chi-sky" />
      </div>
    </header>
  );
}

const TONES: Record<SeatStatus["tone"], string> = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  gray: "bg-zinc-100 text-zinc-600",
};

export function SeatBadge({ status, open, max }: { status: SeatStatus; open: number; max: number }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${TONES[status.tone]}`}>
      {status.label}
      {status.tone !== "gray" && <span className="opacity-70">· {open}/{max} seats</span>}
    </span>
  );
}

export function Miles({ miles }: { miles: number }) {
  return <span className="text-xs text-zinc-500">{miles < 0.1 ? "nearby" : `${miles.toFixed(1)} mi`}</span>;
}

export function Section({ title, count, children, id }: { title: string; count?: number; children: React.ReactNode; id?: string }) {
  return (
    <section className="space-y-3" aria-labelledby={id}>
      <h2 id={id} className="flex items-baseline gap-2 text-lg font-semibold">
        {title}
        {count !== undefined && <span className="text-sm font-normal text-zinc-500">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-zinc-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-zinc-300 p-4 text-sm text-zinc-500">{children}</p>;
}
