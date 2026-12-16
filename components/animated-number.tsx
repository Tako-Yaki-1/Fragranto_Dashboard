"use client";

import { useEffect, useRef, useState } from "react";
import { formatPeso } from "@/lib/calc";

/** Eases the displayed amount toward its target; instant when motion is reduced. */
function useAnimatedValue(target: number): number {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  const frame = useRef(0);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = target;
      setShown(target);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 220);
      const value = Math.round(from + (target - from) * (1 - (1 - t) ** 3));
      current.current = value;
      setShown(value);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [target]);

  return shown;
}

export function AnimatedMoney({ cents, className }: { cents: number; className?: string }) {
  return <span className={className}>{formatPeso(useAnimatedValue(cents))}</span>;
}

export function AnimatedUnits({ units, className }: { units: number; className?: string }) {
  return <span className={className}>{Math.round(useAnimatedValue(units)).toLocaleString("en-PH")}</span>;
}
