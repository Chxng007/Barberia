"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { Check, ChevronLeft } from "lucide-react";
import { business, isDemoSchedule } from "@/data/business";
import { priceLabel, services } from "@/data/services";
import { WEEKDAYS_ES, formatHHmm, formatLongDate, getTodayAgenda, type Slot } from "@/lib/schedule";
import { getScheduleConfig, useNow } from "@/lib/useSchedule";
import { bookingText, whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppButton";
import { Modal } from "./Modal";

const STORAGE_KEY = "jb-turno";

interface SavedBooking {
  dateKey: string;
  label: string;
  service: string;
}

export function readSavedBooking(todayKey: string): SavedBooking | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedBooking;
    if (saved.dateKey !== todayKey) {
      localStorage.removeItem(STORAGE_KEY); // se borra al día siguiente
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

function saveBooking(b: SavedBooking) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
  } catch {
    /* almacenamiento no disponible: no pasa nada */
  }
}

type Step = 1 | 2 | 3 | 4;
const stepNames = ["Servicio", "Hora", "Tus datos", "Confirmar"] as const;

export function BookingModal({
  open,
  onClose,
  initialServiceId,
}: {
  open: boolean;
  onClose: () => void;
  initialServiceId?: string;
}) {
  const config = useMemo(() => getScheduleConfig(), []);
  const now = useNow(config?.timeZone ?? null);
  const dateLabel = now && config ? formatLongDate(now, config.timeZone) : "";
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agendar turno"
      description={config ? `Turnos de hoy, ${dateLabel}` : "Reserva por WhatsApp"}
      size="lg"
      testId="booking-modal"
    >
      {/* El contenido se monta al abrir: cada apertura empieza de cero. */}
      <BookingFlow initialServiceId={initialServiceId} />
    </Modal>
  );
}

function BookingFlow({ initialServiceId }: { initialServiceId?: string }) {
  const config = useMemo(() => getScheduleConfig(), []);
  const now = useNow(config?.timeZone ?? null);
  const [step, setStep] = useState<Step>(initialServiceId ? 2 : 1);
  const [serviceId, setServiceId] = useState<string | null>(initialServiceId ?? null);
  const [pickedSlot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [savedNow, setSaved] = useState<SavedBooking | null>(null);

  const agenda = useMemo(() => (config && now ? getTodayAgenda(now, config) : null), [config, now]);
  const service = services.find((s) => s.id === serviceId) ?? null;
  // Si cambia el día (medianoche) o el turno elegido quedó en el pasado, se descarta.
  const slot =
    pickedSlot && agenda?.slots.some((s) => s.key === pickedSlot.key && !s.disabled) ? pickedSlot : null;
  const saved = useMemo(
    () =>
      (savedNow?.dateKey === agenda?.dateKey ? savedNow : null) ??
      (agenda ? readSavedBooking(agenda.dateKey) : null),
    [agenda, savedNow],
  );
  // Si el turno caducó estando en pasos posteriores, se vuelve a elegir hora.
  const currentStep: Step = step > 2 && !slot ? 2 : step;

  const dateLabel = now && config ? formatLongDate(now, config.timeZone) : "";
  const message = bookingText({
    businessName: business.name,
    service: service?.name ?? "",
    date: dateLabel,
    time: slot?.label ?? "",
    name: name.trim(),
    note,
  });
  const askText = `¡Hola, ${business.name}! Quiero agendar un turno${service ? ` de ${service.name}` : ""}. ¿Qué horas tienes disponibles?`;

  return (
    <>
      {saved && (
        <p
          className="border-accent/40 bg-accent/10 mb-4 rounded-xl border px-4 py-3 text-sm"
          data-testid="saved-booking"
        >
          Tu turno: <strong className="text-accent">{saved.label}</strong> · {saved.service}
        </p>
      )}
      {isDemoSchedule && (
        <p className="border-line text-muted mb-4 rounded-xl border px-4 py-2 text-xs">
          Horario de demostración: el horario real aún no está publicado.
        </p>
      )}

      <ol className="mb-5 flex gap-2 text-xs" aria-label="Pasos">
        {stepNames.map((label, i) => (
          <li
            key={label}
            aria-current={currentStep === i + 1 ? "step" : undefined}
            className={clsx(
              "flex-1 border-t-2 pt-1",
              currentStep >= i + 1 ? "border-accent text-ink" : "border-line text-muted",
            )}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {currentStep === 1 && (
        <fieldset>
          <legend className="mb-3 font-semibold">¿Qué te vas a hacer?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {services.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={serviceId === s.id}
                className={clsx("choice", serviceId === s.id && "choice-active")}
                onClick={() => {
                  setServiceId(s.id);
                  setStep(2);
                }}
              >
                <span className="font-semibold">{s.name}</span>
                <span className="text-muted text-xs">{priceLabel(s)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {currentStep === 2 && (
        <div>
          {!config && (
            <div className="space-y-4">
              <p className="text-muted text-sm">
                El horario de atención todavía no está publicado. Escríbele al barbero y te dice qué horas
                tiene libres.
              </p>
              <a
                className="btn btn-primary w-full"
                href={whatsappUrl(business.whatsapp, askText)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon className="size-5" /> Preguntar disponibilidad
              </a>
            </div>
          )}
          {agenda && config && (agenda.status === "closed-for-today" || agenda.status === "day-off") && (
            <div className="space-y-2" data-testid="closed-today">
              <p className="text-lg font-semibold">
                {agenda.status === "day-off" ? "Hoy no atendemos" : "Hoy ya cerramos"}
              </p>
              {agenda.next && (
                <p className="text-muted text-sm">
                  {agenda.next.daysAhead === 1
                    ? "Mañana"
                    : `El ${WEEKDAYS_ES[agenda.next.weekday]?.toLowerCase()}`}{" "}
                  atendemos de {formatHHmm(agenda.next.hours.open)} a {formatHHmm(agenda.next.hours.close)}.
                  La agenda se abre a medianoche.
                </p>
              )}
            </div>
          )}
          {agenda && (agenda.status === "open" || agenda.status === "before-open") && (
            <fieldset>
              <legend className="mb-3 font-semibold">Elige la hora de hoy</legend>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" data-testid="slots">
                {agenda.slots.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    disabled={s.disabled}
                    aria-pressed={slot?.key === s.key}
                    data-slot={s.key}
                    className={clsx("slot", slot?.key === s.key && "slot-active")}
                    onClick={() => {
                      setSlot(s);
                      setStep(3);
                    }}
                  >
                    {s.label}
                    {s.disabled && <span className="sr-only"> (no disponible)</span>}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      )}

      {currentStep === 3 && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) setStep(4);
          }}
        >
          <div>
            <label htmlFor="booking-name" className="mb-1 block font-semibold">
              Tu nombre
            </label>
            <input
              id="booking-name"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="given-name"
              maxLength={60}
            />
          </div>
          <div>
            <label htmlFor="booking-note" className="mb-1 block font-semibold">
              Nota <span className="text-muted font-normal">(opcional)</span>
            </label>
            <textarea
              id="booking-note"
              className="field min-h-20"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={240}
              placeholder="Ej.: quiero un fade bajo"
            />
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={!name.trim()}>
            Continuar
          </button>
        </form>
      )}

      {currentStep === 4 && service && slot && (
        <div className="space-y-4" data-testid="booking-summary">
          <dl className="border-line bg-bg/60 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl border p-4 text-sm">
            <dt className="text-muted">Servicio</dt>
            <dd>{service.name}</dd>
            <dt className="text-muted">Fecha</dt>
            <dd className="first-letter:uppercase">{dateLabel}</dd>
            <dt className="text-muted">Hora</dt>
            <dd className="text-accent font-semibold">{slot.label}</dd>
            <dt className="text-muted">Nombre</dt>
            <dd>{name.trim()}</dd>
            {note.trim() && (
              <>
                <dt className="text-muted">Nota</dt>
                <dd>{note.trim()}</dd>
              </>
            )}
          </dl>
          <a
            className="btn btn-primary w-full"
            href={whatsappUrl(business.whatsapp, message)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="confirm-whatsapp"
            onClick={() => {
              if (!agenda) return;
              const b = { dateKey: agenda.dateKey, label: slot.label, service: service.name };
              saveBooking(b);
              setSaved(b);
            }}
          >
            <WhatsAppIcon className="size-5" /> Confirmar por WhatsApp
          </a>
          <p className="text-muted text-xs">
            Tu turno queda confirmado cuando el barbero te responda por WhatsApp.
          </p>
        </div>
      )}

      {currentStep > 1 && (
        <button
          type="button"
          className="btn btn-ghost mt-5"
          onClick={() => setStep((currentStep - 1) as Step)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" /> Atrás
        </button>
      )}
      {currentStep === 1 && serviceId && (
        <button type="button" className="btn btn-ghost mt-5" onClick={() => setStep(2)}>
          <Check className="size-4" aria-hidden="true" /> Seguir con {service?.name}
        </button>
      )}
    </>
  );
}
