"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, LoaderCircle } from "lucide-react";
import { alreadySubscribed, pushSupport, subscribeTurno, type PushSupport } from "@/lib/pushClient";

/** "Avísame cuando falte 1 turno": activa la notificación del navegador para esta cita. */
export function AlertButton({ code, className }: { code: string; className?: string }) {
  const [support, setSupport] = useState<PushSupport | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "ok" | "denegado" | "error">("idle");

  useEffect(() => {
    // Solo en el navegador: depende de APIs que no existen en el servidor.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupport(pushSupport());
    if (alreadySubscribed(code)) setState("ok");
  }, [code]);

  if (!support || support === "sin-llave" || support === "no-soportado") return null;

  if (support === "ios-instalar")
    return (
      <p className={`text-muted text-xs ${className ?? ""}`}>
        En iPhone, para recibir el aviso de tu turno: toca Compartir → «Agregar a pantalla de inicio», abre la
        página desde ahí y entra a «Ver mi turno».
      </p>
    );

  if (state === "ok")
    return (
      <p
        className={`flex items-center justify-center gap-2 text-sm text-white ${className ?? ""}`}
        role="status"
      >
        <BellRing className="size-4" aria-hidden="true" /> Te avisaremos cuando falte 1 turno para el tuyo.
      </p>
    );

  return (
    <div className={className}>
      <button
        type="button"
        className="btn btn-ghost w-full"
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          setState(await subscribeTurno(code));
        }}
      >
        {state === "busy" ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Bell className="size-4" aria-hidden="true" />
        )}
        Avísame cuando falte 1 turno
      </button>
      {state === "denegado" && (
        <p className="text-muted mt-2 text-xs">
          Bloqueaste las notificaciones. Actívalas en el candado de la barra de direcciones, o revisa «Ver mi
          turno».
        </p>
      )}
      {state === "error" && (
        <p className="text-muted mt-2 text-xs">No se pudo activar el aviso. Intenta de nuevo.</p>
      )}
    </div>
  );
}
