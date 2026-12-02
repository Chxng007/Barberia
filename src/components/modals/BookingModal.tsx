"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { CalendarPlus, Check, ChevronLeft, Clock, LoaderCircle, MapPin } from "lucide-react";
import { business } from "@/data/business";
import { durationLabel, findService, priceLabel, services } from "@/data/services";
import {
  formatDayLong,
  formatDayShort,
  instantOf,
  normalizePhone,
  timeLabel,
  upcomingDays,
  type TimeOption,
} from "@/lib/agenda";
import { dateKey } from "@/lib/schedule";
import { fullAddress } from "@/lib/maps";
import { useAgendaConfig } from "@/lib/useAgenda";
import { useNow } from "@/lib/useSchedule";
import { whatsappUrl } from "@/lib/whatsapp";
import { ServiceIcon } from "@/components/ui/ServiceIcon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppButton";
import { Modal } from "./Modal";
import { AlertButton } from "@/components/turno/AlertButton";
import Link from "next/link";

const STORAGE_KEY = "jb-cita";

export interface SavedBooking {
  code: string;
  date: string;
  time: string;
  serviceName: string;
}

export function readSavedBooking(todayKey: string): SavedBooking | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedBooking;
    if (saved.date < todayKey) {
      localStorage.removeItem(STORAGE_KEY); // la cita ya pasó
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

type Step = 1 | 2 | 3 | 4 | 5;
const stepNames = ["Servicio", "Día y hora", "Tus datos", "Confirmar"] as const;

export function BookingModal({
  open,
  onClose,
  initialServiceId,
}: {
  open: boolean;
  onClose: () => void;
  initialServiceId?: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agenda tu cita"
      description="Elige el servicio, el día y la hora. Queda reservada al instante."
      size="lg"
      testId="booking-modal"
    >
      {/* El contenido se monta al abrir: cada apertura empieza de cero. */}
      <BookingFlow initialServiceId={initialServiceId} onClose={onClose} />
    </Modal>
  );
}

type Times = { key: string; status: "ok" | "error" | "offline"; list: TimeOption[] };

function BookingFlow({ initialServiceId, onClose }: { initialServiceId?: string; onClose: () => void }) {
  const config = useAgendaConfig();
  const now = useNow(config.timeZone);
  const [step, setStep] = useState<Step>(initialServiceId ? 2 : 1);
  const [serviceId, setServiceId] = useState<string | null>(initialServiceId ?? null);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [loaded, setTimes] = useState<Times | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<SavedBooking | null>(null);

  const service = findService(serviceId);
  const days = useMemo(() => (now ? upcomingDays(now, config) : []), [now, config]);
  const today = now ? dateKey(now, config.timeZone) : "";
  const selectedDay = day ?? days.find((d) => d.open)?.key ?? null;
  const saved = useMemo(() => (today ? readSavedBooking(today) : null), [today]);

  // Horas libres del día elegido para el servicio elegido.
  const [reload, setReload] = useState(0);
  const timesKey = service && selectedDay ? `${service.id}|${selectedDay}|${reload}` : "";
  const times: { status: "loading" | Times["status"]; list: TimeOption[] } =
    loaded && loaded.key === timesKey ? loaded : { status: "loading", list: [] };
  useEffect(() => {
    if (!service || !selectedDay || step !== 2) return;
    const key = `${service.id}|${selectedDay}|${reload}`;
    const ctrl = new AbortController();
    fetch(`/api/agenda/horas?fecha=${selectedDay}&servicio=${service.id}`, {
      signal: ctrl.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (r.status === 503) return setTimes({ key, status: "offline", list: [] });
        if (!r.ok) return setTimes({ key, status: "error", list: [] });
        const data = (await r.json()) as { horas: TimeOption[] };
        setTimes({ key, status: "ok", list: data.horas });
      })
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setTimes({ key, status: "error", list: [] });
      });
    return () => ctrl.abort();
  }, [service, selectedDay, step, reload]);

  const phoneOk = normalizePhone(phone) !== null;
  const canContinue = name.trim().length >= 2 && phoneOk;

  async function confirm() {
    if (!service || !selectedDay || !time) return;
    setSending(true);
    setError(null);
    try {
      const r = await fetch("/api/citas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          date: selectedDay,
          time,
          name,
          phone,
          note,
          empresa: trap,
        }),
      });
      const data = (await r.json()) as { error?: string; booking?: { code: string } };
      if (!r.ok || !data.booking) {
        setError(data.error ?? "No se pudo agendar. Intenta de nuevo.");
        if (r.status === 409) {
          setTime(null);
          setStep(2);
          setReload((n) => n + 1);
        }
        return;
      }
      const b = { code: data.booking.code, date: selectedDay, time, serviceName: service.name };
      saveBooking(b);
      setDone(b);
      setStep(5);
    } catch {
      setError("Sin conexión. Revisa tu internet e intenta de nuevo.");
    } finally {
      setSending(false);
    }
  }

  if (step === 5 && done && service)
    return <Done booking={done} minutes={service.minutes} onClose={onClose} />;

  const consult = `¡Hola, ${business.name}! Tengo una consulta sobre las citas.`;

  return (
    <>
      {saved && (
        <p
          className="glass-soft mb-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
          data-testid="saved-booking"
        >
          <CalendarPlus className="size-4 shrink-0" aria-hidden="true" />
          <span>
            Tu próxima cita: <strong className="text-white">{saved.serviceName}</strong> ·{" "}
            <span className="first-letter:uppercase">{formatDayLong(saved.date, config.timeZone)}</span>,{" "}
            {timeLabel(saved.date, saved.time, config.timeZone)} · código <strong>{saved.code}</strong>
          </span>
        </p>
      )}

      <ol className="mb-6 grid grid-cols-4 gap-2 text-[11px] sm:text-xs" aria-label="Pasos">
        {stepNames.map((label, i) => (
          <li
            key={label}
            aria-current={step === i + 1 ? "step" : undefined}
            className={clsx("step-pill", step >= i + 1 && "step-pill-on")}
          >
            <span className="tabular-nums">{i + 1}</span> {label}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <fieldset className="min-w-0">
          <legend className="mb-3 font-semibold">¿Qué te vas a hacer?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {services.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={serviceId === s.id}
                className={clsx("choice", serviceId === s.id && "choice-active")}
                onClick={() => {
                  setServiceId(s.id);
                  setTime(null);
                  setStep(2);
                }}
              >
                <span className="flex w-full items-center gap-3">
                  <span className="icon-orb">
                    <ServiceIcon kind={s.icon} className="size-4" />
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold">{s.name}</span>
                    <span className="text-muted text-xs">{durationLabel(s.minutes)}</span>
                  </span>
                  <span className="chrome-text text-sm font-bold">{priceLabel(s)}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {step === 2 && service && (
        <div className="space-y-5">
          <p className="text-muted flex items-center gap-2 text-sm">
            <ServiceIcon kind={service.icon} className="size-4" /> {service.name} ·{" "}
            {durationLabel(service.minutes)} · {priceLabel(service)}
          </p>
          <fieldset className="min-w-0">
            <legend className="mb-3 font-semibold">Elige el día</legend>
            <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2" data-testid="days">
              {days.map((d) => {
                const f = formatDayShort(d.key, config.timeZone);
                return (
                  <button
                    key={d.key}
                    type="button"
                    disabled={!d.open}
                    aria-pressed={selectedDay === d.key}
                    aria-label={`${formatDayLong(d.key, config.timeZone)}${d.open ? "" : " (cerrado)"}`}
                    data-day={d.key}
                    className={clsx("day-chip snap-start", selectedDay === d.key && "day-chip-on")}
                    onClick={() => {
                      setDay(d.key);
                      setTime(null);
                    }}
                  >
                    <span className="text-[10px] tracking-widest uppercase opacity-70">
                      {d.isToday ? "Hoy" : f.weekday}
                    </span>
                    <span className="font-display text-2xl leading-none">{f.day}</span>
                    <span className="text-[10px] uppercase opacity-60">{d.open ? f.month : "cerrado"}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="mb-3 font-semibold">
              Elige la hora
              {selectedDay && (
                <span className="text-muted font-normal">
                  {" "}
                  · {formatDayLong(selectedDay, config.timeZone)}
                </span>
              )}
            </legend>
            {times.status === "loading" && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-busy="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className="slot animate-pulse opacity-40">
                    &nbsp;
                  </span>
                ))}
              </div>
            )}
            {times.status === "ok" && times.list.some((t) => t.available) && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" data-testid="slots">
                {times.list.map((t) => (
                  <button
                    key={t.time}
                    type="button"
                    disabled={!t.available}
                    aria-pressed={time === t.time}
                    data-slot={t.time}
                    className={clsx("slot", time === t.time && "slot-active")}
                    onClick={() => {
                      setTime(t.time);
                      setStep(3);
                    }}
                  >
                    {t.label}
                    {!t.available && <span className="sr-only"> (ocupada)</span>}
                  </button>
                ))}
              </div>
            )}
            {times.status === "ok" && !times.list.some((t) => t.available) && (
              <p className="glass-soft rounded-2xl p-4 text-sm" data-testid="no-slots">
                No quedan horas libres este día para {service.name.toLowerCase()}. Prueba con otro día.
              </p>
            )}
            {(times.status === "error" || times.status === "offline") && (
              <div className="glass-soft space-y-3 rounded-2xl p-4 text-sm">
                <p>
                  {times.status === "offline"
                    ? "La agenda en línea no está disponible en este momento."
                    : "No pudimos cargar las horas."}
                </p>
                <button type="button" className="btn btn-ghost" onClick={() => setReload((n) => n + 1)}>
                  Reintentar
                </button>
              </div>
            )}
          </fieldset>
        </div>
      )}

      {step === 3 && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (canContinue) setStep(4);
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
              minLength={2}
              autoComplete="name"
              maxLength={60}
            />
          </div>
          <div>
            <label htmlFor="booking-phone" className="mb-1 block font-semibold">
              Celular
            </label>
            <input
              id="booking-phone"
              className="field"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="300 123 4567"
              maxLength={16}
              aria-describedby="booking-phone-help"
              aria-invalid={phone.length > 6 && !phoneOk}
            />
            <p
              id="booking-phone-help"
              className={clsx("mt-1 text-xs", phone.length > 6 && !phoneOk ? "text-red-300" : "text-muted")}
            >
              {phone.length > 6 && !phoneOk
                ? "Escribe un celular de 10 dígitos."
                : "Solo para avisarte si hay algún cambio."}
            </p>
          </div>
          <div>
            <label htmlFor="booking-note" className="mb-1 block font-semibold">
              ¿Cómo lo quieres? <span className="text-muted font-normal">(opcional)</span>
            </label>
            <textarea
              id="booking-note"
              className="field min-h-20"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={240}
              placeholder="Ej.: fade bajo con diseño"
            />
          </div>
          {/* Campo trampa para bots (oculto a las personas). */}
          <input
            type="text"
            name="empresa"
            tabIndex={-1}
            autoComplete="off"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />
          <button type="submit" className="btn btn-primary w-full" disabled={!canContinue}>
            Continuar
          </button>
        </form>
      )}

      {step === 4 && service && selectedDay && time && (
        <div className="space-y-4" data-testid="booking-summary">
          <dl className="glass-soft grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl p-4 text-sm">
            <dt className="text-muted">Servicio</dt>
            <dd>{service.name}</dd>
            <dt className="text-muted">Día</dt>
            <dd className="first-letter:uppercase">{formatDayLong(selectedDay, config.timeZone)}</dd>
            <dt className="text-muted">Hora</dt>
            <dd className="font-semibold text-white">
              {timeLabel(selectedDay, time, config.timeZone)} · {durationLabel(service.minutes)}
            </dd>
            <dt className="text-muted">Valor</dt>
            <dd>{priceLabel(service)}</dd>
            <dt className="text-muted">A nombre de</dt>
            <dd>
              {name.trim()} · {phone}
            </dd>
            {note.trim() && (
              <>
                <dt className="text-muted">Nota</dt>
                <dd>{note.trim()}</dd>
              </>
            )}
          </dl>
          {error && (
            <p
              className="rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-100"
              role="alert"
            >
              {error}
            </p>
          )}
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={sending}
            onClick={confirm}
            data-testid="confirm-booking"
          >
            {sending ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-5" aria-hidden="true" />
            )}
            {sending ? "Agendando…" : "Confirmar cita"}
          </button>
          <p className="text-muted text-center text-xs">Pagas en la barbería. Llega 5 minutos antes.</p>
        </div>
      )}

      {error && step === 2 && (
        <p
          className="mt-4 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-100"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        {step > 1 ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setError(null);
              setStep((step - 1) as Step);
            }}
          >
            <ChevronLeft className="size-4" aria-hidden="true" /> Atrás
          </button>
        ) : (
          <span />
        )}
        <a
          className="text-muted text-xs underline-offset-4 hover:text-white hover:underline"
          href={whatsappUrl(business.whatsapp, consult)}
          target="_blank"
          rel="noopener noreferrer"
        >
          ¿Dudas? Escríbenos
        </a>
      </div>
    </>
  );
}

function googleCalendarUrl(b: SavedBooking, minutes: number, timeZone: string) {
  const start = instantOf(b.date, b.time, timeZone);
  const end = new Date(start.getTime() + minutes * 60_000);
  const f = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${b.serviceName} · ${business.name}`,
    dates: `${f(start)}/${f(end)}`,
    details: `Código de la cita: ${b.code}`,
    location: fullAddress,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

function Done({
  booking,
  minutes,
  onClose,
}: {
  booking: SavedBooking;
  minutes: number;
  onClose: () => void;
}) {
  const config = useAgendaConfig();
  return (
    <div className="space-y-5 text-center" data-testid="booking-done">
      <div className="success-ring mx-auto grid size-20 place-items-center rounded-full">
        <Check className="size-9 text-black" aria-hidden="true" />
      </div>
      <div>
        <p className="font-display chrome-text text-3xl">¡Cita agendada!</p>
        <p className="text-muted mt-2">
          {booking.serviceName} ·{" "}
          <span className="first-letter:uppercase">{formatDayLong(booking.date, config.timeZone)}</span> a las{" "}
          <strong className="text-white">{timeLabel(booking.date, booking.time, config.timeZone)}</strong>
        </p>
        <p className="mt-3 text-sm">
          Código: <strong className="tracking-[0.3em] text-white">{booking.code}</strong>
        </p>
      </div>
      <p className="text-muted flex items-center justify-center gap-1 text-sm">
        <MapPin className="size-4" aria-hidden="true" /> {fullAddress}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <a
          className="btn btn-ghost"
          href={googleCalendarUrl(booking, minutes, config.timeZone)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <CalendarPlus className="size-4" aria-hidden="true" /> Agregar al calendario
        </a>
        <Link className="btn btn-primary" href={`/turno/${booking.code}`} onClick={onClose}>
          Ver mi turno
        </Link>
      </div>
      <AlertButton code={booking.code} />
      <p className="text-muted flex items-center justify-center gap-1 text-xs">
        <Clock className="size-3" aria-hidden="true" /> ¿Necesitas cambiarla?{" "}
        <a
          className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-white"
          href={whatsappUrl(business.whatsapp, `¡Hola! Necesito cambiar mi cita (código ${booking.code}).`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsAppIcon className="size-3" /> Escríbenos
        </a>
      </p>
    </div>
  );
}
