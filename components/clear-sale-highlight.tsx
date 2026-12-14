"use client";

import { useEffect } from "react";

/** Drops ?new= from the URL after the highlight is rendered, so a reload is quiet. */
export function ClearSaleHighlight({ active }: { active: boolean }) {
  useEffect(() => {
    if (active) window.history.replaceState(null, "", "/sales");
  }, [active]);
  return null;
}
