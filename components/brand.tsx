import Link from "next/link";

// Text lockup for now. Swap the inner block for <img src="/logo.png" alt="Fragranto Prestige">
// once the logo file is placed in public/.
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex min-h-11 flex-col justify-center leading-none" aria-label="Fragranto Prestige home">
      <span
        className={`font-display tracking-[0.22em] text-ink ${compact ? "text-xl" : "text-2xl"}`}
      >
        FRAGRANTO
      </span>
      <span className="mt-1 flex items-center gap-2 text-[8px] uppercase tracking-[0.5em] text-muted">
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
        Prestige
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
      </span>
    </Link>
  );
}
