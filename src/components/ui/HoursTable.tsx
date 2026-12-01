"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { isDemoSchedule } from "@/data/business";
import { WEEKDAYS_ES, formatHHmm, zoned } from "@/lib/schedule";
import { getScheduleConfig, useNow } from "@/lib/useSchedule";

const ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** Horario de la semana con el día de hoy resaltado. */
export function HoursTable() {
  const config = useMemo(() => getScheduleConfig(), []);
  const now = useNow(config?.timeZone ?? null);
  if (!config)
    return (
      <p className="text-muted">
        Horario por confirmar. Escríbenos por WhatsApp para saber cuándo atendemos.
      </p>
    );
  const today = now ? zoned(now, config.timeZone).getDay() : -1;
  return (
    <div>
      <table className="w-full text-sm">
        <caption className="sr-only">Horario de atención</caption>
        <tbody>
          {ORDER.map((d) => {
            const h = config.hours[d];
            const isToday = d === today;
            return (
              <tr
                key={d}
                className={clsx("border-line/60 border-b", isToday && "text-accent")}
                aria-current={isToday ? "date" : undefined}
              >
                <th scope="row" className="py-2 text-left font-normal">
                  {WEEKDAYS_ES[d]} {isToday && <span className="ml-1 text-xs">(hoy)</span>}
                </th>
                <td className="py-2 text-right">
                  {h ? `${formatHHmm(h.open)} – ${formatHHmm(h.close)}` : "Cerrado"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {isDemoSchedule && (
        <p className="text-muted mt-2 text-xs">Horario de demostración (pendiente de confirmar).</p>
      )}
    </div>
  );
}
