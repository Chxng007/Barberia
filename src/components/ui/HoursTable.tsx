"use client";

import clsx from "clsx";
import { WEEKDAYS_ES, formatHHmm, zoned } from "@/lib/schedule";
import { useAgendaConfig } from "@/lib/useAgenda";
import { useNow } from "@/lib/useSchedule";

const ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** Horario de la semana (el que configuró el barbero) con el día de hoy resaltado. */
export function HoursTable() {
  const config = useAgendaConfig();
  const now = useNow(config.timeZone);
  const today = now ? zoned(now, config.timeZone).getDay() : -1;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Horario de atención</caption>
      <tbody>
        {ORDER.map((d) => {
          const h = config.hours[d];
          const isToday = d === today;
          return (
            <tr
              key={d}
              className={clsx("border-line/60 border-b last:border-0", isToday && "text-white")}
              aria-current={isToday ? "date" : undefined}
            >
              <th scope="row" className="py-2.5 text-left font-normal">
                {WEEKDAYS_ES[d]}{" "}
                {isToday && <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] tracking-widest uppercase">hoy</span>}
              </th>
              <td className={clsx("py-2.5 text-right tabular-nums", !h && "text-muted")}>
                {h ? `${formatHHmm(h.open)} – ${formatHHmm(h.close)}` : "Cerrado"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
