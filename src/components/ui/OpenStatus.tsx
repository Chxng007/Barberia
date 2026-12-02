"use client";

import clsx from "clsx";
import { isOpenNow } from "@/lib/schedule";
import { dateKey } from "@/lib/schedule";
import { useAgendaConfig } from "@/lib/useAgenda";
import { useNow } from "@/lib/useSchedule";

/** "Abierto ahora / Cerrado" según el horario y la zona horaria del negocio. */
export function OpenStatus({ className }: { className?: string }) {
  const config = useAgendaConfig();
  const now = useNow(config.timeZone);
  if (!now) return <span className={clsx("status-pill invisible", className)}>Cerrado</span>;
  const open = !config.closedDates.includes(dateKey(now, config.timeZone)) && isOpenNow(now, config);
  return (
    <span
      className={clsx("status-pill", open ? "status-open" : "status-closed", className)}
      role="status"
      data-testid="open-status"
    >
      <span className="status-dot" aria-hidden="true" />
      {open ? "Abierto ahora" : "Cerrado ahora"}
    </span>
  );
}
