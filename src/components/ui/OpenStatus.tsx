"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { isOpenNow } from "@/lib/schedule";
import { getScheduleConfig, useNow } from "@/lib/useSchedule";

/** "Abierto ahora / Cerrado" según el horario y la zona horaria del negocio. */
export function OpenStatus({ className }: { className?: string }) {
  const config = useMemo(() => getScheduleConfig(), []);
  const now = useNow(config?.timeZone ?? null);
  if (!config) return null;
  if (!now) return <span className={clsx("status-pill invisible", className)}>Cerrado</span>;
  const open = isOpenNow(now, config);
  return (
    <span
      className={clsx("status-pill", open ? "status-open" : "status-closed", className)}
      role="status"
      data-testid="open-status"
    >
      <span className="status-dot" aria-hidden="true" />
      {open ? "Abierto ahora" : "Cerrado"}
    </span>
  );
}
