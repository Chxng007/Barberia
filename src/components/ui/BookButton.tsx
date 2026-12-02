"use client";

import type { ReactNode } from "react";
import clsx from "clsx";
import { CalendarCheck } from "lucide-react";
import { useUi } from "@/store/useUi";

/** Abre el modal de agenda (opcionalmente con un servicio elegido). */
export function BookButton({
  serviceId,
  className,
  variant = "primary",
  children,
}: {
  serviceId?: string;
  className?: string;
  variant?: "primary" | "ghost";
  children: ReactNode;
}) {
  const openModal = useUi((s) => s.openModal);
  return (
    <button
      type="button"
      className={clsx("btn", variant === "primary" ? "btn-primary" : "btn-ghost", className)}
      onClick={() => openModal({ id: "booking", serviceId })}
    >
      <CalendarCheck className="size-4" aria-hidden="true" />
      {children}
    </button>
  );
}
