"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";
import { ToastProvider } from "./toast";
import { KeyboardShortcuts } from "./keyboard-shortcuts";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/available", label: "Available" },
  { href: "/products", label: "Products" },
  { href: "/sales", label: "Sales" },
  { href: "/expenses", label: "Expenses" },
];

/** One icon per destination, shared by the phone bar. */
const ICONS: Record<string, "home" | "bottle" | "box" | "receipt" | "wallet"> = {
  "/": "home",
  "/available": "bottle",
  "/products": "box",
  "/sales": "receipt",
  "/expenses": "wallet",
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

const iconProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function Icon({ name }: { name: "home" | "box" | "tag" | "receipt" | "bottle" | "wallet" }) {
  if (name === "home")
    return (
      <svg viewBox="0 0 24 24" className="size-5" {...iconProps}>
        <path d="M3 10.5 12 3l9 7.5V21H3Z" />
        <path d="M9 21v-6h6v6" />
      </svg>
    );
  if (name === "wallet")
    return (
      <svg viewBox="0 0 24 24" className="size-5" {...iconProps}>
        <path d="M4 7h14a1 1 0 0 1 1 1v2H4Z" />
        <path d="M4 7a2 2 0 0 1 2-2h11v2M4 7v10a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V10" />
        <path d="M16.5 14.5h.01" />
      </svg>
    );
  if (name === "bottle")
    return (
      <svg viewBox="0 0 24 24" className="size-5" {...iconProps}>
        <path d="M9 3h6v3l2 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9l2-3Z" />
        <path d="M7 12h10" />
      </svg>
    );
  if (name === "box")
    return (
      <svg viewBox="0 0 24 24" className="size-5" {...iconProps}>
        <path d="m12 3 9 4.5v9L12 21l-9-4.5v-9Z" />
        <path d="M3 7.5 12 12l9-4.5M12 12v9" />
      </svg>
    );
  if (name === "receipt")
    return (
      <svg viewBox="0 0 24 24" className="size-5" {...iconProps}>
        <path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21Z" />
        <path d="M9 8h6M9 12h6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="size-5" {...iconProps}>
      <path d="M20.6 13.4 12 22l-9-9V3h10Z" />
      <circle cx="7.5" cy="7.5" r="1.4" />
    </svg>
  );
}

/** "Dashboard" is 55px wide; a 320px screen's six slots are 51px, so labels step down there. */
function mobileLink(active: boolean): string {
  return `flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] transition-[color,transform] duration-150 active:scale-95 max-[359px]:text-[9px] sm:text-[11px] ${
    active ? "text-accent" : "text-muted"
  }`;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <ToastProvider>
      <KeyboardShortcuts />
      <div className="min-h-dvh bg-bg text-ink transition-theme">
        <header className="transition-theme sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 xl:max-w-7xl">
            <Brand compact />
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={`flex h-11 items-center rounded-full px-4 text-sm font-medium transition-[color,background-color,transform] duration-150 active:scale-[0.97] ${
                    isActive(pathname, item.href)
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                href="/sold"
                className="hidden h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-on-accent transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] lg:inline-flex"
              >
                Sold
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  aria-label="Log out"
                  className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-surface text-muted transition-[color,border-color,transform] duration-150 hover:border-accent hover:text-accent active:scale-95"
                >
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 lg:pb-16 xl:max-w-7xl">
          {children}
        </main>

        <nav
          aria-label="Mobile"
          className="transition-theme fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          {NAV.slice(0, 2).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={mobileLink(isActive(pathname, item.href))}
            >
              <Icon name={ICONS[item.href]} />
              {item.label}
            </Link>
          ))}
          <Link
            href="/sold"
            className="flex min-h-14 flex-col items-center justify-center"
            aria-label="Record a sale"
          >
            <span className="grid size-14 max-[359px]:size-12 -translate-y-3 place-items-center rounded-full bg-accent text-on-accent shadow-lg transition-transform duration-150 active:scale-95">
              <Icon name="tag" />
            </span>
          </Link>
          {NAV.slice(2).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={mobileLink(isActive(pathname, item.href))}
            >
              <Icon name={ICONS[item.href]} />
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </ToastProvider>
  );
}
