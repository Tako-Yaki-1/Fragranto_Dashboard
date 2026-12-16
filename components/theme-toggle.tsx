"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="transition-[color,background-color,border-color,transform] duration-150 grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-surface text-ink hover:border-accent hover:text-accent active:scale-95"
    >
      <span className="relative grid size-5 place-items-center" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          className={`absolute size-5 transition-[opacity,transform] duration-200 motion-reduce:rotate-0 motion-reduce:scale-100 motion-reduce:transition-opacity ${isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0"}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          className={`absolute size-5 transition-[opacity,transform] duration-200 motion-reduce:rotate-0 motion-reduce:scale-100 motion-reduce:transition-opacity ${isDark ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100"}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
        </svg>
      </span>
    </button>
  );
}
